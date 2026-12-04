import { DataTypes } from "sequelize";

const NotificationModel = {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false, // Target recipient user ID
  },
  senderId: {
    type: DataTypes.INTEGER,
    allowNull: true, // Sender / Applicant user ID
  },
  senderName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  senderAvatar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  tripId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  tripCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  tripTitle: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  destination: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  hostName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.STRING, // 'join_request', 'request_accepted', 'request_declined', 'trip_alert'
    defaultValue: "join_request",
  },
  direction: {
    type: DataTypes.STRING, // 'received' (incoming to host) or 'sent' (sent by applicant)
    defaultValue: "received",
  },
  status: {
    type: DataTypes.STRING, // 'pending', 'accepted', 'declined', 'info'
    defaultValue: "pending",
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isDismissed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
};

export default NotificationModel;
