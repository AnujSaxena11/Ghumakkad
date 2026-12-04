import { io } from 'socket.io-client'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

class ChatSocketService {
  constructor() {
    this.socket = null
    this.listeners = new Map()
    this.currentRoom = null
    this.onlineUserIds = new Set()
    this.lastSeenByUser = {}
    this.initSocket()
  }

  initSocket() {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null
      this.socket = io(BACKEND_URL, {
        withCredentials: true,
        autoConnect: true,
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      })

      this.socket.on('connect', () => {
        this.socket.emit('getPresence', (snap) => {
          if (snap) this.applyPresenceSnapshot(snap)
        })
        if (this.currentRoom && /^\d+$/.test(String(this.currentRoom))) {
          this.socket.emit('joinTrip', { tripId: Number(this.currentRoom) })
        }
      })

      this.socket.on('presenceSync', (snap) => {
        this.applyPresenceSnapshot(snap)
      })

      this.socket.on('userOnline', (snap) => {
        this.applyPresenceSnapshot(snap)
      })

      this.socket.on('userOffline', (snap) => {
        this.applyPresenceSnapshot(snap)
      })

      this.socket.on('disconnect', (reason) => {
        // Socket disconnected
      })

      this.socket.on('groupMessage', (msg) => {
        this.notify('groupMessage', msg)
      })

      this.socket.on('publicTripInquiryMessage', (msg) => {
        this.notify('publicTripInquiryMessage', msg)
      })

      this.socket.on('privateMessage', (msg) => {
        this.notify('privateMessage', msg)
      })

      this.socket.on('chatError', (err) => {
        this.notify('chatError', err)
      })

      this.socket.on('newNotification', (data) => {
        this.notify('newNotification', data)
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('ghummakad-request-update'))
        }
      })

      this.socket.on('notificationUpdated', (data) => {
        this.notify('notificationUpdated', data)
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('ghummakad-request-update'))
        }
      })

      this.socket.on('tripExpenseUpdated', (data) => {
        this.notify('tripExpenseUpdated', data)
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('ghummakad-expense-update', { detail: data }))
        }
      })

      // Multi-tab sync fallback
      window.addEventListener('storage', (e) => {
        if (e.key === 'ghummakad_realtime_msg') {
          try {
            const data = JSON.parse(e.newValue)
            if (data && data.event) {
              this.notify(data.event, data.payload)
            }
          } catch {}
        }
      })

      // Re-authenticate socket when user logs in or switches accounts
      window.addEventListener('ghummakad-user-switched', () => {
        this.reconnect()
      })
    } catch (e) {
      console.warn('Socket client initialization fallback to broadcast channel:', e)
    }
  }

  reconnect() {
    try {
      if (this.socket) {
        this.socket.disconnect()
        this.socket = null
      }
      this.initSocket()
    } catch {}
  }

  joinTrip(tripId) {
    if (!tripId) return
    const isNumeric = /^\d+$/.test(String(tripId))
    const id = isNumeric ? Number(tripId) : String(tripId).toUpperCase()
    this.currentRoom = String(id)
    if (this.socket && this.socket.connected && isNumeric) {
      this.socket.emit('joinTrip', { tripId: id }, () => {})
    }
  }

  leaveTrip(tripId) {
    if (!tripId) return
    const isNumeric = /^\d+$/.test(String(tripId))
    const id = isNumeric ? Number(tripId) : String(tripId).toUpperCase()
    if (this.socket && this.socket.connected && isNumeric) {
      this.socket.emit('leaveTrip', { tripId: id })
    }
    if (this.currentRoom === String(id)) this.currentRoom = null
  }

  async sendViaRest(tripId, message, recipientId = null) {
    if (!/^\d+$/.test(String(tripId))) return null
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      }
      const res = await fetch(`${BACKEND_URL}/api/chat/${Number(tripId)}/messages`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          message,
          ...(recipientId && /^\d+$/.test(String(recipientId)) ? { recipientId: Number(recipientId) } : {}),
        }),
      })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        return data?.message || null
      }
    } catch {}
    return null
  }

  sendGroupMessage(tripId, message, currentUser, clientMsgId = null) {
    const isNumeric = /^\d+$/.test(String(tripId))
    const id = isNumeric ? Number(tripId) : String(tripId).toUpperCase()
    const text = (message || '').trim()
    if (!text) return Promise.resolve(null)

    const payload = {
      id: clientMsgId || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      tripId: String(id),
      senderId: currentUser?.id || currentUser?.email || 'current-user',
      senderName: currentUser?.name || 'Explorer',
      senderAvatar: (currentUser?.name || 'E').charAt(0).toUpperCase(),
      message: text,
      type: 'group',
      createdAt: new Date().toISOString(),
    }

    if (this.socket && this.socket.connected && isNumeric) {
      this.socket.emit('groupMessage', { tripId: id, message: text }, (ack) => {
        if (ack?.error) {
          this.sendViaRest(id, text)
        }
      })
    } else if (isNumeric) {
      this.sendViaRest(id, text)
    }

    // Broadcast locally across same-browser tabs
    try {
      localStorage.setItem('ghummakad_realtime_msg', JSON.stringify({
        event: 'groupMessage',
        payload,
        t: Date.now(),
      }))
    } catch {}

    return Promise.resolve(payload)
  }

  async sendInquiryMessage(tripId, visitorId, message) {
    const numericTripId = Number.isInteger(Number(tripId)) && Number(tripId) > 0 ? Number(tripId) : null
    const text = (message || '').trim()
    if (!numericTripId || !text) throw new Error('A saved trip and message are required.')

    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null
    const response = await fetch(`${BACKEND_URL}/api/chat/${numericTripId}/public-inquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        tripId: numericTripId,
        ...(visitorId ? { visitorId: Number(visitorId) } : {}),
        message: text,
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Unable to send inquiry.')
    }
    return data.message
  }

  subscribe(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)

    return () => {
      const set = this.listeners.get(event)
      if (set) set.delete(callback)
    }
  }

  notify(event, data) {
    const set = this.listeners.get(event)
    if (set) {
      set.forEach((cb) => {
        try {
          cb(data)
        } catch (err) {
          console.error(`Error in socket listener for ${event}:`, err)
        }
      })
    }
  }

  sendPrivateMessage(tripId, recipientId, message, currentUser, clientMsgId = null) {
    const isNumericTrip = /^\d+$/.test(String(tripId))
    const isNumericRecipient = /^\d+$/.test(String(recipientId))
    const id = isNumericTrip ? Number(tripId) : String(tripId).toUpperCase()
    const targetRecipientId = isNumericRecipient ? Number(recipientId) : String(recipientId)
    const text = (message || '').trim()
    if (!text || !recipientId) return Promise.resolve(null)

    const payload = {
      id: clientMsgId || `pm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      tripId: String(id),
      senderId: currentUser?.id || currentUser?.email || 'current-user',
      recipientId: String(targetRecipientId),
      senderName: currentUser?.name || 'Explorer',
      senderAvatar: (currentUser?.name || 'E').charAt(0).toUpperCase(),
      message: text,
      type: 'private',
      createdAt: new Date().toISOString(),
    }

    if (this.socket && this.socket.connected && isNumericTrip && isNumericRecipient) {
      this.socket.emit('privateMessage', {
        tripId: id,
        recipientId: targetRecipientId,
        message: text,
      }, (ack) => {
        if (ack?.error) {
          this.sendViaRest(id, text, targetRecipientId)
        }
      })
    } else if (isNumericTrip && isNumericRecipient) {
      this.sendViaRest(id, text, targetRecipientId)
    }

    try {
      localStorage.setItem('ghummakad_realtime_msg', JSON.stringify({
        event: 'privateMessage',
        payload,
        t: Date.now(),
      }))
    } catch {}

    return Promise.resolve(payload)
  }

  async unsendMessage(tripId, messageId, recipientId = null) {
    const id = String(tripId).toUpperCase()
    const payload = {
      tripId: id,
      messageId,
      recipientId,
      isUnsent: true,
    }

    if (/^\d+$/.test(String(tripId)) && /^\d+$/.test(String(messageId))) {
      try {
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        await fetch(`${BACKEND_URL}/api/chat/${encodeURIComponent(tripId)}/messages/${encodeURIComponent(messageId)}`, {
          method: 'DELETE',
          headers,
          credentials: 'include',
        })
      } catch {}
    }

    try {
      localStorage.setItem('ghummakad_realtime_msg', JSON.stringify({
        event: 'unsendMessage',
        payload,
        t: Date.now(),
      }))
    } catch {}

    this.notify('unsendMessage', payload)
    return payload
  }

  applyPresenceSnapshot(snap) {
    if (!snap) return
    if (Array.isArray(snap.onlineUserIds)) {
      this.onlineUserIds = new Set(snap.onlineUserIds.map((id) => String(id)))
    }
    if (snap.lastSeenByUser && typeof snap.lastSeenByUser === 'object') {
      this.lastSeenByUser = { ...this.lastSeenByUser, ...snap.lastSeenByUser }
    }
    this.notify('presenceUpdate', this.getPresence())
  }

  getPresence() {
    return {
      onlineUserIds: this.onlineUserIds,
      lastSeenByUser: this.lastSeenByUser,
    }
  }

  async fetchPresence() {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await fetch(`${BACKEND_URL}/api/chat/presence`, {
        headers,
        credentials: 'include',
      })
      if (res.ok) {
        const snap = await res.json()
        this.applyPresenceSnapshot(snap)
        return this.getPresence()
      }
    } catch {}
    return this.getPresence()
  }

  isMemberOnline(member, currentUser) {
    if (!member) return false
    const myId = currentUser?.id ? String(currentUser.id) : null
    const myName = (currentUser?.name || '').toLowerCase().trim()
    const mId = member.userId || member.id ? String(member.userId || member.id) : null
    const mName = (member.name || '').toLowerCase().trim()

    if (mName === 'you' || mName.startsWith('you ') || (myName && mName === myName)) {
      return Boolean(currentUser)
    }
    if (myId && mId && mId === myId) return true
    if (mId && this.onlineUserIds.has(mId)) return true
    return false
  }

  getMemberLastActive(member) {
    if (!member) return null
    const mId = member.userId || member.id ? String(member.userId || member.id) : null
    return (mId && this.lastSeenByUser[mId]) || member.last_active || null
  }

  // Fetch REST history with fallback
  async fetchTripHistory(tripId, recipientId = null) {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const qs = recipientId ? `?recipientId=${encodeURIComponent(recipientId)}` : ''
      const res = await fetch(`${BACKEND_URL}/api/chat/${encodeURIComponent(tripId)}/history${qs}`, {
        headers,
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json()
        return Array.isArray(data?.messages) ? data.messages : (Array.isArray(data) ? data : [])
      }
    } catch {}
    return null
  }
}

export const chatSocketService = new ChatSocketService()
export default chatSocketService
