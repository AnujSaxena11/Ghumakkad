import { useState, useEffect } from 'react'
import './index.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Destinations from './components/Destinations'
import Features from './components/Features'
import TripPlanner from './components/TripPlanner'
import CTASection from './components/CTASection'
import Footer from './components/Footer'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import ProfilePage from './pages/ProfilePage'
import UserProfilePage from './pages/UserProfilePage'
import FollowsPage from './components/profile/FollowsPage'
import TripDetailsPage from './pages/TripDetailsPage'
import CommunityPage from './pages/CommunityPage'
import ErrorBoundary from './components/ErrorBoundary'
import ProtectedRoute from './components/ProtectedRoute'
import ScrollToTop from './components/ScrollToTop'
import { verifyOrRefreshSession } from './utils/authSession'
import { useScrollReveal, useParallax } from './hooks/useScrollReveal'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'

function LandingPage() {
  useScrollReveal()
  useParallax()

  return (
    <div className="min-h-screen bg-[#0b0d10] font-sans selection:bg-[#F5B82E] selection:text-slate-900">
      {/* ─── FIXED DOCK NAVBAR ─── */}
      <Navbar />

      <main>
        {/* ─── SECTION 01: EXPLORE DESTINATIONS ─── */}
        <Destinations />

        {/* ─── SECTION 02: PLAN SMARTER WITH AI (NAVY) ─── */}
        <Features />

        {/* ─── SUBPAGE 04: A COMPLETE TRIP PLANNER (Code preserved) ─── */}
        {/* <TripPlanner /> */}

        {/* ─── SUBPAGE 05: TRAVEL TOGETHER (COMMUNITY TRIPS) ─── */}
        {/* <CommunityTrips /> */}

        {/* ─── FINAL SCENIC CTA ─── */}
        {/*<CTASection />*/}
      </main>

      {/* ─── FOOTER (NAVY) ─── */}
      <Footer />
    </div>
  )
}

// Route Guard: When signed in, direct hop to /dashboard (no landing page).
// To see the landing page, user must sign out.
function LandingRoute() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    // Only probe backend session if a local session token/user is present
    const saved = localStorage.getItem('ghummakad_user')
    if (!saved) return

    const verify = async () => {
      const result = await verifyOrRefreshSession()
      if (result.authenticated && result.user) {
        setUser(result.user)
      } else {
        setUser(null)
      }
    }
    verify()
  }, [])

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <LandingPage />
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ErrorBoundary title="An application error occurred">
        <Routes>
          {/* Landing Page Route (Guarded: logged-in users hop directly to dashboard) */}
          <Route path="/" element={<LandingRoute />} />

          {/* Dedicated Route-based Authentication */}
          <Route path="/signin" element={<AuthPage initialMode="signin" />} />
          <Route path="/login" element={<AuthPage initialMode="signin" />} />
          <Route path="/signup" element={<AuthPage initialMode="signup" />} />

          {/* Authenticated Expeditioner Ecosystem (Strictly Protected) */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/community" element={<ProtectedRoute><CommunityPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/u/:slug" element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />
          <Route path="/profile/:username" element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />
          <Route path="/profile/followers" element={<ProtectedRoute><FollowsPage initialTab="followers" /></ProtectedRoute>} />
          <Route path="/profile/following" element={<ProtectedRoute><FollowsPage initialTab="following" /></ProtectedRoute>} />
          <Route path="/trip/:tripCode" element={<ProtectedRoute><TripDetailsPage /></ProtectedRoute>} />
          <Route path="/trips/:tripCode" element={<ProtectedRoute><TripDetailsPage /></ProtectedRoute>} />
          <Route path="/public-trip/:tripId" element={<ProtectedRoute><TripDetailsPage /></ProtectedRoute>} />
          <Route path="/trip" element={<ProtectedRoute><TripDetailsPage /></ProtectedRoute>} />

          {/* Fallback to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  )
}
