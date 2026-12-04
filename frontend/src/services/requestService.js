import { getActiveUser, scopedKey } from '../utils/userScope.js'
import { getCsrfToken as getCachedCsrfToken } from '../utils/csrfToken.js'

const SENT_KEY = 'ghummakad_sent_requests'
const RECEIVED_KEY = 'ghummakad_received_requests'
const DISMISSED_SENT_NOTIFICATIONS_KEY = 'ghummakad_dismissed_sent_request_notifications'
const DISMISSED_RECEIVED_NOTIFICATIONS_KEY = 'ghummakad_dismissed_received_request_notifications'
const INQUIRY_KEY = 'ghummakad_inquiry_messages'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

function isCodeJoinRequest(request) {
  return request?.source === 'code' || request?.type === 'code' || request?.message === 'Join request sent using the trip code.'
}

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(scopedKey(key)) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function writeList(key, value) {
  try {
    localStorage.setItem(scopedKey(key), JSON.stringify(value))
    window.dispatchEvent(new CustomEvent('ghummakad-request-update'))
  } catch {}
}

function readDismissedNotificationIds(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(scopedKey(key)) || '[]')
    return new Set(Array.isArray(ids) ? ids.map(String) : [])
  } catch {
    return new Set()
  }
}

function dismissNotificationIds(key, ids) {
  const dismissed = readDismissedNotificationIds(key)
  ids.forEach((id) => dismissed.add(String(id)))
  try {
    localStorage.setItem(scopedKey(key), JSON.stringify([...dismissed]))
    window.dispatchEvent(new CustomEvent('ghummakad-request-update'))
  } catch {}
}

async function getCsrfToken() {
  if (localStorage.getItem('ghummakad_token')) return ''
  return getCachedCsrfToken(`${API_BASE_URL}/auth/csrf-token`)
}

const formatTime = (value) => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export const requestService = {
  getSentRequests() {
    return readList(SENT_KEY)
  },

  getReceivedRequests() {
    return readList(RECEIVED_KEY)
  },

  getCodeSentRequests() {
    return this.getSentRequests().filter(isCodeJoinRequest)
  },

  getCodeReceivedRequests() {
    return this.getReceivedRequests().filter(isCodeJoinRequest)
  },

  getVisibleSentRequestNotifications() {
    const dismissed = readDismissedNotificationIds(DISMISSED_SENT_NOTIFICATIONS_KEY)
    return this.getCodeSentRequests().filter((request) => !dismissed.has(String(request.id)))
  },

  getVisibleReceivedRequestNotifications() {
    const dismissed = readDismissedNotificationIds(DISMISSED_RECEIVED_NOTIFICATIONS_KEY)
    return this.getCodeReceivedRequests().filter((request) => !dismissed.has(String(request.id)))
  },

  getUnreadCount() {
    return this.getVisibleReceivedRequestNotifications().filter((request) => request.status === 'pending').length
  },

  dismissSentRequestNotification(id) {
    dismissNotificationIds(DISMISSED_SENT_NOTIFICATIONS_KEY, [id])
  },

  dismissReceivedRequestNotification(id) {
    dismissNotificationIds(DISMISSED_RECEIVED_NOTIFICATIONS_KEY, [id])
  },

  clearSentRequestNotifications() {
    dismissNotificationIds(DISMISSED_SENT_NOTIFICATIONS_KEY, this.getSentRequests().map((request) => request.id))
  },

  clearReceivedRequestNotifications() {
    dismissNotificationIds(DISMISSED_RECEIVED_NOTIFICATIONS_KEY, this.getReceivedRequests().map((request) => request.id))
  },

  async syncFromCloud() {
    const token = localStorage.getItem('ghummakad_token')
    if (!token) return
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const [sentResponse, tripsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/request/my-requests`, { headers, credentials: 'include' }),
        fetch(`${API_BASE_URL}/trip/trips`, { headers, credentials: 'include' }),
      ])
      if (sentResponse.ok) {
        const data = await sentResponse.json()
        const rows = Array.isArray(data.allRequests) ? data.allRequests : []
        writeList(SENT_KEY, rows.map((row) => ({
          ...row,
          id: String(row.id),
          source: row.type || row.source || 'code',
          tripCode: row.Trip?.joinCode || row.tripCode || String(row.tripId),
          tripTitle: row.Trip?.name || row.tripTitle || '',
          hostName: row.Trip?.hostName || row.hostName || '',
          status: row.status || 'pending',
          time: formatTime(row.createdAt || Date.now()),
        })))
      }

      if (!tripsResponse.ok) return
      const tripData = await tripsResponse.json()
      const hostedTrips = (Array.isArray(tripData.trips) ? tripData.trips : []).filter((item) => item.role === 'admin' && item.Trip)
      const incomingGroups = await Promise.all(hostedTrips.map(async ({ Trip }) => {
        const response = await fetch(`${API_BASE_URL}/request/${Trip.id}`, { headers, credentials: 'include' })
        if (!response.ok) return []
        const data = await response.json()
        return (Array.isArray(data.allRequests) ? data.allRequests : []).map((row) => ({
          ...row,
          id: String(row.id),
          source: row.type || row.source || 'code',
          tripId: Trip.id,
          tripCode: Trip.joinCode || String(Trip.id),
          tripTitle: Trip.name,
          applicantName: row.UserAuth?.name || row.userAuth?.name || '',
          applicantEmail: row.UserAuth?.email || row.userAuth?.email || '',
          applicantUserId: row.userId,
          applicantAvatar: (row.UserAuth?.name || row.userAuth?.name || '').charAt(0).toUpperCase(),
          status: row.status || 'pending',
          message: row.message || '',
          time: formatTime(row.createdAt || Date.now()),
        }))
      }))
      writeList(RECEIVED_KEY, incomingGroups.flat())
    } catch {}
  },

  sendJoinRequest(request) {
    const existing = this.getSentRequests().find((item) => item.tripCode === request.tripCode && item.status === 'pending')
    if (existing) return existing
    const createdAt = new Date()
    const saved = {
      ...request,
      id: request.id || `request-${createdAt.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      status: request.status || 'pending',
      time: request.time || formatTime(createdAt),
      createdAt: request.createdAt || createdAt.toISOString(),
    }
    writeList(SENT_KEY, [saved, ...this.getSentRequests()])
    return saved
  },

  async acceptReceivedRequest(id) {
    const request = this.getReceivedRequests().find((item) => item.id === id)
    if (request?.tripId && request.applicantUserId) {
      const csrfToken = await getCsrfToken()
      const token = localStorage.getItem('ghummakad_token')
      const response = await fetch(`${API_BASE_URL}/request/accept/${request.tripId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        credentials: 'include',
        body: JSON.stringify({ userId: request.applicantUserId }),
      })
      if (!response.ok) return false
    }
    writeList(RECEIVED_KEY, this.getReceivedRequests().map((item) => item.id === id ? { ...item, status: 'accepted' } : item))
    return true
  },

  async declineReceivedRequest(id) {
    const request = this.getReceivedRequests().find((item) => item.id === id)
    if (request?.tripId && request.applicantUserId) {
      const csrfToken = await getCsrfToken()
      const token = localStorage.getItem('ghummakad_token')
      const response = await fetch(`${API_BASE_URL}/request/reject/${request.tripId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        credentials: 'include',
        body: JSON.stringify({ userId: request.applicantUserId }),
      })
      if (!response.ok) return false
    }
    writeList(RECEIVED_KEY, this.getReceivedRequests().map((item) => item.id === id ? { ...item, status: 'declined' } : item))
    return true
  },

  deleteSentRequest(id) {
    writeList(SENT_KEY, this.getSentRequests().filter((request) => request.id !== id))
  },

  deleteReceivedRequest(id) {
    writeList(RECEIVED_KEY, this.getReceivedRequests().filter((request) => request.id !== id))
  },

  clearSentRequests() {
    writeList(SENT_KEY, [])
  },

  clearReceivedRequests() {
    writeList(RECEIVED_KEY, [])
  },

  updateSentRequests(requests) {
    writeList(SENT_KEY, requests)
  },

  updateReceivedRequests(requests) {
    writeList(RECEIVED_KEY, requests)
  },

  getInquiryMessages(tripCode) {
    try {
      const conversations = JSON.parse(localStorage.getItem(scopedKey(INQUIRY_KEY)) || '{}')
      return Array.isArray(conversations[tripCode]) ? conversations[tripCode] : []
    } catch {
      return []
    }
  },

  sendInquiryMessage(tripCode, text, sender = 'user', senderName = getActiveUser()?.name || '') {
    if (!tripCode || !text?.trim()) return this.getInquiryMessages(tripCode)
    let conversations = {}
    try {
      conversations = JSON.parse(localStorage.getItem(scopedKey(INQUIRY_KEY)) || '{}')
    } catch {}
    const messages = Array.isArray(conversations[tripCode]) ? conversations[tripCode] : []
    conversations[tripCode] = [...messages, {
      id: `message-${Date.now()}`,
      text: text.trim(),
      sender,
      senderName,
      createdAt: new Date().toISOString(),
    }]
    try {
      localStorage.setItem(scopedKey(INQUIRY_KEY), JSON.stringify(conversations))
      window.dispatchEvent(new CustomEvent('ghummakad-request-update'))
    } catch {}
    return conversations[tripCode]
  },
}
