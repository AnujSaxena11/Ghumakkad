import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { verifyOrRefreshSession } from '../utils/authSession'

/**
 * Strict Route Guard backed by /api/auth/me + silent /api/auth/refresh-token.
 * Maintains session across reloads while blocking signed-out/unauthenticated users.
 */
export default function ProtectedRoute({ children }) {
  const location = useLocation()
  const [authState, setAuthState] = useState('checking') // 'checking' | 'authenticated' | 'unauthenticated'

  useEffect(() => {
    let isMounted = true

    const check = async () => {
      const savedUser = localStorage.getItem('ghummakad_user')
      const token = localStorage.getItem('ghummakad_token')

      if (!savedUser && !token) {
        // Still check if an HTTP-only cookie session exists (e.g. Google OAuth redirect)
        const result = await verifyOrRefreshSession()
        if (isMounted) {
          setAuthState(result.authenticated ? 'authenticated' : 'unauthenticated')
        }
        return
      }

      const result = await verifyOrRefreshSession()
      if (isMounted) {
        setAuthState(result.authenticated ? 'authenticated' : 'unauthenticated')
      }
    }

    check()

    const handleStorageOrLogout = () => {
      const hasAuth = localStorage.getItem('ghummakad_user') || localStorage.getItem('ghummakad_token')
      if (!hasAuth && isMounted) {
        setAuthState('unauthenticated')
      }
    }

    window.addEventListener('storage', handleStorageOrLogout)
    window.addEventListener('ghummakad-auth-logout', handleStorageOrLogout)
    return () => {
      isMounted = false
      window.removeEventListener('storage', handleStorageOrLogout)
      window.removeEventListener('ghummakad-auth-logout', handleStorageOrLogout)
    }
  }, [location.pathname])

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-[#FDF0D5] flex flex-col items-center justify-center gap-3 text-[#1A1816]">
        <div className="w-8 h-8 rounded-full border-4 border-[#C1121F]/20 border-t-[#C1121F] animate-spin" />
        <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#1A1816]/70">
          Verifying Session...
        </p>
      </div>
    )
  }

  if (authState === 'unauthenticated') {
    return <Navigate to="/signin" state={{ from: location.pathname }} replace />
  }

  return children
}
