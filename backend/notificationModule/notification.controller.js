import { Notifications, userAuth, Trips, TripMembers, TripJoinRequests, sequelize } from "../config/db.js";
import { Op } from "sequelize";
import asyncHandler from "../utils/asyncHandler.js";
import { emitNotificationToUser, broadcastNotification } from "../config/socketServer.js";

// Helper: Format notification for client
const formatNotification = (n) => ({
  id: n.id,
  userId: n.userId,
  senderId: n.senderId,
  senderName: n.senderName || "Explorer",
  applicantName: n.senderName || "Explorer",
  applicantAvatar: n.senderAvatar || (n.senderName ? n.senderName.charAt(0).toUpperCase() : "E"),
  tripId: n.tripId,
  tripCode: n.tripCode || "GHUM-TRIP",
  tripTitle: n.tripTitle || "Expedition",
  destination: n.destination || "Scenic Destination",
  hostName: n.hostName || "Expedition Host",
  hostAvatar: (n.hostName || "H").charAt(0).toUpperCase(),
  message: n.message || "Requesting to join!",
  type: n.type || "join_request",
  direction: n.direction || "received",
  status: n.status || "pending",
  isRead: Boolean(n.isRead),
  isDismissed: Boolean(n.isDismissed),
  time: formatRelativeTime(n.createdAt),
  createdAt: n.createdAt,
});

function formatRelativeTime(date) {
  if (!date) return "Just now";
  const diffSec = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

// Initial starter seed for first-time explorer exploration
const DEFAULT_RECEIVED_TEMPLATES = [
  {
    applicantName: 'Rohan Verma',
    applicantAvatar: 'R',
    tripCode: 'GHUM-7K9A',
    tripTitle: 'Spiti Valley High Altitude Loop',
    destination: 'Spiti, Himachal Pradesh',
    message: 'High-altitude certified, cold-weather sleeping bag and satellite communicator ready.',
    status: 'pending',
  },
  {
    applicantName: 'Ananya Sen',
    applicantAvatar: 'A',
    tripCode: 'GHUM-7K9A',
    tripTitle: 'Spiti Valley High Altitude Loop',
    destination: 'Spiti, Himachal Pradesh',
    message: 'Wildlife photographer with dual camera bodies, drone & first-aid kit ready.',
    status: 'pending',
  },
];

const DEFAULT_SENT_TEMPLATES = [
  {
    tripCode: 'GHUM-KGL8',
    tripTitle: 'Kashmir Great Lakes Alpine Trek',
    destination: 'Sonamarg to Naranag, Kashmir',
    hostName: 'Vikram Rathore',
    message: 'Passionate trekker with prior high-altitude pass experience. Ready with full alpine gear.',
    status: 'pending',
  },
  {
    tripCode: 'GHUM-MEG4',
    tripTitle: 'Meghalaya Living Root Bridges',
    destination: 'Cherrapunji & Mawlynnong, Meghalaya',
    hostName: 'Tanya Sangma',
    message: 'Excited for deep rainforest caving and double-decker root bridge hikes!',
    status: 'accepted',
  },
];

/**
 * GET /api/notifications
 * Returns both incoming and sent requests for the authenticated user
 */
export const getNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  let allNotifications = await Notifications.findAll({
    where: {
      isDismissed: false,
      [Op.or]: [
        { userId },
        { senderId: userId, direction: 'sent' },
      ],
    },
    order: [['createdAt', 'DESC']],
  });



  const formatted = allNotifications.map(formatNotification);

  const receivedRequests = formatted.filter(
    (n) => n.userId === userId && n.direction === 'received'
  );
  const sentRequests = formatted.filter(
    (n) => (n.userId === userId && n.direction === 'sent') || (n.senderId === userId && n.direction === 'sent')
  );
  const unreadCount = receivedRequests.filter((n) => n.status === 'pending' && !n.isRead).length;

  res.status(200).json({
    success: true,
    receivedRequests,
    sentRequests,
    unreadCount,
  });
});

/**
 * POST /api/notifications/request
 * Creates a join request notification (both for host and sender) and dispatches via Socket.io
 */
export const sendJoinRequest = asyncHandler(async (req, res) => {
  const senderId = req.user.id;
  const senderName = req.user.name || 'Explorer';
  const senderAvatar = (senderName || 'E').charAt(0).toUpperCase();

  const {
    tripCode,
    tripTitle,
    destination,
    hostName,
    hostId,
    message,
    tripId,
  } = req.body;

  let targetHostId = hostId ? Number(hostId) : null;
  let resolvedTripId = Number.isFinite(Number(tripId)) ? Number(tripId) : null;

  // Resolve real trip and its ownerId from Trips table (by tripId or joinCode)
  if (!targetHostId || !resolvedTripId) {
    try {
      let trip = null;
      if (resolvedTripId) {
        trip = await Trips.findByPk(resolvedTripId);
      }
      if (!trip && tripCode) {
        trip = await Trips.findOne({ where: { joinCode: tripCode } });
      }
      if (trip) {
        if (!resolvedTripId) resolvedTripId = trip.id;
        if (!targetHostId) targetHostId = trip.ownerId || trip.creatorId || null;
      }
    } catch {}
  }

  // Prevent duplicate pending requests for the same trip
  const existingSent = await Notifications.findOne({
    where: {
      senderId,
      tripCode: tripCode || 'TRIP',
      direction: 'sent',
      status: 'pending',
      isDismissed: false,
    },
  });

  if (existingSent) {
    return res.status(200).json({
      success: true,
      message: 'Join request already submitted and pending review.',
      request: formatNotification(existingSent),
    });
  }

  // 1. Create Sent Record for Applicant
  const sentRecord = await Notifications.create({
    userId: senderId,
    senderId,
    senderName,
    senderAvatar,
    tripId: resolvedTripId,
    tripCode: tripCode || 'GHUM-EXP',
    tripTitle: tripTitle || 'Expedition',
    destination: destination || 'Scenic Destination',
    hostName: hostName || 'Expedition Host',
    message: message || 'I would love to join your expedition crew!',
    type: 'join_request',
    direction: 'sent',
    status: 'pending',
    isRead: true,
    isDismissed: false,
  });

  // 2. Create Incoming Record for Host
  let receivedRecord = null;
  if (targetHostId && targetHostId !== senderId) {
    receivedRecord = await Notifications.create({
      userId: targetHostId,
      senderId,
      senderName,
      senderAvatar,
      tripId: resolvedTripId,
      tripCode: tripCode || 'GHUM-EXP',
      tripTitle: tripTitle || 'Expedition',
      destination: destination || 'Scenic Destination',
      hostName: hostName || 'Expedition Host',
      message: message || 'I would love to join your expedition crew!',
      type: 'join_request',
      direction: 'received',
      status: 'pending',
      isRead: false,
      isDismissed: false,
    });

    // Real-time Cloud Socket dispatch to host
    emitNotificationToUser(targetHostId, 'newNotification', formatNotification(receivedRecord));
  }

  // Broadcast update event so any active screens react
  broadcastNotification('notificationUpdated', {
    tripCode: sentRecord.tripCode,
    status: 'pending',
  });

  res.status(201).json({
    success: true,
    message: 'Join request sent successfully',
    request: formatNotification(sentRecord),
  });
});

/**
 * PATCH /api/notifications/:id/respond
 * Host accepts or declines a received request
 */
export const respondToRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'accepted' | 'declined'

  if (!['accepted', 'declined'].includes(action)) {
    return res.status(400).json({ error: 'Action must be accepted or declined' });
  }

  const notification = await Notifications.findByPk(id);
  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  // Update the received notification
  notification.status = action;
  notification.isRead = true;
  await notification.save();

  if (notification.senderId && notification.tripId) {
    await TripJoinRequests.update(
      { status: action },
      { where: { userId: notification.senderId, tripId: notification.tripId, status: 'pending' } }
    );
  }

  // When host accepts a join request, persist membership in TripMembers and clear pending TripJoinRequests
  if (action === 'accepted' && notification.senderId) {
    try {
      let resolvedTripId = notification.tripId ? Number(notification.tripId) : null;
      if (!resolvedTripId && notification.tripCode) {
        const tripRow = await Trips.findOne({ where: { joinCode: notification.tripCode } });
        if (tripRow) resolvedTripId = tripRow.id;
      }
      if (resolvedTripId) {
        await TripMembers.findOrCreate({
          where: { userId: notification.senderId, tripId: resolvedTripId },
          defaults: { userId: notification.senderId, tripId: resolvedTripId, role: 'member' },
        });
      }
    } catch (memberErr) {
      console.warn('Notice: Could not sync TripMembers on notification accept:', memberErr.message);
    }
  }

  // Also update corresponding sent notification for the applicant
  if (notification.senderId) {
    await Notifications.update(
      { status: action, isRead: false },
      {
        where: {
          senderId: notification.senderId,
          tripCode: notification.tripCode,
          direction: 'sent',
        },
      }
    );

    // Notify applicant in real time
    emitNotificationToUser(notification.senderId, 'notificationUpdated', {
      id: notification.id,
      tripCode: notification.tripCode,
      status: action,
      message: `Your request to join ${notification.tripTitle} was ${action}!`,
    });
  }

  // Broadcast to other sessions
  broadcastNotification('notificationUpdated', {
    id: notification.id,
    tripCode: notification.tripCode,
    status: action,
  });

  res.status(200).json({
    success: true,
    message: `Request ${action} successfully`,
    notification: formatNotification(notification),
  });
});

/**
 * DELETE /api/notifications/:id
 * Dismisses a single notification
 */
export const dismissNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const notification = await Notifications.findOne({
    where: {
      id,
      [Op.or]: [{ userId }, { senderId: userId }],
    },
  });

  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  notification.isDismissed = true;
  await notification.save();

  res.status(200).json({ success: true, message: 'Notification dismissed' });
});

/**
 * POST /api/notifications/clear
 * Clears notifications in bulk (received, sent, or all)
 */
export const clearNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { direction } = req.body; // 'received' | 'sent' | 'all'

  const whereClause = {
    isDismissed: false,
  };

  if (direction === 'sent') {
    whereClause[Op.or] = [
      { userId, direction: 'sent' },
      { senderId: userId, direction: 'sent' },
    ];
  } else if (direction === 'received') {
    whereClause.userId = userId;
    whereClause.direction = 'received';
  } else {
    whereClause[Op.or] = [
      { userId },
      { senderId: userId },
    ];
  }

  await Notifications.update({ isDismissed: true }, { where: whereClause });

  res.status(200).json({
    success: true,
    message: `Cleared ${direction || 'all'} notifications successfully`,
  });
});

/**
 * PATCH /api/notifications/mark-all-read
 * Marks all incoming notifications as read
 */
export const markAllRead = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  await Notifications.update(
    { isRead: true },
    { where: { userId, isRead: false, isDismissed: false } }
  );
  res.status(200).json({ success: true, message: 'All marked as read' });
});
