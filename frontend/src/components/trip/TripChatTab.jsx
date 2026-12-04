import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Crown,
  Info,
  Lock,
  MessageSquare,
  MoreVertical,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { chatSocketService } from '../../services/chatSocketService'
import useConfirmDialog from '../../hooks/useConfirmDialog'
import {
  formatExactLastSeen,
  formatLastChatted,
  formatMessageDate,
  formatMessageTime,
} from '../../utils/chatDateUtils'

function getMemberKey(m, idx) {
  return String(m?.userId || m?.id || m?.email || m?.name || `crew-${idx}`)
}

function isCreatorMember(m, idx, trip) {
  return Boolean(
    idx === 0 ||
      m?.isCreator ||
      (m?.role && /host|creator|leader/i.test(m.role)) ||
      (trip?.hostName && m?.name === trip.hostName)
  )
}

export default function TripChatTab({
  trip,
  isAcceptedMember,
  isCompleted,
  activeCrew = [],
  chatMessages = [],
  currentUser,
  roleMode,
  chatInput,
  setChatInput,
  handleSendMessage,
}) {
  const { confirm, confirmationDialog } = useConfirmDialog()
  const myId = String(currentUser?.id || currentUser?.email || 'current-user')
  const myName = (currentUser?.name || 'You').toLowerCase().trim()

  // Channel: 'group' | memberKey (1-on-1 DM with that crew member)
  const [activeChannel, setActiveChannel] = useState('group')
  const [sidebarSearch, setSidebarSearch] = useState('')
  const [mobilePanel, setMobilePanel] = useState('chat') // 'list' | 'chat'

  // In-chat search
  const [showChatSearch, setShowChatSearch] = useState(false)
  const [chatSearchQuery, setChatSearchQuery] = useState('')
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0)

  // Message hover / unsend
  const [hoveredMsgId, setHoveredMsgId] = useState(null)
  const [unsentIds, setUnsentIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_unsent_${trip?.code}`)
      return new Set(saved ? JSON.parse(saved) : [])
    } catch {
      return new Set()
    }
  })

  // 1-on-1 DM messages keyed by partnerKey
  const [dmMap, setDmMap] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_dm_${trip?.code}_${myId}`)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })
  const [dmInput, setDmInput] = useState('')

  // Muted & Blocked crew members (persisted per user)
  const [mutedIds, setMutedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_muted_${myId}`)
      return new Set(saved ? JSON.parse(saved) : [])
    } catch {
      return new Set()
    }
  })
  const [blockedIds, setBlockedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_blocked_${myId}`)
      return new Set(saved ? JSON.parse(saved) : [])
    } catch {
      return new Set()
    }
  })
  const [showOptionsMenu, setShowOptionsMenu] = useState(false)
  const [showBlockConfirm, setShowBlockConfirm] = useState(false)
  const [presenceTick, setPresenceTick] = useState(0)

  useEffect(() => {
    chatSocketService.fetchPresence()
    const unsub = chatSocketService.subscribe('presenceUpdate', () => {
      setPresenceTick((t) => t + 1)
    })
    return unsub
  }, [])

  const messagesContainerRef = useRef(null)
  const chatInputRef = useRef(null)
  const chatSearchInputRef = useRef(null)
  const optionsMenuRef = useRef(null)

  // Normalize crew members excluding the current user
  const crewPeers = useMemo(() => {
    return (activeCrew || [])
      .map((m, idx) => ({
        ...m,
        _key: getMemberKey(m, idx),
        _isLeader: isCreatorMember(m, idx, trip),
      }))
      .filter((m) => {
        const nameLower = (m.name || '').toLowerCase().trim()
        const idStr = String(m.userId || m.id || '')
        if (nameLower === 'you' || nameLower.startsWith('you ')) return false
        if (myName && nameLower === myName) return false
        if (idStr && idStr === myId) return false
        return true
      })
  }, [activeCrew, trip, myId, myName])

  const filteredPeers = useMemo(() => {
    if (!sidebarSearch.trim()) return crewPeers
    const q = sidebarSearch.toLowerCase().trim()
    return crewPeers.filter((m) => (m.name || '').toLowerCase().includes(q))
  }, [crewPeers, sidebarSearch])

  const activePartner = useMemo(() => {
    if (activeChannel === 'group') return null
    return crewPeers.find((m) => m._key === activeChannel) || null
  }, [activeChannel, crewPeers])

  // Persist DM map, unsent, muted, blocked
  useEffect(() => {
    try {
      localStorage.setItem(`ghummakad_dm_${trip?.code}_${myId}`, JSON.stringify(dmMap))
    } catch {}
  }, [dmMap, trip?.code, myId])

  useEffect(() => {
    try {
      localStorage.setItem(`ghummakad_unsent_${trip?.code}`, JSON.stringify(Array.from(unsentIds)))
    } catch {}
  }, [unsentIds, trip?.code])

  // Subscribe to real-time private messages & unsend events
  useEffect(() => {
    if (!trip?.code) return

    const unsubPrivate = chatSocketService.subscribe('privateMessage', (msg) => {
      const msgTrip = String(msg?.tripId || '').toUpperCase()
      const matchesTrip =
        (trip?.id && msgTrip === String(trip.id).toUpperCase()) ||
        (trip?.code && msgTrip === String(trip.code).toUpperCase())
      if (!msg || !matchesTrip) return
      const partnerKey =
        String(msg.senderId) === myId ? String(msg.recipientId) : String(msg.senderId)
      if (!partnerKey) return

      setDmMap((prev) => {
        const existing = prev[partnerKey] || []
        if (existing.some((m) => m.id === msg.id)) return prev
        const incomingText = msg.message || msg.text || ''
        if (String(msg.senderId) === myId) {
          const optIdx = existing.findIndex(
            (m) => String(m.id).startsWith('pm-') && m.text === incomingText
          )
          if (optIdx !== -1) {
            return {
              ...prev,
              [partnerKey]: existing.map((m, idx) =>
                idx === optIdx ? { ...m, id: msg.id, createdAt: msg.createdAt || m.createdAt } : m
              ),
            }
          }
        }
        return {
          ...prev,
          [partnerKey]: [
            ...existing,
            {
              id: msg.id,
              sender: String(msg.senderId) === myId ? 'You' : msg.senderName || 'Crew Member',
              senderId: msg.senderId,
              recipientId: msg.recipientId,
              text: incomingText,
              createdAt: msg.createdAt || new Date().toISOString(),
              time: formatMessageTime(msg.createdAt || new Date()),
              isUnsent: Boolean(msg.isUnsent),
            },
          ],
        }
      })
    })

    const unsubUnsend = chatSocketService.subscribe('unsendMessage', (payload) => {
      const pTrip = String(payload?.tripId || '').toUpperCase()
      const matchesTrip =
        (trip?.id && pTrip === String(trip.id).toUpperCase()) ||
        (trip?.code && pTrip === String(trip.code).toUpperCase())
      if (!payload || !matchesTrip) return
      if (payload.messageId) {
        setUnsentIds((prev) => new Set([...prev, payload.messageId]))
      }
    })

    return () => {
      unsubPrivate()
      unsubUnsend()
    }
  }, [trip?.code, myId])

  // Load REST private history if numeric trip + numeric partner
  useEffect(() => {
    if (!isAcceptedMember || !activePartner) return
    if (!/^\d+$/.test(String(trip?.id)) || !/^\d+$/.test(String(activePartner.userId || activePartner.id))) {
      return
    }
    const partnerId = activePartner.userId || activePartner.id
    chatSocketService.fetchTripHistory(trip.id, partnerId).then((rows) => {
      if (!Array.isArray(rows) || rows.length === 0) return
      setDmMap((prev) => ({
        ...prev,
        [activePartner._key]: rows.map((m) => ({
          id: m.id,
          sender: String(m.senderId) === myId ? 'You' : m.senderName || activePartner.name,
          senderId: m.senderId,
          recipientId: m.recipientId,
          text: m.isUnsent ? '' : m.message,
          isUnsent: Boolean(m.isUnsent),
          createdAt: m.createdAt,
          time: formatMessageTime(m.createdAt),
        })),
      }))
    })
  }, [activePartner, isAcceptedMember, trip?.id, myId])

  // Close options dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(e.target)) {
        setShowOptionsMenu(false)
      }
    }
    if (showOptionsMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showOptionsMenu])

  // Active thread messages (Group or 1-on-1 DM)
  const activeMessages = useMemo(() => {
    const raw =
      activeChannel === 'group' || !isAcceptedMember
        ? chatMessages
        : dmMap[activeChannel] || []
    return raw.map((m) => ({
      ...m,
      isUnsent: Boolean(
        m.isUnsent ||
          unsentIds.has(m.id) ||
          (typeof m.text === 'string' && m.text.startsWith('::ghummakad_unsent::'))
      ),
    }))
  }, [activeChannel, isAcceptedMember, chatMessages, dmMap, unsentIds])

  // Group messages with Date Dividers
  const groupedMessages = useMemo(() => {
    const groups = []
    let currentDateKey = ''
    activeMessages.forEach((msg) => {
      const dateSource = msg.createdAt || new Date().toISOString()
      const dateLabel = formatMessageDate(dateSource)
      if (dateLabel !== currentDateKey) {
        currentDateKey = dateLabel
        groups.push({ type: 'date', label: dateLabel })
      }
      groups.push({ type: 'message', data: msg })
    })
    return groups
  }, [activeMessages])

  // In-chat search matches
  const matchedMessageIds = useMemo(() => {
    if (!chatSearchQuery.trim()) return []
    const q = chatSearchQuery.toLowerCase().trim()
    return activeMessages
      .filter((m) => !m.isUnsent && (m.text || '').toLowerCase().includes(q))
      .map((m) => m.id)
  }, [activeMessages, chatSearchQuery])

  const scrollToMessage = (msgId) => {
    if (!msgId || typeof document === 'undefined') return
    const el = document.getElementById(`trip-chat-msg-${msgId}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  useEffect(() => {
    if (matchedMessageIds.length > 0) {
      setCurrentMatchIndex(0)
      scrollToMessage(matchedMessageIds[0])
    } else {
      setCurrentMatchIndex(0)
    }
  }, [matchedMessageIds])

  // Container-only scroll to bottom on new messages
  useEffect(() => {
    if (!showChatSearch && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight
    }
  }, [activeMessages.length, activeChannel, showChatSearch])

  const handleNextMatch = () => {
    if (matchedMessageIds.length === 0) return
    const nextIdx = (currentMatchIndex + 1) % matchedMessageIds.length
    setCurrentMatchIndex(nextIdx)
    scrollToMessage(matchedMessageIds[nextIdx])
  }

  const handlePrevMatch = () => {
    if (matchedMessageIds.length === 0) return
    const prevIdx = (currentMatchIndex - 1 + matchedMessageIds.length) % matchedMessageIds.length
    setCurrentMatchIndex(prevIdx)
    scrollToMessage(matchedMessageIds[prevIdx])
  }

  const highlightMatch = (text, query) => {
    if (!query?.trim() || !text) return text
    const q = query.trim()
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    return String(text)
      .split(regex)
      .map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="bg-[#F5B82E] text-[#1A1816] px-0.5 rounded font-bold">
            {part}
          </mark>
        ) : (
          part
        )
      )
  }

  const isPartnerBlocked = Boolean(activePartner && blockedIds.has(activePartner._key))
  const isPartnerMuted = Boolean(activePartner && mutedIds.has(activePartner._key))

  const handleToggleMute = () => {
    if (!activePartner) return
    setMutedIds((prev) => {
      const next = new Set(prev)
      if (next.has(activePartner._key)) next.delete(activePartner._key)
      else next.add(activePartner._key)
      try {
        localStorage.setItem(`ghummakad_muted_${myId}`, JSON.stringify(Array.from(next)))
      } catch {}
      return next
    })
    setShowOptionsMenu(false)
  }

  const handleBlockPartner = () => {
    if (!activePartner) return
    setBlockedIds((prev) => {
      const next = new Set(prev)
      next.add(activePartner._key)
      try {
        localStorage.setItem(`ghummakad_blocked_${myId}`, JSON.stringify(Array.from(next)))
      } catch {}
      return next
    })
    setShowBlockConfirm(false)
    setShowOptionsMenu(false)
  }

  const handleUnblockPartner = () => {
    if (!activePartner) return
    setBlockedIds((prev) => {
      const next = new Set(prev)
      next.delete(activePartner._key)
      try {
        localStorage.setItem(`ghummakad_blocked_${myId}`, JSON.stringify(Array.from(next)))
      } catch {}
      return next
    })
    setShowOptionsMenu(false)
  }

  const handleUnsend = async (msgId) => {
    if (!msgId) return
    if (!await confirm({ title: 'Unsend this message?', message: 'This message will be removed from the conversation for everyone.', confirmLabel: 'Unsend message' })) return
    setUnsentIds((prev) => new Set([...prev, msgId]))
    chatSocketService.unsendMessage(
      trip?.id || trip?.code,
      msgId,
      activePartner ? activePartner.userId || activePartner.id || activePartner._key : null
    )
  }

  const handleSendActiveMessage = (e) => {
    e?.preventDefault()
    if (activeChannel === 'group' || !isAcceptedMember) {
      handleSendMessage(e)
      return
    }
    if (isPartnerBlocked) return
    const text = dmInput.trim()
    if (!text || !activePartner) return

    const msgId = `pm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    const nowIso = new Date().toISOString()
    const newMsg = {
      id: msgId,
      sender: 'You',
      senderId: myId,
      recipientId: activePartner._key,
      text,
      createdAt: nowIso,
      time: formatMessageTime(nowIso),
      isUnsent: false,
    }

    setDmMap((prev) => ({
      ...prev,
      [activePartner._key]: [...(prev[activePartner._key] || []), newMsg],
    }))
    setDmInput('')

    chatSocketService.sendPrivateMessage(
      /^\d+$/.test(String(trip?.id)) ? String(trip.id) : trip?.code || trip?.id,
      activePartner.userId || activePartner.id || activePartner._key,
      text,
      currentUser,
      newMsg.id
    )
    chatInputRef.current?.focus({ preventScroll: true })
  }

  const activeInputVal = activeChannel === 'group' || !isAcceptedMember ? chatInput : dmInput
  const setActiveInputVal = activeChannel === 'group' || !isAcceptedMember ? setChatInput : setDmInput

  return (
    <div className="animate-in fade-in duration-300">
      <div
        className="rounded-3xl border shadow-sm overflow-hidden flex h-[560px]"
        style={{
          background:
            'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
          borderColor: 'rgba(193, 18, 31, 0.22)',
        }}
      >
        {/* ═══════════════════════════════════════════════════════════════
            LEFT SIDEBAR: GROUP CHAT HEADING + CLICKABLE CREW PROFILES
           ═══════════════════════════════════════════════════════════════ */}
        <aside
          className={`${
            mobilePanel === 'list' ? 'flex' : 'hidden md:flex'
          } w-full md:w-72 shrink-0 flex-col border-r border-[#C1121F]/15 bg-[#FFFDF9]/80`}
        >
          {/* Sidebar Header + Search */}
          <div className="p-3.5 border-b border-[#C1121F]/12 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-brand font-black text-xs uppercase tracking-wider text-[#1A1816] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Expedition Channels</span>
              </span>
              <span className="text-[10px] font-mono font-bold text-[#C1121F] bg-[#C1121F]/10 px-2 py-0.5 rounded-full">
                #{trip.code}
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#1A1816]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search crew members..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white border border-[#C1121F]/20 text-xs text-[#1A1816] placeholder-[#1A1816]/40 focus:outline-none focus:border-[#C1121F]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
            {/* Group Chat Heading / Channel */}
            <div>
              <p className="px-2 pb-1 text-[9.5px] font-mono font-bold uppercase tracking-wider text-[#1A1816]/50">
                Group Chat
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveChannel('group')
                  setMobilePanel('chat')
                  setShowChatSearch(false)
                }}
                className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                  activeChannel === 'group'
                    ? 'bg-[#C1121F] text-[#FDF0D5] border-[#C1121F] shadow-sm'
                    : 'bg-white/80 hover:bg-white text-[#1A1816] border-[#C1121F]/15'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    activeChannel === 'group' ? 'bg-white/20 text-white' : 'bg-[#C1121F]/10 text-[#C1121F]'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-xs truncate">
                    {isAcceptedMember ? 'Crew Group Chat' : `Host Inquiry: ${trip.organizer}`}
                  </p>
                  <p
                    className={`text-[10px] truncate ${
                      activeChannel === 'group' ? 'text-[#FDF0D5]/80' : 'text-[#1A1816]/60'
                    }`}
                  >
                    {isAcceptedMember
                      ? `${activeCrew.length} Confirmed Crew`
                      : 'Direct visitor channel'}
                  </p>
                </div>
              </button>
            </div>

            {/* 1-on-1 Crew Members List */}
            <div>
              <div className="px-2 pb-1 flex items-center justify-between">
                <p className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-[#1A1816]/50">
                  Crew Members (1-on-1)
                </p>
                {!isAcceptedMember && (
                  <Lock className="w-3 h-3 text-[#C1121F]" title="Join trip to unlock 1-on-1 chat" />
                )}
              </div>

              {!isAcceptedMember ? (
                <div className="p-3 rounded-2xl bg-[#FAF3E5] border border-[#C1121F]/20 text-[11px] text-[#1A1816]/75 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-[#C1121F]">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Crew DMs Locked</span>
                  </div>
                  <p className="leading-relaxed text-[10.5px]">
                    Join this expedition first to message individual crew members 1-on-1.
                  </p>
                </div>
              ) : filteredPeers.length === 0 ? (
                <p className="px-2 py-3 text-[11px] text-[#1A1816]/50">No matching crew members.</p>
              ) : (
                <div className="space-y-1.5">
                  {filteredPeers.map((member) => {
                    const isSelected = activeChannel === member._key
                    const peerMsgs = dmMap[member._key] || []
                    const lastMsg = peerMsgs[peerMsgs.length - 1]
                    const isOnlineNow = chatSocketService.isMemberOnline(member, currentUser)
                    const lastActiveAt = chatSocketService.getMemberLastActive(member)
                    const statusInfo = formatExactLastSeen(lastActiveAt, isOnlineNow)
                    const isBlocked = blockedIds.has(member._key)
                    const isMuted = mutedIds.has(member._key)

                    return (
                      <button
                        key={member._key}
                        type="button"
                        onClick={() => {
                          setActiveChannel(member._key)
                          setMobilePanel('chat')
                          setShowChatSearch(false)
                          setChatSearchQuery('')
                        }}
                        className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#1A1816] text-[#FDF0D5] border-[#1A1816] shadow-sm'
                            : 'bg-white/80 hover:bg-white text-[#1A1816] border-[#C1121F]/12'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <div
                            className={`w-9 h-9 rounded-full font-black text-xs flex items-center justify-center ${
                              isSelected
                                ? 'bg-[#C1121F] text-[#FDF0D5]'
                                : 'bg-[#FAF0DC] text-[#C1121F] border border-[#C1121F]/20'
                            }`}
                          >
                            {member.avatar || (member.name || 'E').charAt(0).toUpperCase()}
                          </div>
                          <span
                            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                              statusInfo.isOnline ? 'bg-emerald-500' : 'bg-stone-400'
                            }`}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="font-bold text-xs truncate">{member.name}</span>
                            {member._isLeader && (
                              <Crown className="w-3 h-3 text-[#F5B82E] shrink-0" title="Leader" />
                            )}
                            {isMuted && (
                              <BellOff
                                className={`w-3 h-3 shrink-0 ${
                                  isSelected ? 'text-[#FDF0D5]/70' : 'text-[#1A1816]/45'
                                }`}
                              />
                            )}
                          </div>
                          <p
                            className={`text-[10px] truncate mt-0.5 ${
                              isSelected ? 'text-[#FDF0D5]/70' : 'text-[#1A1816]/60'
                            }`}
                          >
                            {isBlocked
                              ? 'Blocked'
                              : lastMsg
                              ? lastMsg.isUnsent
                                ? 'Message unsent'
                                : lastMsg.text
                              : member._isLeader
                              ? 'Leader · Click to chat'
                              : 'Click to message 1-on-1'}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ═══════════════════════════════════════════════════════════════
            CENTER PANEL: ACTIVE CHAT STREAM (GROUP OR 1-ON-1)
           ═══════════════════════════════════════════════════════════════ */}
        <section
          className={`${
            mobilePanel === 'chat' ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 flex-col justify-between`}
        >
          {/* Chat Header */}
          <div className="px-4 sm:px-5 py-3 border-b border-[#1A1816]/10 flex items-center justify-between gap-2 bg-white/60 backdrop-blur-xs shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobilePanel('list')}
                className="md:hidden p-1.5 rounded-full bg-white border border-[#C1121F]/20 text-[#1A1816] cursor-pointer"
                title="Back to Channels"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <div className="w-9 h-9 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-xs flex items-center justify-center shrink-0">
                {activePartner ? (
                  activePartner.avatar || (activePartner.name || 'E').charAt(0).toUpperCase()
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-brand font-black text-sm text-[#1A1816] truncate">
                    {activePartner
                      ? activePartner.name
                      : isAcceptedMember
                      ? 'Crew Expedition Chat'
                      : `Direct Inquiry with Host: ${trip.organizer}`}
                  </h2>
                  {activePartner?._isLeader && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F5B82E]/20 border border-[#F5B82E]/50 text-[#8A5A00] text-[9px] font-black uppercase tracking-wider shrink-0">
                      Leader
                    </span>
                  )}
                  {isPartnerMuted && <BellOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                  {isPartnerBlocked && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-black uppercase shrink-0">
                      Blocked
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#1A1816]/60 truncate">
                  {activePartner
                    ? `${
                        formatExactLastSeen(
                          chatSocketService.getMemberLastActive(activePartner),
                          chatSocketService.isMemberOnline(activePartner, currentUser)
                        ).text
                      } · ${
                        dmMap[activePartner._key]?.length
                          ? formatLastChatted(
                              dmMap[activePartner._key][dmMap[activePartner._key].length - 1]?.createdAt
                            )
                          : '1-on-1 Crew Chat'
                      }`
                    : isAcceptedMember
                    ? `${activeCrew.length} Crew Members · Group Channel`
                    : 'Visitor Channel (Direct 1-on-1 with Leader)'}
                </p>
              </div>
            </div>

            {/* Header Actions: In-Chat Search + Member Options */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowChatSearch((prev) => !prev)
                  setTimeout(() => chatSearchInputRef.current?.focus(), 50)
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
                  showChatSearch
                    ? 'bg-[#C1121F] text-[#FDF0D5] border-[#C1121F]'
                    : 'bg-white/80 hover:bg-white text-[#1A1816]/70 border-[#C1121F]/15'
                }`}
                title="Search in conversation"
              >
                <Search className="w-3.5 h-3.5" />
              </button>

              {activePartner && (
                <div className="relative" ref={optionsMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowOptionsMenu((prev) => !prev)}
                    className="w-8 h-8 rounded-full bg-white/80 hover:bg-white text-[#1A1816]/70 border border-[#C1121F]/15 flex items-center justify-center transition-colors cursor-pointer"
                    title="Chat options"
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>

                  {showOptionsMenu && (
                    <div className="absolute right-0 top-9 w-48 bg-[#FFFDF9] border border-[#C1121F]/25 rounded-2xl shadow-xl p-1.5 z-50 space-y-1 text-xs">
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[#1A1816] hover:bg-[#FAF0DC] font-semibold cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          {isPartnerMuted ? (
                            <BellOff className="w-3.5 h-3.5 text-amber-700" />
                          ) : (
                            <Bell className="w-3.5 h-3.5 text-[#1A1816]/60" />
                          )}
                          <span>Mute chat</span>
                        </span>
                        <span className="text-[10px] font-bold text-[#C1121F]">
                          {isPartnerMuted ? 'On' : 'Off'}
                        </span>
                      </button>

                      {isPartnerBlocked ? (
                        <button
                          type="button"
                          onClick={handleUnblockPartner}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Unblock member</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setShowOptionsMenu(false)
                            setShowBlockConfirm(true)
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block member</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* In-Chat Search Drawer */}
          {showChatSearch && (
            <div className="px-4 py-2 bg-[#FAF3E5] border-b border-[#C1121F]/15 flex items-center gap-2 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#C1121F] shrink-0" />
              <input
                ref={chatSearchInputRef}
                type="text"
                value={chatSearchQuery}
                onChange={(e) => setChatSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (e.shiftKey) handlePrevMatch()
                    else handleNextMatch()
                  } else if (e.key === 'Escape') {
                    setShowChatSearch(false)
                    setChatSearchQuery('')
                  }
                }}
                placeholder="Search messages... (Enter for next)"
                className="flex-1 bg-transparent text-xs font-medium text-[#1A1816] placeholder-[#1A1816]/45 focus:outline-none"
              />
              {chatSearchQuery && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C1121F] text-[#FDF0D5]">
                    {matchedMessageIds.length > 0
                      ? `${currentMatchIndex + 1} of ${matchedMessageIds.length}`
                      : '0 matches'}
                  </span>
                  <button
                    type="button"
                    onClick={handlePrevMatch}
                    disabled={matchedMessageIds.length === 0}
                    className="p-1 rounded-full hover:bg-black/5 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMatch}
                    disabled={matchedMessageIds.length === 0}
                    className="p-1 rounded-full hover:bg-black/5 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowChatSearch(false)
                  setChatSearchQuery('')
                }}
                className="p-1 rounded-full hover:bg-black/5 text-[#1A1816]/60 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Notice for Visitors */}
          {!isAcceptedMember && !isCompleted && (
            <div className="mx-4 mt-3 p-2.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2 shrink-0">
              <Info className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                You are communicating directly with Trip Leader <strong>{trip.organizer}</strong>. Once your join request is accepted, you will unlock Crew Group Chat and 1-on-1 Crew Messaging.
              </span>
            </div>
          )}

          {/* Messages Stream */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {groupedMessages.length === 0 ? (
              <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center p-6 text-[#1A1816]/55">
                <MessageSquare className="w-8 h-8 text-[#C1121F]/30 mb-2" />
                <p className="text-xs font-bold">No messages yet</p>
                <p className="text-[11px] text-[#1A1816]/45 mt-0.5">
                  {activePartner
                    ? `Start a 1-on-1 conversation with ${activePartner.name}.`
                    : 'Send a message to start the conversation.'}
                </p>
              </div>
            ) : (
              groupedMessages.map((item, idx) => {
                if (item.type === 'date') {
                  return (
                    <div key={`date-${idx}`} className="flex justify-center my-3">
                      <span className="px-3 py-0.5 rounded-full bg-white/85 border border-[#C1121F]/15 text-[10px] font-bold uppercase tracking-wider text-[#1A1816]/60">
                        {item.label}
                      </span>
                    </div>
                  )
                }

                const msg = item.data
                const isMe =
                  msg.sender === 'You' ||
                  String(msg.senderId) === myId ||
                  (roleMode === 'creator' && msg.isHost)
                const isMatchActive = Boolean(
                  !msg.isUnsent && chatSearchQuery && matchedMessageIds[currentMatchIndex] === msg.id
                )

                return (
                  <div
                    key={msg.id || idx}
                    id={`trip-chat-msg-${msg.id}`}
                    onMouseEnter={() => setHoveredMsgId(msg.id)}
                    onMouseLeave={() => setHoveredMsgId(null)}
                    className={`flex flex-col ${isMe ? 'items-end ml-auto' : 'items-start mr-auto'} max-w-[80%] transition-all ${
                      isMatchActive ? 'ring-2 ring-[#F5B82E] rounded-2xl p-0.5' : ''
                    }`}
                  >
                    <div className="flex items-end gap-1.5">
                      {isMe && !msg.isUnsent && hoveredMsgId === msg.id && (
                        <button
                          type="button"
                          onClick={() => handleUnsend(msg.id)}
                          title="Unsend message"
                          className="mb-1 p-1 rounded-full bg-white border border-[#C1121F]/20 text-[#1A1816]/50 hover:text-rose-600 hover:border-rose-300 shadow-2xs cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}

                      {msg.isUnsent ? (
                        <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/70 border border-[#1A1816]/15 text-[#1A1816]/50 text-[11px] italic">
                          <Ban className="w-3 h-3 shrink-0" />
                          <span>{isMe ? 'You unsent a message' : 'This message was unsent'}</span>
                        </div>
                      ) : (
                        <div
                          className={`p-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                            isMe
                              ? 'bg-[#C1121F] text-[#FDF0D5] rounded-tr-xs'
                              : 'bg-white text-[#1A1816] border border-[#C1121F]/15 rounded-tl-xs'
                          }`}
                        >
                          {!isMe && !activePartner && (
                            <p className="font-bold text-[10px] mb-0.5 text-[#C1121F]">
                              {msg.sender}
                            </p>
                          )}
                          <p className="leading-relaxed whitespace-pre-wrap">
                            {highlightMatch(msg.text, chatSearchQuery)}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[9.5px] text-[#1A1816]/50 mt-0.5 px-1 font-mono">
                      <span>{msg.time || formatMessageTime(msg.createdAt)}</span>
                      {isMe && !msg.isUnsent && <CheckCheck className="w-3 h-3 text-[#C1121F]/70" />}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Composer Bar (Pure Text-Based, No Emojis) */}
          {isPartnerBlocked ? (
            <div className="px-4 py-3 bg-rose-50/90 border-t border-rose-200 flex items-center justify-between gap-3 text-xs shrink-0">
              <div className="flex items-center gap-2 text-rose-900 font-semibold">
                <Ban className="w-4 h-4 text-rose-600 shrink-0" />
                <span>You blocked {activePartner?.name}. Messages cannot be sent.</span>
              </div>
              <button
                type="button"
                onClick={handleUnblockPartner}
                className="px-3.5 py-1.5 rounded-full bg-white border border-rose-300 text-rose-700 font-bold text-[11px] cursor-pointer hover:bg-rose-100"
              >
                Unblock
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSendActiveMessage}
              className="flex items-center gap-2 px-4 py-3 border-t border-[#1A1816]/10 bg-white/50 shrink-0"
            >
              <input
                ref={chatInputRef}
                type="text"
                placeholder={
                  activePartner
                    ? `Message ${activePartner.name} (1-on-1)...`
                    : isAcceptedMember
                    ? 'Message the expedition crew...'
                    : `Send inquiry to ${trip.organizer}...`
                }
                value={activeInputVal}
                onChange={(e) => setActiveInputVal(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-full bg-white border border-[#C1121F]/20 text-xs text-[#1A1816] focus:outline-none focus:border-[#C1121F] shadow-2xs"
              />
              <button
                type="submit"
                disabled={!activeInputVal.trim()}
                className="p-2.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] disabled:opacity-45 text-[#FDF0D5] transition-all cursor-pointer shadow-xs hover:scale-105 active:scale-95"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </section>
      </div>
      {confirmationDialog}

      {/* Block Confirmation Modal */}
      {showBlockConfirm && activePartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[#FFFDF9] border border-[#C1121F]/25 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-[#1A1816]">
            <h3 className="font-brand font-black text-base">
              Block {activePartner.name}?
            </h3>
            <p className="text-xs text-[#1A1816]/70 leading-relaxed">
              You will no longer send or receive 1-on-1 messages with {activePartner.name}. You can unblock them anytime from chat options.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBlockConfirm(false)}
                className="px-4 py-2 rounded-full bg-[#FAF0DC] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBlockPartner}
                className="px-4 py-2 rounded-full bg-[#C1121F] text-[#FDF0D5] text-xs font-bold cursor-pointer"
              >
                Block Member
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
