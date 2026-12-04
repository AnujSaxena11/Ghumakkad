const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000/api/auth'

let activeCheckPromise = null

/**
 * Verifies the active session via GET /api/auth/me.
 * If the 15-minute accessToken expired (401), automatically calls POST /api/auth/refresh-token
 * (using the 7-day HTTP-only refreshToken cookie) and retries /me.
 * Single-flight deduplicated so concurrent callers never race on refresh token rotation.
 */
export async function verifyOrRefreshSession() {
  if (activeCheckPromise) {
    return activeCheckPromise
  }

  activeCheckPromise = (async () => {
    const fetchMe = async () => {
      const token = localStorage.getItem('ghummakad_token')
      const headers = {}
      if (token) headers['Authorization'] = `Bearer ${token}`
      return fetch(`${API_BASE_URL}/me`, {
        method: 'GET',
        headers,
        credentials: 'include',
      })
    }

    try {
      let res = await fetchMe()

      if (res.status === 401) {
        // Attempt silent refresh using HTTP-only refreshToken cookie
        const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
        if (csrfRes.ok) {
          const { csrfToken } = await csrfRes.json()
          const refreshRes = await fetch(`${API_BASE_URL}/refresh-token`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-csrf-token': csrfToken || '',
            },
            credentials: 'include',
          })

          if (refreshRes.ok) {
            const refreshData = await refreshRes.json().catch(() => ({}))
            if (refreshData?.token) {
              localStorage.setItem('ghummakad_token', refreshData.token)
            }
            res = await fetchMe()
          }
        }
      }

      if (res.ok) {
        const data = await res.json()
        if (data?.user) {
          localStorage.setItem('ghummakad_user', JSON.stringify(data.user))
          return { authenticated: true, user: data.user }
        }
      }

      localStorage.removeItem('ghummakad_user')
      localStorage.removeItem('ghummakad_token')
      return { authenticated: false, user: null }
    } catch {
      return { authenticated: false, user: null }
    }
  })()

  try {
    return await activeCheckPromise
  } finally {
    activeCheckPromise = null
  }
}
