import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'

const SHARED_IMAGE = '/images/2b1af207800154a9518750da14e4545b.gif'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'

export default function AuthPage({ initialMode }) {
  const navigate = useNavigate()
  const location = useLocation()

  // Mode: 'signin' | 'signup'
  const isInitialSignUp = initialMode === 'signup' || location.pathname === '/signup'
  const [mode, setMode] = useState(isInitialSignUp ? 'signup' : 'signin')
  const [isForgotMode, setIsForgotMode] = useState(false)
  const [forgotStep, setForgotStep] = useState(1)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    cpassword: '',
    otp: '',
    newPassword: '',
    cnewPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [user, setUser] = useState(null)

  useEffect(() => {
    if (location.pathname === '/signup') {
      setMode('signup')
      setIsForgotMode(false)
    } else if (location.pathname === '/signin' || location.pathname === '/login') {
      setMode('signin')
      setIsForgotMode(false)
    }
  }, [location.pathname])

  useEffect(() => {
    let savedUser = null
    try {
      const saved = localStorage.getItem('ghummakad_user')
      if (saved) {
        savedUser = JSON.parse(saved)
        setUser(savedUser)
      }
    } catch { }

    // If visitor is unauthenticated, do not probe /api/auth/me to avoid 401 console noise
    if (!savedUser) return

    const verifyBackendSession = async () => {
      try {
        const csrfToken = await fetchCsrfToken()
        if (!csrfToken) return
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
      } catch { }
    }
    verifyBackendSession()
  }, [])

  // When user is already authenticated, take them directly to the dashboard
  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, navigate])

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    if (error) setError('')
  }

  const switchMode = (newMode) => {
    setMode(newMode)
    setError('')
    setSuccessMsg('')
    setIsForgotMode(false)
    setForgotStep(1)
    window.history.replaceState(null, '', `/${newMode}`)
  }

  const fetchCsrfToken = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
      if (!res.ok) throw new Error('Security handshake failed')
      const data = await res.json()
      return data.csrfToken
    } catch {
      return null
    }
  }

  const handleLogout = async () => {
    try {
      const csrfToken = await fetchCsrfToken()
      if (csrfToken) {
        await fetch(`${API_BASE_URL}/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'include',
        })
      }
    } catch { }
    localStorage.removeItem('ghummakad_user')
    setUser(null)
  }

  const handleGoogleLogin = () => {
    window.location.href = `${API_BASE_URL}/google`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccessMsg('')

    try {
      const csrfToken = await fetchCsrfToken()
      const headers = { 'Content-Type': 'application/json' }
      if (csrfToken) headers['x-csrf-token'] = csrfToken

      if (isForgotMode) {
        if (forgotStep === 1) {
          const res = await fetch(`${API_BASE_URL}/forgot-password`, {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify({ email: formData.email }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data.error || data.message || 'Failed to dispatch OTP')
          setSuccessMsg('A 6-digit OTP has been sent to your email.')
          setForgotStep(2)
        } else {
          if (formData.newPassword !== formData.cnewPassword) {
            throw new Error('Passwords do not match')
          }
          if (formData.newPassword.length < 12) {
            throw new Error('Password must be at least 12 characters')
          }
          const res = await fetch(`${API_BASE_URL}/verify-otp`, {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify({
              email: formData.email,
              otp: formData.otp,
              newPassword: formData.newPassword,
              cnewPassword: formData.cnewPassword,
            }),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data.error || data.message || 'OTP verification failed')
          setSuccessMsg('Password updated! You can now sign in.')
          setIsForgotMode(false)
          setForgotStep(1)
          setMode('signin')
        }
        return
      }

      if (mode === 'signin') {
        const res = await fetch(`${API_BASE_URL}/login`, {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
          }),
        })

        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || data.message || 'Invalid email or password.')

        if (data.token) {
          localStorage.setItem('ghummakad_token', data.token)
        }
        const userData = data.user || { name: formData.email.split('@')[0], email: formData.email }
        localStorage.setItem('ghummakad_user', JSON.stringify(userData))
        setUser(userData)
        setSuccessMsg('Welcome back! Navigating...')
        setTimeout(() => navigate('/dashboard'), 800)
      } else {
        if (formData.password !== formData.cpassword) {
          throw new Error('Passwords do not match')
        }
        if (formData.password.length < 12) {
          throw new Error('Password must be at least 12 characters')
        }

        const res = await fetch(`${API_BASE_URL}/signup`, {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
            cpassword: formData.cpassword,
          }),
        })

        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || data.message || 'Registration failed.')

        const userData = data.user || { name: formData.name, email: formData.email }
        if (data.token) {
          localStorage.setItem('ghummakad_token', data.token)
        }
        localStorage.setItem('ghummakad_user', JSON.stringify(userData))
        setUser(userData)
        setSuccessMsg('Explorer Pass activated! Navigating...')
        setTimeout(() => navigate('/dashboard'), 900)
      }
    } catch (err) {
      setError(err.message || 'An error occurred.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-screen max-h-screen overflow-hidden relative font-sans flex flex-col justify-between selection:bg-[#F8E7BE] selection:text-[#1A1816]">
      {/* ─── 1. FULL-SCREEN BACKGROUND IMAGE (PLACE 1) ─── */}
      <img
        src={SHARED_IMAGE}
        alt="Background Scenery"
        className="fixed inset-0 w-full h-full object-cover object-center select-none pointer-events-none z-0 filter brightness-[0.78] contrast-[1.08] scale-[1.01]"
      />
      {/* Soft Vignette Overlay for Ambient Depth */}
      <div className="fixed inset-0 bg-gradient-to-t from-black/70 via-black/35 to-black/55 pointer-events-none z-0" />

      {/* ─── TOP EDITORIAL BRAND HEADER WITH ENLARGED LOGO & PROPER GLASSMORPHIC BUTTON ─── */}
      <header className="relative z-30 px-6 sm:px-10 lg:px-14 py-2.5 sm:py-3.5 flex items-center justify-between shrink-0">
        <Link
          to="/"
          className="group flex items-center gap-3.5 sm:gap-4 select-none outline-none transition-all duration-300 hover:scale-[1.02]"
        >
          {/* Bespoke 3D Scenic Emblem - Enlarged */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 lg:w-15 lg:h-15 shrink-0 flex items-center justify-center">
            <div className="absolute inset-0 bg-gradient-to-tr from-[#F8E7BE]/25 via-[#FDF0D5]/35 to-white/25 rounded-full blur-md opacity-90 pointer-events-none" />
            <img
              src="/logo.png"
              alt="Ghumakkad Emblem"
              className="w-full h-full object-contain relative z-10 drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)]"
            />
          </div>

          {/* Project Name using 'Architects Daughter' cursive font - Enlarged */}
          <div className="flex flex-col justify-center">
            <span
              className="font-bold tracking-wide leading-none text-2xl sm:text-3xl lg:text-[2rem] text-transparent bg-clip-text select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              style={{
                fontFamily: "'Architects Daughter', 'Patrick Hand', 'Kalam', cursive",
                backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF7 40%, #F8E7BE 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Ghumakkad
            </span>
            <div className="flex items-center gap-1.5 mt-1 sm:mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F8E7BE] animate-pulse shadow-[0_0_8px_rgba(248,231,190,0.8)]" />
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#F8E7BE] leading-none opacity-95">
                AI Travel Companion
              </span>
            </div>
          </div>
        </Link>

        {/* Elegant Glassmorphism Return Link */}
        <Link
          to="/"
          className="group inline-flex items-center gap-2.5 px-5 sm:px-6 py-2 sm:py-2.5 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-xl border border-white/20 hover:border-amber-200/40 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_30px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="text-amber-200 transition-transform duration-200 group-hover:-translate-x-1">←</span>
          <span className="tracking-wide">Back to Home</span>
        </Link>
      </header>

      {/* ─── MAIN STAGE: THE CARD (SCROLL-FREE, FROSTED GLASSMORPHISM WITH BALANCED SPACING) ─── */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-1 sm:py-2 min-h-0 overflow-hidden">

        {/* Profile State if user is signed in */}
        {user ? (
          <div className="w-full max-w-[500px] bg-black/55 backdrop-blur-2xl rounded-[32px] border border-white/20 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.7)] p-8 sm:p-10 text-center text-white relative overflow-hidden">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-[#FF5722] via-[#E64A19] to-[#D84315] text-[#FFFDF7] font-bold text-3xl flex items-center justify-center mb-4 shadow-xl border-2 border-white/40">
              {(user.name || user.email || 'U')[0].toUpperCase()}
            </div>
            <h2 className="text-3xl font-bold text-white">Namaste, {user.name || 'Traveler'}!</h2>
            <p className="text-sm text-[#FDF0D5]/80 mt-1">{user.email}</p>
            <div className="mt-6 flex gap-4 justify-center">
              <Link
                to="/dashboard"
                className="px-6 py-3 rounded-full bg-gradient-to-r from-[#FF5722] to-[#E64A19] text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition-all"
              >
                Go to Dashboard →
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ─── THE CARD: BALANCED SCROLL-FREE CONTAINER WITH 3D FLIP ─── */}
            <div className="relative z-10 w-full max-w-[960px] h-[min(650px,calc(100vh-115px))] bg-black/55 backdrop-blur-2xl rounded-[32px] sm:rounded-[36px] p-3 sm:p-4 border border-white/20 shadow-[0_30px_80px_-15px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.25)] flex flex-col md:flex-row items-stretch overflow-hidden">

              {/* ─── LEFT: THE EXACT SAME IMAGE INSIDE THE CARD FRAME (PLACE 2) ─── */}
              <div className="w-full md:w-[44%] h-[160px] sm:h-[190px] md:h-full rounded-[24px] sm:rounded-[28px] overflow-hidden shrink-0 select-none border border-white/10 shadow-inner relative group">
                <img
                  src={SHARED_IMAGE}
                  alt="Framed Scenery"
                  className="w-full h-full object-cover object-center filter brightness-[0.95] contrast-[1.05] transition-transform duration-1000 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

                {/* Bottom Editorial Caption */}
                <div className="absolute bottom-5 left-5 right-5 text-white pointer-events-none">
                  <span className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[10px] font-bold uppercase tracking-widest text-[#F8E7BE] mb-2">
                    AI Travel Companion
                  </span>
                  <p className="text-sm font-semibold leading-snug drop-shadow-md text-white/95">
                    Wander without limits. Explore places beyond imagination.
                  </p>
                </div>
              </div>

              {/* ─── RIGHT: AUTHENTICATION FORM (SCROLL-FREE, BALANCED SPACING, ENLARGED LOGO) ─── */}
              <div className="w-full md:w-[56%] h-full relative" style={{ perspective: '1600px' }}>
                <div
                  className="w-full h-full relative"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: mode === 'signup' ? 'rotateY(180deg)' : 'rotateY(0deg)',
                    transition: 'transform 700ms cubic-bezier(0.34, 1.25, 0.64, 1)',
                  }}
                >
                  {/* ══════════════════════════════════════════════════════════
                      FRONT FACE: SIGN IN (WELCOME BACK + GOOGLE FIRST)
                     ══════════════════════════════════════════════════════════ */}
                  <div
                    className="w-full h-full flex flex-col justify-between px-5 sm:px-8 lg:px-9 py-4 sm:py-5 overflow-hidden"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                  >
                    <div>
                      {/* Logo - ENLARGED with Architects Daughter font */}
                      <div className="flex items-center gap-3.5 mb-2.5 sm:mb-3">
                        <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-white/10 backdrop-blur-md p-1.5 shadow-md border border-white/25 flex items-center justify-center shrink-0">
                          <img src="/logo.png" alt="Ghumakkad Emblem" className="w-full h-full object-contain drop-shadow" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <span
                            className="font-bold text-2xl sm:text-[1.75rem] text-transparent bg-clip-text leading-none select-none drop-shadow-sm"
                            style={{
                              fontFamily: "'Architects Daughter', 'Patrick Hand', cursive",
                              backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF7 40%, #F8E7BE 100%)',
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                            }}
                          >
                            Ghumakkad
                          </span>
                          <span className="text-[10px] sm:text-[11px] font-semibold text-[#F8E7BE] tracking-wider uppercase mt-1 leading-none opacity-95">
                            • AI TRAVEL COMPANION
                          </span>
                        </div>
                      </div>

                      {/* Heading: WELCOME BACK */}
                      <h1 className="text-2xl sm:text-[1.85rem] font-bold tracking-tight text-white leading-tight mb-1 drop-shadow-md">
                        {isForgotMode
                          ? forgotStep === 1
                            ? 'Reset Password'
                            : 'Enter 6-Digit OTP'
                          : 'Welcome Back'}
                      </h1>
                      <p className="text-xs sm:text-[13px] text-[#FDF0D5]/80 font-normal mb-3 sm:mb-3.5">
                        {isForgotMode
                          ? 'Enter your registered email to receive an OTP'
                          : 'Your next adventure is just a step away.'}
                      </p>

                      {/* Feedback Alerts */}
                      {error && mode === 'signin' && (
                        <div className="mb-2.5 p-2 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-medium flex items-center gap-2">
                          <span>⚠️</span>
                          <span>{error}</span>
                        </div>
                      )}
                      {successMsg && mode === 'signin' && (
                        <div className="mb-2.5 p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-medium flex items-center gap-2">
                          <span>✓</span>
                          <span>{successMsg}</span>
                        </div>
                      )}

                      {/* ─── 1. SIGN IN WITH GOOGLE (COMES FIRST) ─── */}
                      {!isForgotMode && (
                        <div className="mb-3">
                          <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-3 py-2.5 sm:py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs sm:text-sm font-semibold text-white shadow-md backdrop-blur-md hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                          >
                            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                            </svg>
                            <span className="text-[#FFFDF7]">Sign in with Google</span>
                          </button>

                          {/* ─── 2. "OR" DIVIDER ─── */}
                          <div className="relative flex items-center justify-center my-2.5 sm:my-3">
                            <div className="w-full border-t border-white/15" />
                            <span className="absolute px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-[10px] font-bold tracking-widest uppercase text-[#F8E7BE] border border-white/15">
                              OR
                            </span>
                          </div>
                        </div>
                      )}

                      {/* ─── 3. FORM FIELDS (BALANCED SPACING & COMFORTABLE PADDING) ─── */}
                      <form onSubmit={handleSubmit} className="space-y-2.5 sm:space-y-3">
                        {(!isForgotMode || forgotStep === 1) && (
                          <div>
                            <label className="block text-xs font-semibold text-[#FDF0D5] mb-1 tracking-wide">
                              Gmail / Email Address
                            </label>
                            <input
                              type="email"
                              name="email"
                              required
                              value={formData.email}
                              onChange={handleChange}
                              placeholder="wanderer@gmail.com"
                              className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 focus:border-[#F8E7BE] focus:ring-1 focus:ring-[#F8E7BE]/30 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none transition-all shadow-inner"
                            />
                          </div>
                        )}

                        {!isForgotMode && (
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-semibold text-[#FDF0D5] tracking-wide">
                                Password
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsForgotMode(true)
                                  setForgotStep(1)
                                  setError('')
                                }}
                                className="text-[11px] font-semibold text-[#F8E7BE] hover:text-white hover:underline transition-colors cursor-pointer"
                              >
                                Forgot password?
                              </button>
                            </div>
                            <div className="relative">
                              <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                required
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                className="w-full px-3.5 pr-11 py-2 sm:py-2.5 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 focus:border-[#F8E7BE] focus:ring-1 focus:ring-[#F8E7BE]/30 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none transition-all shadow-inner"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((p) => !p)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer text-xs font-semibold"
                              >
                                {showPassword ? 'Hide' : 'Show'}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Forgot Password OTP Mode */}
                        {isForgotMode && forgotStep === 2 && (
                          <div className="space-y-2.5">
                            <div>
                              <label className="block text-xs font-semibold text-[#FDF0D5] mb-1">
                                6-Digit OTP Code
                              </label>
                              <input
                                type="text"
                                name="otp"
                                maxLength={6}
                                required
                                value={formData.otp}
                                onChange={handleChange}
                                placeholder="123456"
                                className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm tracking-widest text-center font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#FDF0D5] mb-1">
                                New Password (Min 12 chars)
                              </label>
                              <input
                                type={showPassword ? 'text' : 'password'}
                                name="newPassword"
                                required
                                value={formData.newPassword}
                                onChange={handleChange}
                                placeholder="Enter new password"
                                className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#FDF0D5] mb-1">
                                Confirm New Password
                              </label>
                              <input
                                type={showPassword ? 'text' : 'password'}
                                name="cnewPassword"
                                required
                                value={formData.cnewPassword}
                                onChange={handleChange}
                                placeholder="Repeat new password"
                                className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs"
                              />
                            </div>
                          </div>
                        )}

                        {/* Glowing Coral/Orange Pill CTA Button */}
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full mt-2.5 py-2.5 sm:py-3 px-6 rounded-full font-bold text-xs uppercase tracking-wider text-white shadow-[0_6px_20px_rgba(230,74,25,0.4)] hover:shadow-[0_10px_25px_rgba(230,74,25,0.55)] hover:scale-[1.01] active:scale-[0.99] transition-all bg-gradient-to-r from-[#FF5722] via-[#E64A19] to-[#D84315] cursor-pointer disabled:opacity-50"
                        >
                          {loading
                            ? 'Please wait...'
                            : isForgotMode
                              ? forgotStep === 1
                                ? 'SEND OTP'
                                : 'RESET PASSWORD'
                              : 'SIGN IN'}
                        </button>

                        {isForgotMode && (
                          <div className="text-center pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setIsForgotMode(false)
                                setForgotStep(1)
                              }}
                              className="text-xs text-[#F8E7BE] hover:text-white underline cursor-pointer"
                            >
                              ← Back to Sign In
                            </button>
                          </div>
                        )}
                      </form>
                    </div>

                    {/* Bottom Switcher: Don't have an account? Sign Up */}
                    {!isForgotMode && (
                      <div className="pt-2 sm:pt-2.5 text-center text-xs text-white/80 font-medium">
                        Don't have an account?{' '}
                        <button
                          type="button"
                          onClick={() => switchMode('signup')}
                          className="font-bold text-[#F8E7BE] hover:text-white underline decoration-1.5 underline-offset-2 ml-1 cursor-pointer transition-colors"
                        >
                          Sign Up
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ══════════════════════════════════════════════════════════
                      BACK FACE: SIGN UP ("LET'S GET YOU STARTED" + GOOGLE FIRST)
                     ══════════════════════════════════════════════════════════ */}
                  <div
                    className="absolute inset-0 w-full h-full flex flex-col justify-between px-5 sm:px-8 lg:px-9 py-4 sm:py-5 overflow-hidden"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <div>
                      {/* Logo - ENLARGED with Architects Daughter font */}
                      <div className="flex items-center gap-3.5 mb-2 sm:mb-2.5">
                        <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-white/10 backdrop-blur-md p-1.5 shadow-md border border-white/25 flex items-center justify-center shrink-0">
                          <img src="/logo.png" alt="Ghumakkad Emblem" className="w-full h-full object-contain drop-shadow" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <span
                            className="font-bold text-2xl sm:text-[1.75rem] text-transparent bg-clip-text leading-none select-none drop-shadow-sm"
                            style={{
                              fontFamily: "'Architects Daughter', 'Patrick Hand', cursive",
                              backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF7 40%, #F8E7BE 100%)',
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                            }}
                          >
                            Ghumakkad
                          </span>
                          <span className="text-[10px] sm:text-[11px] font-semibold text-[#F8E7BE] tracking-wider uppercase mt-1 leading-none opacity-95">
                            • AI TRAVEL COMPANION
                          </span>
                        </div>
                      </div>

                      {/* Heading: LET'S GET YOU STARTED */}
                      <h1 className="text-2xl sm:text-[1.85rem] font-bold tracking-tight text-white leading-tight mb-1 drop-shadow-md">
                        Let's Get You Started
                      </h1>
                      <p className="text-xs sm:text-[13px] text-[#FDF0D5]/80 font-normal mb-2.5 sm:mb-3">
                        Create your wanderer account to explore places beyond imagination.
                      </p>

                      {/* Feedback Alerts */}
                      {error && mode === 'signup' && (
                        <div className="mb-2 p-2 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-medium flex items-center gap-2">
                          <span>⚠️</span>
                          <span>{error}</span>
                        </div>
                      )}
                      {successMsg && mode === 'signup' && (
                        <div className="mb-2 p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-medium flex items-center gap-2">
                          <span>✓</span>
                          <span>{successMsg}</span>
                        </div>
                      )}

                      {/* ─── 1. SIGN UP WITH GOOGLE (COMES FIRST) ─── */}
                      <div className="mb-2.5">
                        <button
                          type="button"
                          onClick={handleGoogleLogin}
                          disabled={loading}
                          className="w-full flex items-center justify-center gap-3 py-2.5 sm:py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs sm:text-sm font-semibold text-white shadow-md backdrop-blur-md hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                        >
                          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                          <span className="text-[#FFFDF7]">Sign up with Google</span>
                        </button>

                        {/* ─── 2. "OR" DIVIDER ─── */}
                        <div className="relative flex items-center justify-center my-2 sm:my-2.5">
                          <div className="w-full border-t border-white/15" />
                          <span className="absolute px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-[10px] font-bold tracking-widest uppercase text-[#F8E7BE] border border-white/15">
                            OR
                          </span>
                        </div>
                      </div>

                      {/* ─── 3. SIGN UP FORM FIELDS (BALANCED SPACING & COMFORTABLE PADDING) ─── */}
                      <form onSubmit={handleSubmit} className="space-y-2 sm:space-y-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#FDF0D5] mb-1 tracking-wide">
                            Full Name
                          </label>
                          <input
                            type="text"
                            name="name"
                            required
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="e.g. Aarav Sharma"
                            className="w-full px-3.5 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 focus:border-[#F8E7BE] focus:ring-1 focus:ring-[#F8E7BE]/30 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none transition-all shadow-inner"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#FDF0D5] mb-1 tracking-wide">
                            Gmail / Email Address
                          </label>
                          <input
                            type="email"
                            name="email"
                            required
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="wanderer@gmail.com"
                            className="w-full px-3.5 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 focus:border-[#F8E7BE] focus:ring-1 focus:ring-[#F8E7BE]/30 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none transition-all shadow-inner"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-semibold text-[#FDF0D5] mb-1 tracking-wide">
                              Password
                            </label>
                            <input
                              type={showPassword ? 'text' : 'password'}
                              name="password"
                              required
                              value={formData.password}
                              onChange={handleChange}
                              placeholder="Min 12 chars"
                              className="w-full px-3 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 focus:border-[#F8E7BE] focus:ring-1 focus:ring-[#F8E7BE]/30 text-xs text-white placeholder:text-white/40 focus:outline-none transition-all shadow-inner"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#FDF0D5] mb-1 tracking-wide">
                              Confirm Password
                            </label>
                            <input
                              type={showPassword ? 'text' : 'password'}
                              name="cpassword"
                              required
                              value={formData.cpassword}
                              onChange={handleChange}
                              placeholder="Repeat password"
                              className="w-full px-3 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 focus:border-[#F8E7BE] focus:ring-1 focus:ring-[#F8E7BE]/30 text-xs text-white placeholder:text-white/40 focus:outline-none transition-all shadow-inner"
                            />
                          </div>
                        </div>

                        {/* Glowing Coral/Orange Pill CTA Button */}
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full mt-2 py-2.5 sm:py-3 px-6 rounded-full font-bold text-xs uppercase tracking-wider text-white shadow-[0_6px_20px_rgba(230,74,25,0.4)] hover:shadow-[0_10px_25px_rgba(230,74,25,0.55)] hover:scale-[1.01] active:scale-[0.99] transition-all bg-gradient-to-r from-[#FF5722] via-[#E64A19] to-[#D84315] cursor-pointer disabled:opacity-50"
                        >
                          {loading ? 'Creating Account...' : 'SIGN UP'}
                        </button>
                      </form>
                    </div>

                    {/* Bottom Switcher: Already have an account? Sign In */}
                    <div className="pt-2 sm:pt-2.5 text-center text-xs text-white/80 font-medium">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="font-bold text-[#F8E7BE] hover:text-white underline decoration-1.5 underline-offset-2 ml-1 cursor-pointer transition-colors"
                      >
                        Sign In
                      </button>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </>
        )}

      </main>

      {/* ─── MINIMAL EDITORIAL FOOTER ─── */}
      <footer className="relative z-30 py-2 sm:py-2.5 px-6 shrink-0 text-center text-xs text-white/80 font-medium">
        <p className="flex items-center justify-center gap-2">
          <span>Ghumakkad — AI Travel Companion</span>
          <span>•</span>
          <span style={{ fontFamily: "'Architects Daughter', cursive" }}>Wander Without Limits</span>
        </p>
      </footer>
    </div>
  )
}
