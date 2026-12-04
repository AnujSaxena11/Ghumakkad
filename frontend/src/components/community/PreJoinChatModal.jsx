import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  Send,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Crown,
  User,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { chatSocketService } from '../../services/chatSocketService'
import { ChatMessagesSkeleton } from './TripSkeleton'

export default function PreJoinChatModal({
  isOpen,
  onClose,
  trip,
  applicant,
  isHost,
  currentUser,
  onAcceptApplicant,
  onDeclineApplicant,
}) {
  const isJoinRequest = isHost && applicant?.isJoinRequest === true
  const canDecideJoinRequest = isJoinRequest && applicant?.status === 'pending'
  const applicantDisplayName = applicant?.name || applicant?.applicantName || applicant?.senderName || 'Explorer'
  const applicantDisplayEmail = applicant?.email || applicant?.applicantEmail || ''
  const applicantIdentifier = applicantDisplayEmail || applicantDisplayName || 'explorer'
  const numericTripId = Number.isInteger(Number(trip?.id)) && Number(trip?.id) > 0 ? Number(trip.id) : null
  const visitorUserId = isHost
    ? (Number.isInteger(Number(applicant?.senderId)) && Number(applicant?.senderId) > 0
        ? Number(applicant.senderId)
        : Number.isInteger(Number(applicant?.userId)) && Number(applicant?.userId) > 0
          ? Number(applicant.userId)
          : null)
    : (Number.isInteger(Number(currentUser?.id)) && Number(currentUser?.id) > 0 ? Number(currentUser.id) : null)
  const chatStorageKey = `ghummakad_inquiry_${trip?.code || trip?.id}_${applicantIdentifier}`

  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState([])
  const [inputText, setInputText] = useState('')
  const [sendError, setSendError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isAccepted, setIsAccepted] = useState(isJoinRequest && applicant?.status === 'accepted')
  const scrollRef = useRef(null)

  // Load persistent conversation from Cloud Neon PostgreSQL (with localStorage fallback)
  useEffect(() => {
    if (!isOpen || !trip) return
    let cancelled = false

    setLoading(true)
    const loadConversation = async () => {
      try {
        if (numericTripId && visitorUserId) {
          const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
          const token = localStorage.getItem('ghummakad_token')
          const headers = token ? { Authorization: `Bearer ${token}` } : {}
          const res = await fetch(
            `${backendUrl}/api/chat/${numericTripId}/public-inquiries/${visitorUserId}/history`,
            { headers, credentials: 'include' }
          )
          if (res.ok && !cancelled) {
            const data = await res.json().catch(() => ({}))
            const dbMsgs = Array.isArray(data?.messages) ? data.messages : []
            if (dbMsgs.length > 0) {
              const mapped = dbMsgs.map((m) => ({
                id: m.id,
                senderId: m.senderId,
                senderEmail: m.senderEmail || '',
                senderName: m.senderName || 'Explorer',
                isSenderHost: Number(m.senderId) !== Number(visitorUserId),
                text: m.message,
                time: new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              }))
              setMessages(mapped)
              try {
                localStorage.setItem(chatStorageKey, JSON.stringify(mapped))
              } catch {}
              setLoading(false)
              return
            }
          }
        }

        if (cancelled) return
        if (cancelled) return
        const requestMessage = isJoinRequest && applicant?.message?.trim()
        setMessages(requestMessage ? [{
          id: `join-request-${applicant.id || visitorUserId}`,
          senderId: visitorUserId,
          senderEmail: applicantDisplayEmail,
          senderName: applicantDisplayName,
          isSenderHost: false,
          text: requestMessage,
          time: applicant?.time || '',
        }] : [])
      } catch {
        if (!cancelled) setMessages([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadConversation()

    // Subscribe to real-time incoming messages via socket & broadcast
    const unsubscribe = chatSocketService.subscribe('publicTripInquiryMessage', (inq) => {
      const inqTrip = String(inq?.tripId || '').toUpperCase()
      const inqCode = String(inq?.tripCode || '').toUpperCase()
      const matchesTrip =
        (numericTripId && inqTrip === String(numericTripId)) ||
        (trip?.code && (inqTrip === String(trip.code).toUpperCase() || inqCode === String(trip.code).toUpperCase()))
      const matchesConversation = Number(inq?.visitorId) === Number(visitorUserId)

      if (inq && matchesTrip && matchesConversation) {
        const inqIsFromMe =
          (currentUser?.id != null && inq.senderId != null && String(inq.senderId) === String(currentUser.id)) ||
          (currentUser?.email && (inq.senderEmail === currentUser.email || inq.senderId === currentUser.email))

        // Ignore self-echoes (handleSend already appends our message optimistically)
        if (inqIsFromMe) return

        setMessages((prev) => {
          if (prev.some((m) => m.id === inq.id)) return prev
          const formatted = {
            id: inq.id,
            senderId: inq.senderId,
            senderEmail: inq.senderEmail || inq.senderId,
            senderName: inq.senderName || 'Explorer',
            isSenderHost: typeof inq.isSenderHost === 'boolean' ? inq.isSenderHost : !isHost,
            text: inq.message,
            time: new Date(inq.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
          const updated = [...prev, formatted]
          try {
            localStorage.setItem(chatStorageKey, JSON.stringify(updated))
          } catch {}
          return updated
        })
      }
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [isOpen, trip, applicant, chatStorageKey, isHost, isJoinRequest, numericTripId, visitorUserId, currentUser?.id, currentUser?.email])

  useEffect(() => {
    setIsAccepted(isJoinRequest && applicant?.status === 'accepted')
  }, [isJoinRequest, applicant?.status])

  // Auto-scroll to bottom on new message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  if (!isOpen || !trip) return null

  const handleSend = async (e) => {
    e?.preventDefault()
    if (!inputText.trim() || isSending) return

    const text = inputText.trim()
    setIsSending(true)
    setSendError('')
    try {
      const sent = await chatSocketService.sendInquiryMessage(
        numericTripId,
        visitorUserId,
        text
      )
      const newMsg = {
        id: sent.id,
        senderId: sent.senderId,
        senderName: sent.senderName || currentUser?.name || 'Explorer',
        isSenderHost: Number(sent.senderId) !== Number(visitorUserId),
        text: sent.message,
        time: new Date(sent.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages((previous) => [...previous, newMsg])
      setInputText('')
    } catch (error) {
      setSendError(error.message || 'Unable to send inquiry.')
    } finally {
      setIsSending(false)
    }
  }

  const handleAccept = async () => {
    if (!canDecideJoinRequest || !onAcceptApplicant) return
    const result = await onAcceptApplicant(applicant)
    if (result === false || result?.error) {
      setSendError(result?.error || 'Unable to accept this request.')
      return
    }
    setIsAccepted(true)

    // Add confirmation system message into chat
    const systemNotice = {
      id: `sys-${Date.now()}`,
      senderEmail: 'system',
      senderName: 'System',
      isSystem: true,
      text: `✓ ${applicant?.name || 'Explorer'} was officially verified and accepted into the Expedition Crew!`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    const updated = [...messages, systemNotice]
    setMessages(updated)
    try {
      localStorage.setItem(chatStorageKey, JSON.stringify(updated))
    } catch {}
  }

  const handleDecline = async () => {
    if (!canDecideJoinRequest || !onDeclineApplicant) return
    const result = await onDeclineApplicant(
      applicant?.id || applicant?.name,
      applicant?.name,
      applicant?.applicantUserId || applicant?.userId || applicant?.senderId
    )
    if (result === false || result?.error) {
      setSendError(result?.error || 'Unable to decline this request.')
      return
    }
    setMessages([])
    try {
      localStorage.removeItem(chatStorageKey)
    } catch {}
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-[560px] rounded-3xl border shadow-2xl flex flex-col justify-between overflow-hidden text-[#1A1816] animate-in zoom-in-95 duration-200"
        style={{
          background: 'linear-gradient(155deg, #FFFFFF 0%, #FDF0D5 70%, #FAF0DC 100%)',
          borderColor: 'rgba(193, 18, 31, 0.22)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ─── CHAT HEADER ─── */}
        <div className="p-4 sm:p-4.5 bg-white/95 border-b border-[#C1121F]/15 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3 truncate">
            <div className="w-10 h-10 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-sm flex items-center justify-center shadow-xs shrink-0">
              {isHost ? (applicant?.avatar || applicant?.applicantAvatar || applicantDisplayName.charAt(0).toUpperCase()) : (trip.organizer || 'H').charAt(0).toUpperCase()}
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <h3 className="font-brand font-black text-sm text-[#1A1816] truncate">
                  {isHost
                    ? `${isJoinRequest ? 'Review & Chat' : 'Inquiry'}: ${applicantDisplayName}`
                    : `Host Chat: ${trip.organizer || trip.hostName || trip.host || 'Host'}`}
                </h3>
                {isJoinRequest && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold uppercase tracking-wider border border-amber-300 shrink-0">
                    Applicant
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#1A1816]/65 truncate">
                {isHost ? `${applicantDisplayEmail || 'Applicant'} • #${trip.code}` : `Expedition Host • #${trip.code}`}
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {canDecideJoinRequest && !isAccepted && (
              <>
                <button
                  type="button"
                  onClick={handleDecline}
                  className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs cursor-pointer transition-all"
                  title="Decline applicant"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={handleAccept}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs hover:scale-105 active:scale-95 transition-all"
                  title="Accept and admit into expedition crew"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Accept Explorer</span>
                </button>
              </>
            )}

            {isJoinRequest && isAccepted && (
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1 border border-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Accepted</span>
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-black/5 text-[#1A1816]/70 hover:text-[#1A1816] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ─── LIGHT-THEMED CHAT MESSAGES BODY ─── */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-gradient-to-b from-[#FAF0DC]/50 via-[#FDF0D5]/70 to-[#FAF0DC]/90"
        >
          {/* Top Verification Helper Banner */}
          <div className="p-3 rounded-2xl bg-white/80 border border-[#C1121F]/15 text-xs text-[#1A1816]/75 shadow-2xs flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#C1121F] shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              {isHost && isJoinRequest ? (
                <span>
                  <strong>Host Verification Hub:</strong> Chat with <strong>{applicantDisplayName}</strong> to verify fitness, gear preparedness, or dietary preferences before approving their membership.
                </span>
              ) : (
                <span>
                  <strong>Pre-Join Inquiry:</strong> Chat directly with Host <strong>{trip.organizer || trip.hostName || trip.host || 'Host'}</strong> to ask route or gear questions.
                </span>
              )}
            </div>
          </div>

          {/* SKELETON LOADER STATE */}
          {loading ? (
            <ChatMessagesSkeleton />
          ) : (
            /* MESSAGES STREAM */
            messages.map((msg) => {
              if (msg.isSystem) {
                return (
                  <div key={msg.id} className="text-center my-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{msg.text}</span>
                    </span>
                  </div>
                )
              }

              // Sent by current user -> ALIGN RIGHT
              // Received from the other person -> ALIGN LEFT
              const isMe =
                (currentUser?.email && msg.senderEmail === currentUser.email) ||
                (isHost && msg.isSenderHost) ||
                (!isHost && !msg.isSenderHost)

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end ml-auto' : 'items-start mr-auto'} max-w-[82%]`}
                >
                  {/* Sender Tag */}
                  <span className="text-[10px] font-semibold text-[#1A1816]/60 mb-0.5 px-1.5">
                    {isMe ? 'You' : msg.senderName} {msg.isSenderHost ? '👑 (Host)' : '🎒'}
                  </span>

                  {/* Message Bubble: Light colors theme */}
                  <div
                    className={`p-3 sm:p-3.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                      isMe
                        ? 'bg-[#C1121F] text-[#FDF0D5] rounded-tr-xs shadow-[0_2px_8px_rgba(193,18,31,0.22)]'
                        : 'bg-white text-[#1A1816] border border-[#C1121F]/15 rounded-tl-xs shadow-[0_2px_6px_rgba(0,0,0,0.04)]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>

                  {/* Timestamp */}
                  <span className="text-[9.5px] text-[#1A1816]/50 mt-0.5 px-1 font-mono">
                    {msg.time}
                  </span>
                </div>
              )
            })
          )}
        </div>

        {/* ─── MESSAGE INPUT FORM ─── */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-white/95 border-t border-[#C1121F]/15 flex items-center gap-2 shadow-sm"
        >
          {sendError && <p role="alert" className="absolute bottom-[4.5rem] left-4 right-4 text-xs text-[#C1121F]">{sendError}</p>}
          <input
            type="text"
            placeholder={
              isHost
                ? `Type message to verify ${applicant?.name || 'explorer'}...`
                : `Type question to Host ${trip.organizer || ''}...`
            }
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-full bg-[#FAF0DC]/50 border border-[#C1121F]/20 text-xs text-[#1A1816] placeholder-[#1A1816]/45 focus:outline-none focus:border-[#C1121F] focus:bg-white shadow-2xs"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="p-2.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] disabled:opacity-40 text-[#FDF0D5] transition-all cursor-pointer shadow-xs hover:scale-105 active:scale-95 disabled:scale-100"
            title="Send Message"
          >
            <Send className="w-4 h-4 stroke-[2.2]" />
          </button>
        </form>
      </div>
    </div>
  )
}
