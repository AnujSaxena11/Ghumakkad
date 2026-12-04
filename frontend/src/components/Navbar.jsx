import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from './Logo'
import { UserSilhouetteIcon } from './NavbarDock'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'

export default function Navbar() {
  const navigate = useNavigate()
  const [isScrolled, setIsScrolled] = useState(false)
  const [user, setUser] = useState(null)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const menuRef = useRef(null)

  // Check saved user session (localStorage + backend cookie verification)
  useEffect(() => {
    let savedUser = null
    try {
      const saved = localStorage.getItem('ghummakad_user')
      if (saved) {
        savedUser = JSON.parse(saved)
        setUser(savedUser)
      }
    } catch {}

    // Anonymous visitor: do not probe /api/auth/me to avoid 401 console noise
    if (!savedUser) return

    const checkBackendSession = async () => {
      try {
        const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
        if (!csrfRes.ok) return
        const { csrfToken } = await csrfRes.json()
        const res = await fetch(`${API_BASE_URL}/me`, {
          method: 'GET',
          headers: { 'x-csrf-token': csrfToken },
          credentials: 'include',
        })
        if (res.ok) {
          const data = await res.json()
          if (data?.user) {
            setUser(data.user)
            localStorage.setItem('ghummakad_user', JSON.stringify(data.user))
          }
        } else if (res.status === 401) {
          setUser(null)
          localStorage.removeItem('ghummakad_user')
        }
      } catch {}
    }
    checkBackendSession()
  }, [])

  // Close menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Track scroll state for smooth frosted glass transition on landing page
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.pageYOffset || document.documentElement.scrollTop
      setIsScrolled(currentY > 20)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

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
    setUser(null)
    setShowUserMenu(false)
    navigate('/', { replace: true })
  }

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 px-6 sm:px-10 lg:px-16 flex items-center justify-between ${
        isScrolled
          ? 'py-3.5 sm:py-4 bg-black/40 backdrop-blur-xl border-b border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'py-4 sm:py-5 bg-transparent border-b border-transparent'
      }`}
    >
      {/* ─── BESPOKE BRAND LOGO & NAME (LEFT) ─── */}
      <div className="flex items-center">
        <Logo />
      </div>

      {/* ─── ACTION BUTTON: "SIGN IN / JOIN GHUMAKKAD" (RIGHT) ─── */}
      <div className="flex items-center gap-3">
        {user ? (
          <div ref={menuRef} className="relative flex items-center">
            {/* Direct click on User Pill navigates to /dashboard */}
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="group relative flex items-center gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full font-brand font-bold text-xs sm:text-sm tracking-normal transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer shadow-lg overflow-hidden select-none"
              style={{
                background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFDF7 30%, #F8E7BE 70%, #EADB9F 100%)',
                color: '#1A1816',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                boxShadow: '0 8px 24px -4px rgba(248, 231, 190, 0.45), 0 3px 10px rgba(0, 0, 0, 0.3)',
              }}
              title="Go to Dashboard"
            >
              <UserSilhouetteIcon className="w-6 h-6" />
              <span className="max-w-[120px] truncate font-bold text-[#1A1816]">
                {user.name || 'Account'}
              </span>
            </button>

            {/* Caret button to toggle menu */}
            <button
              type="button"
              onClick={() => setShowUserMenu((prev) => !prev)}
              className="ml-1.5 p-1.5 rounded-full bg-black/40 hover:bg-black/60 border border-white/15 text-[10px] text-amber-200 hover:text-white transition-all cursor-pointer"
              title="Options"
            >
              ▼
            </button>

            {/* Dropdown Menu */}
            {showUserMenu && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-[#0D1522]/95 backdrop-blur-2xl border border-white/15 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200 font-brand">
                <div className="px-3 py-2 border-b border-white/10">
                  <p className="text-xs font-semibold text-white truncate">{user.name || 'Traveler'}</p>
                  <p className="text-[11px] text-stone-400 truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false)
                    navigate('/dashboard')
                  }}
                  className="w-full text-left px-3 py-2 mt-1 rounded-xl text-xs font-bold text-amber-200 hover:bg-white/10 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>My Dashboard</span>
                  <span className="text-[10px]">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false)
                    navigate('/profile')
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-stone-200 hover:bg-white/10 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>Profile Settings</span>
                  <span className="text-[10px]">→</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 mt-0.5 rounded-xl text-xs font-bold text-red-300 hover:bg-white/10 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>Sign Out</span>
                  <span className="text-[10px]">→</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/signin')}
            className="group relative px-6 sm:px-7 py-2.5 sm:py-3 rounded-full font-brand font-black text-xs sm:text-sm tracking-wide transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center overflow-hidden select-none shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFDF7 25%, #F8E7BE 65%, #EADB9F 100%)',
              color: '#1A1816',
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 8px 24px -4px rgba(248, 231, 190, 0.5), 0 3px 10px rgba(0, 0, 0, 0.25)',
            }}
          >
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  )
}
