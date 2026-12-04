import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  User,
  Settings,
  LogOut,
  Shield,
  Compass,
  Sparkles,
  MapPin,
  Calendar,
  Bell,
  Users,
  Check,
  X,
  ArrowRight,
  Clock,
  ExternalLink,
  Trash2,
} from 'lucide-react'
import Logo from './Logo'
import { requestService as requestStore } from '../services/requestService'
import { verifyOrRefreshSession } from '../utils/authSession'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'

// Silhouette Profile Avatar Icon (renders user's Cloudinary avatar when set)
export function UserSilhouetteIcon({ className = 'w-7 h-7', src = null, alt = 'Profile' }) {
  return (
    <div className={`${className} rounded-full bg-[#B8BFC6] flex items-center justify-center overflow-hidden shadow-xs border border-white/60 select-none shrink-0`}>
      {src ? (
        <img src={src} alt={alt} className="w-full h-full object-cover" />
      ) : (
        <svg viewBox="0 0 100 100" fill="white" className="w-full h-full translate-y-1">
          <circle cx="50" cy="38" r="19" />
          <path d="M22 84c0-16 12.5-27 28-27s28 11 28 27z" />
        </svg>
      )}
    </div>
  )
}

// Geometric constants for streamlined 408px dock (3 core navigation tabs)
const DOCK_WIDTH = 408
const DOCK_HEIGHT = 64
const DOCK_RADIUS = 32
const NOTCH_WIDTH = 34 // half-width of the curve
const NOTCH_DEPTH = 36 // downward dip depth

// Horizontal center coordinates for the 3 tabs across 408px width
const ITEM_X_COORDS = [72, 204, 336]
// 2 vertical dividers halfway between the 3 tabs
const DIVIDER_COORDS = [138, 270]

// Mathematical C1 continuous curve generator for the scooped notch
function generateNotchPath(W, H, R, cx, nw, nd) {
  const clampedX = Math.max(R + nw, Math.min(cx, W - R - nw))
  const startX = clampedX - nw
  const endX = clampedX + nw

  const cp1x = clampedX - nw + nw * 0.45
  const cp2x = clampedX - nw * 0.45
  const cp3x = clampedX + nw * 0.45
  const cp4x = clampedX + nw - nw * 0.45

  return [
    `M ${R} 0`,
    `L ${startX} 0`,
    `C ${cp1x} 0, ${cp2x} ${nd}, ${clampedX} ${nd}`,
    `C ${cp3x} ${nd}, ${cp4x} 0, ${endX} 0`,
    `L ${W - R} 0`,
    `A ${R} ${R} 0 0 1 ${W} ${R}`,
    `L ${W} ${H - R}`,
    `A ${R} ${R} 0 0 1 ${W - R} ${H}`,
    `L ${R} ${H}`,
    `A ${R} ${R} 0 0 1 0 ${H - R}`,
    `L 0 ${R}`,
    `A ${R} ${R} 0 0 1 ${R} 0`,
    'Z',
  ].join(' ')
}

export default function NavbarDock() {
  const navigate = useNavigate()
  const location = useLocation()
  const [activeIndex, setActiveIndex] = useState(0)
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [user, setUser] = useState(null)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const profileMenuRef = useRef(null)

  // Notification Drawer State & Store Sync
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifTab, setNotifTab] = useState('received') // 'received' | 'sent'
  const [receivedRequests, setReceivedRequests] = useState(() => requestStore.getVisibleReceivedRequestNotifications())
  const [sentRequests, setSentRequests] = useState(() => requestStore.getVisibleSentRequestNotifications())
  const [unreadCount, setUnreadCount] = useState(() => requestStore.getUnreadCount())
  const notifRef = useRef(null)

  // Sync with Request Store Events (Cross-Component & Multi-Tab Realtime)
  useEffect(() => {
    const syncRequests = () => {
      setReceivedRequests([...requestStore.getVisibleReceivedRequestNotifications()])
      setSentRequests([...requestStore.getVisibleSentRequestNotifications()])
      setUnreadCount(requestStore.getUnreadCount())
    }
    window.addEventListener('ghummakad-request-update', syncRequests)
    window.addEventListener('storage', syncRequests)
    return () => {
      window.removeEventListener('ghummakad-request-update', syncRequests)
      window.removeEventListener('storage', syncRequests)
    }
  }, [])

  // Fetch / sync real user session from localStorage & backend /me
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      if (saved) setUser(JSON.parse(saved))
    } catch {}

    const saved = localStorage.getItem('ghummakad_user')
    const token = localStorage.getItem('ghummakad_token')
    if (!saved && !token) return

    const checkBackendSession = async () => {
      const result = await verifyOrRefreshSession()
      if (result.authenticated && result.user) {
        setUser(result.user)
        requestStore.syncFromCloud()
      } else {
        setUser(null)
        window.dispatchEvent(new CustomEvent('ghummakad-auth-logout'))
        navigate('/signin', { replace: true })
      }
    }
    checkBackendSession()

    const handleUserUpdated = () => {
      try {
        const latest = localStorage.getItem('ghummakad_user')
        if (latest) setUser(JSON.parse(latest))
      } catch {}
    }
    window.addEventListener('ghummakad-user-updated', handleUserUpdated)
    window.addEventListener('storage', handleUserUpdated)
    return () => {
      window.removeEventListener('ghummakad-user-updated', handleUserUpdated)
      window.removeEventListener('storage', handleUserUpdated)
    }
  }, [])

  // Close profile dropdown & notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleAcceptRequest = (id) => {
    requestStore.acceptReceivedRequest(id)
  }

  const handleDeclineRequest = (id) => {
    requestStore.declineReceivedRequest(id)
  }

  const handleClearCurrentTab = () => {
    if (notifTab === 'sent') {
      requestStore.clearSentRequestNotifications()
    } else {
      requestStore.clearReceivedRequestNotifications()
    }
  }

  const handleDismissSent = (id) => {
    requestStore.dismissSentRequestNotification(id)
  }

  const handleDismissReceived = (id) => {
    requestStore.dismissReceivedRequestNotification(id)
  }

  const handleLogout = async () => {
    try {
      const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
      if (csrfRes.ok) {
        const { csrfToken } = await csrfRes.json()
        await fetch(`${API_BASE_URL}/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'include',
        })
      }
    } catch {}
    localStorage.removeItem('ghummakad_user')
    localStorage.removeItem('ghummakad_token')
    setUser(null)
    setShowProfileMenu(false)
    window.dispatchEvent(new CustomEvent('ghummakad-auth-logout'))
    navigate('/signin', { replace: true })
  }

  // Sync active dock tab with current route & notification drawer state
  useEffect(() => {
    if (showNotifications) {
      setActiveIndex(2)
    } else if (location.pathname.startsWith('/community')) {
      setActiveIndex(1)
    } else {
      setActiveIndex(0)
    }
  }, [location.pathname, showNotifications])

  const currentX = ITEM_X_COORDS[activeIndex] ?? ITEM_X_COORDS[0]

  // 3 core navigation items: Home, Community Trips, Notifications
  const navItems = [
    {
      id: 'home',
      name: 'Home',
      icon: (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      id: 'community',
      name: 'Community Trips',
      icon: <Compass className="w-5 h-5" />,
    },
    {
      id: 'notifications',
      name: 'Notifications',
      icon: (
        <div className="relative flex items-center justify-center">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-[9px] leading-none flex items-center justify-center shadow-sm ring-1 ring-white">
              {unreadCount}
            </span>
          )}
        </div>
      ),
    },
  ]

  const notchPath = generateNotchPath(DOCK_WIDTH, DOCK_HEIGHT, DOCK_RADIUS, currentX, NOTCH_WIDTH, NOTCH_DEPTH)

  const handleNavClick = (idx, item) => {
    setShowProfileMenu(false)

    if (item?.id === 'notifications') {
      setShowNotifications((prev) => !prev)
      return
    }

    setShowNotifications(false)
    setActiveIndex(idx)

    if (item?.id === 'home') {
      navigate('/dashboard')
      return
    }
    if (item?.id === 'community') {
      navigate('/community')
    }
  }

  return (
    /* ───────────────── STICKY FLOATING (MOVES WITH SCROLL) GLASSMORPHIC NAVBAR ───────────────── */
    <header className="sticky top-2 sm:top-3.5 z-50 w-full pt-2 sm:pt-3.5 pb-2 px-3 sm:px-6 lg:px-8 max-w-[1440px] mx-auto select-none transition-all duration-300">
      <div
        className="w-full rounded-[28px] sm:rounded-full px-4 sm:px-7 py-2.5 sm:py-3 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4 transition-all duration-300"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.58) 0%, rgba(253, 240, 213, 0.42) 50%, rgba(255, 255, 255, 0.38) 100%)',
          backdropFilter: 'blur(40px) saturate(210%)',
          WebkitBackdropFilter: 'blur(40px) saturate(210%)',
          border: '1.5px solid rgba(255, 255, 255, 0.85)',
          boxShadow: '0 16px 44px -10px rgba(120, 0, 0, 0.12), inset 0 1.5px 2px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(0, 0, 0, 0.04)',
        }}
      >
        {/* ─── BRAND LOGO (INTEGRATED INSIDE FULL GLASSMORPHIC SHELL) ─── */}
        <div className="shrink-0 flex items-center">
          <Logo transparent={true} />
        </div>

        {/* ─── CENTERED GLASSMORPHIC CUTOUT NOTCH NAVBAR (3 TABS + NOTIFICATIONS POPOVER) ─── */}
        <div ref={notifRef} className="relative flex justify-center">
        <div
          role="navigation"
          aria-label="Liquid Curved Tab Bar"
          className="relative origin-top transition-transform duration-200 max-w-full"
          style={{
            width: `${DOCK_WIDTH}px`,
            height: `${DOCK_HEIGHT}px`,
            transform: 'scale(clamp(0.72, calc(100vw / 560), 1))',
            transformOrigin: 'top center',
          }}
        >
          {/* Dynamic SVG ClipPath & Gradient Definitions */}
          <svg width="0" height="0" className="absolute">
            <defs>
              <clipPath id="dockFluidClip">
                <path d={notchPath} />
              </clipPath>
              {/* Luminous Specular Rim Gradient */}
              <linearGradient id="dockRimGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0.95)" />
                <stop offset="50%" stopColor="rgba(255, 255, 255, 0.55)" />
                <stop offset="100%" stopColor="rgba(193, 18, 31, 0.14)" />
              </linearGradient>
            </defs>
          </svg>

          {/* ──────── 1. Frosted Glassmorphism Body Clipped to the Scooped Notch Shape ──────── */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              clipPath: 'url(#dockFluidClip)',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.68) 0%, rgba(253, 240, 213, 0.54) 55%, rgba(248, 231, 190, 0.48) 100%)',
              backdropFilter: 'blur(32px) saturate(210%)',
              WebkitBackdropFilter: 'blur(32px) saturate(210%)',
              boxShadow: '0 10px 30px -8px rgba(120, 0, 0, 0.12), inset 0 1.5px 2px rgba(255, 255, 255, 0.9), inset 0 -1px 2px rgba(193, 18, 31, 0.06)',
            }}
          />

          {/* ──────── 2. Ambient Warm Creme / Ruby Glow Radiating into the Scooped Notch ──────── */}
          <div
            className="absolute pointer-events-none rounded-full blur-xl transition-all duration-200 ease-out"
            style={{
              left: `${currentX - 44}px`,
              top: '-8px',
              width: '88px',
              height: '54px',
              background: 'radial-gradient(circle, rgba(248, 231, 190, 0.75) 0%, rgba(193, 18, 31, 0.2) 65%, transparent 100%)',
              opacity: 0.95,
            }}
          />

          {/* ──────── 3. Glowing Specular Border Path Following the Exact Scoop ──────── */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox={`0 0 ${DOCK_WIDTH} ${DOCK_HEIGHT}`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={notchPath}
              stroke="url(#dockRimGradient)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* ──────── 4. Vertical Translucent Dividers Between Items ──────── */}
          {DIVIDER_COORDS.map((divX, i) => (
            <div
              key={i}
              className="absolute w-[1px] h-[20px] bg-[#1A1816]/12 rounded-full pointer-events-none shadow-[1px_0_0_rgba(255,255,255,0.7)]"
              style={{
                left: `${divX}px`,
                top: '22px',
              }}
            />
          ))}

          {/* ──────── 5. Floating Active Circular Glowing Button in Notch (Frosted Glass Jewel) ──────── */}
          <div
            className="absolute z-20 flex items-center justify-center cursor-pointer select-none transition-all duration-200 ease-out group"
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              left: `${currentX - 24}px`,
              top: '1px',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 231, 190, 0.92) 50%, rgba(235, 215, 160, 0.88) 100%)',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 0 28px rgba(248, 231, 190, 0.75), 0 6px 18px rgba(0, 0, 0, 0.22), inset 0 1.5px 2px rgba(255, 255, 255, 1)',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
            }}
            onMouseEnter={() => setHoveredIndex(activeIndex)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => handleNavClick(activeIndex, navItems[activeIndex])}
          >
            <div
              key={activeIndex}
              className="text-[#1A1816] flex items-center justify-center transition-all duration-150 transform scale-100 group-hover:scale-105"
            >
              {navItems[activeIndex]?.icon}
            </div>
          </div>

          {/* ──────── 6. Navigation Buttons Positioned Horizontally with Glassmorphic Hover ──────── */}
          {navItems.map((item, idx) => {
            const isActive = idx === activeIndex
            const isHovered = hoveredIndex === idx
            const isTextVisible = (isHovered || isActive) && !item.hideLabel
            const xPos = ITEM_X_COORDS[idx]

            return (
              <div
                key={item.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${xPos}px`,
                  top: '32px',
                  width: '48px',
                  height: '48px',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleNavClick(idx, item)}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="w-full h-full flex items-center justify-center rounded-full outline-none transition-all duration-200 hover:bg-white/20 active:scale-95 cursor-pointer"
                  style={{
                    opacity: isActive ? 0 : 0.88,
                    pointerEvents: isActive ? 'none' : 'auto',
                    color: '#2A2622',
                  }}
                  aria-label={item.name}
                >
                  <span className="transition-transform duration-150 hover:scale-110 drop-shadow-[0_1px_2px_rgba(255,255,255,0.6)]">
                    {item.icon}
                  </span>
                </button>

                {/* Text Label: Only shown for standard tabs, NOT on user profile button */}
                {!item.hideLabel && (
                  <div
                    className={`absolute top-full mt-3 left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-200 ease-out ${
                      isTextVisible
                        ? 'opacity-100 translate-y-0 scale-100'
                        : 'opacity-0 -translate-y-1 scale-95'
                    }`}
                  >
                    <span
                      className={`text-xs tracking-wider whitespace-nowrap px-2 py-0.5 rounded-md backdrop-blur-md transition-colors duration-150 ${
                        isActive
                          ? 'font-bold text-[#C1121F] bg-white/70 shadow-xs border border-white/50'
                          : 'font-semibold text-[#1A1816]/80 bg-white/50'
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* NOTIFICATION POPOVER (ANCHORED TO DOCK) */}
        {showNotifications && (
          <div
            className="absolute top-[74px] right-0 z-50 rounded-2xl p-3.5 text-left w-80 sm:w-96 animate-in fade-in slide-in-from-top-2 duration-200 select-none shadow-[0_24px_50px_rgba(0,0,0,0.25)] border border-white/60"
              style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.94) 100%)',
                backdropFilter: 'blur(36px) saturate(200%)',
                WebkitBackdropFilter: 'blur(36px) saturate(200%)',
              }}
            >
              {/* Popover Header */}
              <div className="flex items-center justify-between pb-2 border-b border-[#1A1816]/10 mb-2.5">
                <div className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#C1121F]" />
                  <span className="font-brand font-black text-xs text-[#1A1816] tracking-tight">
                    Expedition Requests
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(notifTab === 'sent' ? sentRequests.length > 0 : receivedRequests.length > 0) && (
                    <button
                      type="button"
                      onClick={handleClearCurrentTab}
                      className="text-[10px] font-bold text-[#C1121F] hover:text-[#780000] px-2 py-0.5 rounded-full bg-[#C1121F]/10 hover:bg-[#C1121F]/20 transition-all flex items-center gap-1 cursor-pointer"
                      title={notifTab === 'sent' ? 'Clear all sent requests' : 'Clear all incoming requests'}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Clear</span>
                    </button>
                  )}
                  <span className="text-[10px] text-[#1A1816]/60 font-mono font-bold">
                    {unreadCount > 0 ? `${unreadCount} Action Required` : 'Up to date'}
                  </span>
                </div>
              </div>

              {/* Tabs Switcher: Received vs Sent */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-black/5 mb-3 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setNotifTab('received')}
                  className={`py-1 rounded-lg transition-all cursor-pointer ${
                    notifTab === 'received'
                      ? 'bg-white text-[#C1121F] shadow-xs'
                      : 'text-[#1A1816]/70 hover:text-[#1A1816]'
                  }`}
                >
                  Incoming Requests ({receivedRequests.filter((r) => r.status === 'pending').length})
                </button>
                <button
                  type="button"
                  onClick={() => setNotifTab('sent')}
                  className={`py-1 rounded-lg transition-all cursor-pointer ${
                    notifTab === 'sent'
                      ? 'bg-white text-[#C1121F] shadow-xs'
                      : 'text-[#1A1816]/70 hover:text-[#1A1816]'
                  }`}
                >
                  Sent Requests ({sentRequests.length})
                </button>
              </div>

              {/* TAB 1: INCOMING REQUESTS (Host/Admin View) */}
              {notifTab === 'received' && (
                <div className="space-y-2 max-h-[310px] overflow-y-auto pr-0.5">
                  {receivedRequests.length === 0 ? (
                    <div className="text-center py-6 text-xs text-[#1A1816]/60">
                      No incoming requests at the moment.
                    </div>
                  ) : (
                    receivedRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-2.5 rounded-xl bg-white/90 border border-[#C1121F]/15 shadow-2xs space-y-1.5 relative group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-xs flex items-center justify-center shrink-0">
                              {req.applicantAvatar}
                            </div>
                            <div>
                              <p className="font-bold text-xs text-[#1A1816] leading-none">
                                {req.applicantName}
                              </p>
                              <p className="text-[10px] text-[#C1121F] font-semibold mt-0.5 truncate max-w-[150px]">
                                For: {req.tripTitle}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[9px] text-[#1A1816]/50 font-mono">{req.time}</span>
                            <button
                              type="button"
                              onClick={() => handleDismissReceived(req.id)}
                              className="p-0.5 text-[#1A1816]/30 hover:text-[#C1121F] rounded hover:bg-black/5 transition-colors cursor-pointer"
                              title="Dismiss notification"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <p className="text-[10.5px] text-[#1A1816]/75 italic bg-[#FAF2DE]/60 p-1.5 rounded-lg leading-snug">
                          "{req.message}"
                        </p>

                        <div className="flex items-center justify-between pt-1 border-t border-[#1A1816]/8">
                          <span className="text-[9.5px] font-mono text-[#1A1816]/50">
                            Code: <strong className="text-[#C1121F] font-bold">#{req.tripCode}</strong>
                          </span>
                          {req.status === 'pending' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeclineRequest(req.id)}
                                className="px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold cursor-pointer"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAcceptRequest(req.id)}
                                className="px-2.5 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Accept</span>
                              </button>
                            </div>
                          ) : (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              req.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {req.status === 'accepted' ? 'Accepted ✓' : 'Declined ✕'}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: SENT REQUESTS (User sent to others) */}
              {notifTab === 'sent' && (
                <div className="space-y-2 max-h-[310px] overflow-y-auto pr-0.5">
                  {sentRequests.length === 0 ? (
                    <div className="text-center py-6 text-xs text-[#1A1816]/60">
                      You haven't requested to join any trips yet.
                    </div>
                  ) : (
                    sentRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-2.5 rounded-xl bg-white/90 border border-[#C1121F]/15 shadow-2xs space-y-1.5 relative group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-xs text-[#1A1816] leading-tight">
                              {req.tripTitle}
                            </p>
                            <p className="text-[10px] text-[#1A1816]/60 mt-0.5">
                              Host: <span className="font-semibold text-[#1A1816]">{req.hostName}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                                req.status === 'accepted'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-amber-100 text-amber-800 border border-amber-300'
                              }`}
                            >
                              {req.status === 'accepted' ? 'Accepted ✓' : 'Pending Host'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDismissSent(req.id)}
                              className="p-0.5 text-[#1A1816]/30 hover:text-[#C1121F] rounded hover:bg-black/5 transition-colors cursor-pointer"
                              title="Dismiss notification"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <p className="text-[10.5px] text-[#1A1816]/70 leading-snug line-clamp-1">
                          "{req.message}"
                        </p>

                        <div className="flex items-center justify-between pt-1 border-t border-[#1A1816]/8">
                          <span className="text-[9.5px] text-[#1A1816]/50 font-mono">{req.time}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifications(false)
                              navigate(`/trip/${encodeURIComponent(req.tripCode)}`)
                            }}
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#C1121F] hover:underline cursor-pointer"
                          >
                            <span>Open Trip</span>
                            <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

      {/* ───────────────── RIGHT UTILITIES: PROFILE ───────────────── */}
      <div className="relative flex shrink-0 items-center justify-end gap-2 sm:gap-2.5">
        {/* USER PROFILE PILL & DROPDOWN */}
        <div ref={profileMenuRef} className="relative">
          {user ? (
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu((prev) => !prev)
                setShowNotifications(false)
              }}
              className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white/80 hover:bg-white text-[#1A1816] font-bold text-xs shadow-xs border border-white/80 transition-all hover:scale-105 active:scale-95 cursor-pointer select-none"
              title="Profile Menu"
            >
              <UserSilhouetteIcon className="w-6 h-6" src={user.avatarUrl} alt={user.name || 'Profile'} />
              <span className="max-w-[120px] truncate font-bold text-[#1A1816]">
                {user.name?.split(' ')[0] || 'Traveler'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/signin')}
              className="px-4 py-1.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] text-xs font-bold uppercase tracking-wider shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              Sign In
            </button>
          )}

          {/* ──────── PROFILE DROPDOWN MENU ──────── */}
          {showProfileMenu && user && (
            <div
              className="absolute top-[48px] right-0 z-50 rounded-3xl p-3.5 text-left w-72 animate-in fade-in slide-in-from-top-2 duration-200 select-none shadow-[0_25px_60px_-10px_rgba(26,24,22,0.35),0_0_0_1px_rgba(193,18,31,0.14)]"
              style={{
                background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.94) 100%)',
                backdropFilter: 'blur(36px) saturate(200%)',
                WebkitBackdropFilter: 'blur(36px) saturate(200%)',
              }}
            >
              {/* Header: User Avatar, Name & Email */}
              <div className="flex items-center gap-3 pb-3 border-b border-[#1A1816]/10">
                <div className="relative">
                  <UserSilhouetteIcon className="w-11 h-11 ring-2 ring-[#C1121F]/20" src={user.avatarUrl} alt={user.name || 'Profile'} />
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-xs" title="Active" />
                </div>
                <div className="overflow-hidden flex-1 min-w-0">
                  <p className="text-xs font-brand font-black text-[#1A1816] truncate">{user.name || 'Traveler'}</p>
                  <p className="text-[10.5px] text-[#1A1816]/65 truncate font-medium">{user.email}</p>
                </div>
              </div>

              {/* Curated Navigation Actions: Profile Settings & Sign Out only */}
              <div className="pt-2.5 space-y-1">
                {/* 1. Profile Settings */}
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false)
                    navigate('/profile')
                  }}
                  className="w-full text-left px-3 py-2 rounded-2xl text-xs font-bold text-[#1A1816] hover:bg-[#C1121F]/10 hover:text-[#C1121F] transition-all flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-white/80 border border-[#C1121F]/15 flex items-center justify-center text-[#C1121F] group-hover:scale-105 transition-transform shadow-2xs">
                      <Settings className="w-3.5 h-3.5" />
                    </div>
                    <span>Profile Settings</span>
                  </div>
                  <span className="text-[11px] text-[#C1121F] opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                </button>

                {/* Divider */}
                <div className="my-1.5 border-t border-[#1A1816]/10" />

                {/* 2. Sign Out */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-2xl text-xs font-bold text-[#C1121F] hover:bg-[#C1121F]/12 transition-all flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-[#C1121F]/10 flex items-center justify-center text-[#C1121F] group-hover:scale-105 transition-transform">
                      <LogOut className="w-3.5 h-3.5" />
                    </div>
                    <span>Sign Out</span>
                  </div>
                  <span className="text-[11px] text-[#C1121F]">→</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </header>
  )
}
