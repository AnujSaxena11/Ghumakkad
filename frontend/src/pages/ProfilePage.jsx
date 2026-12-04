import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  Compass,
  Users,
  Calendar,
  Clock,
  ArrowRight,
  LogOut,
  Sliders,
  ShieldCheck,
  Sparkles,
  Camera,
  Heart,
  ExternalLink,
  Check,
  AlertCircle,
  Eye,
  Edit3,
  X,
  Upload,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Star,
  CheckCircle2,
  Trash2,
  Lock,
} from 'lucide-react'
import NavbarDock from '../components/NavbarDock'
import Footer from '../components/Footer'
import { getUserJoinedTrips, getUserCreatedTrips, getUserCompletedTrips } from '../services/communityService'
import { profileService as socialProfileStore } from '../services/profileService'
import useConfirmDialog from '../hooks/useConfirmDialog'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'
const PHOTOS_PER_PAGE = 4

export default function ProfilePage() {
  const navigate = useNavigate()
  const { confirm, confirmationDialog } = useConfirmDialog()

  // ─── AUTHENTICATED USER STATE ───
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // ─── SOCIAL PROFILE STORE SYNC ───
  const [syncTick, setSyncTick] = useState(0)
  const socialProfile = useMemo(() => {
    const storedProfile = socialProfileStore.getProfile(user?.id || user?.username || user?.email)
    return storedProfile || {
      id: user?.id,
      username: user?.username || user?.email?.split('@')[0] || '',
      display_name: user?.name || 'Explorer',
      bio: user?.bio || '',
      avatar_url: user?.avatarUrl || '',
      header_image_url: user?.headerImageUrl || '',
      location: user?.location || '',
      tier: user?.tier || '',
    }
  }, [user, syncTick])

  // Profile ownership check (only creator can edit their profile)
  const isOwn = Boolean(user)

  // ─── INLINE EDIT MODE (Static -> Edit Transformation) ───
  const [isEditing, setIsEditing] = useState(false)
  const [displayName, setDisplayName] = useState(socialProfile.display_name || user?.name || '')
  const [handle, setHandle] = useState(socialProfile.username || '')
  const [bio, setBio] = useState(socialProfile.bio || '')
  const [avatarUrl, setAvatarUrl] = useState(() => user?.avatarUrl || socialProfile.avatar_url || '')
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false)
  const [headerImageUrl, setHeaderImageUrl] = useState(socialProfile.header_image_url || '')
  const [location, setLocation] = useState(socialProfile.location || '')
  const [usernameError, setUsernameError] = useState('')
  const [saving, setSaving] = useState(false)

  // ─── NOTIFICATION & MODALS ───
  const [toastMessage, setToastMessage] = useState('')
  const [showSharePhotoModal, setShowSharePhotoModal] = useState(false)
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [photoCaptionInput, setPhotoCaptionInput] = useState('')
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [activeLightboxPhoto, setActiveLightboxPhoto] = useState(null)
  const [supportAccess, setSupportAccess] = useState(true)

  // ─── INLINE TRIP SWITCHER: ABOUT TO EMBARK vs COMPLETED ───
  const [tripTab, setTripTab] = useState('upcoming') // 'upcoming' | 'completed'

  // ─── SHARED PROFILE IMAGES PAGINATION ───
  const [galleryPage, setGalleryPage] = useState(1)

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3200)
  }

  // ─── RESOLVE EXPEDITIONS ───
  const upcomingTrips = useMemo(() => {
    const joined = getUserJoinedTrips(user)
    const created = getUserCreatedTrips(user)
    const combined = [...joined, ...created]
    // Filter duplicates by code/id
    const seen = new Set()
    const unique = []
    for (const t of combined) {
      const key = t.code || t.id
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(t)
      }
    }
    return unique
  }, [user, syncTick])

  const completedTrips = useMemo(() => {
    return getUserCompletedTrips(user)
  }, [syncTick])

  // ─── SHARED PROFILE MOMENTS / PHOTOS ───
  const sharedMoments = useMemo(() => {
    const userPosts = socialProfileStore.getUserPosts(socialProfile.id)
    return userPosts
  }, [socialProfile.id, syncTick])

  // Pagination slice for Shared Photos
  const totalGalleryPages = Math.ceil(sharedMoments.length / PHOTOS_PER_PAGE) || 1
  const currentGalleryIndex = Math.min(galleryPage, totalGalleryPages)
  const paginatedMoments = useMemo(() => {
    const start = (currentGalleryIndex - 1) * PHOTOS_PER_PAGE
    return sharedMoments.slice(start, start + PHOTOS_PER_PAGE)
  }, [sharedMoments, currentGalleryIndex])

  // ─── USERNAME VALIDATION ───
  const handleUsernameChange = (newHandle) => {
    const clean = newHandle.toLowerCase().replace(/[^a-z0-9_-]/g, '')
    setHandle(clean)
    if (!clean) {
      setUsernameError('Username cannot be empty')
      return
    }
    const check = socialProfileStore.isUsernameAvailable(clean, socialProfile.id)
    if (!check.valid) {
      setUsernameError(check.message || 'Username already claimed')
    } else {
      setUsernameError('')
    }
  }

  // ─── SAVE CHANGES (INLINE EDIT MODE) ───
  const handleSaveProfile = async (e) => {
    e?.preventDefault()
    if (usernameError) {
      showToast('⚠️ Please choose an available username first.')
      return
    }

    setSaving(true)
    try {
      socialProfileStore.updateProfile(socialProfile.id, {
        username: handle,
        display_name: displayName,
        bio,
        avatar_url: avatarUrl,
        header_image_url: headerImageUrl,
        location,
      })

      const updatedUser = { ...user, name: displayName, username: handle }
      setUser(updatedUser)
      localStorage.setItem('ghummakad_user', JSON.stringify(updatedUser))
      window.dispatchEvent(new CustomEvent('ghummakad-user-switched'))
      setSyncTick((p) => p + 1)
      setIsEditing(false)
      showToast('✓ Profile updated and saved!')
    } catch (err) {
      showToast(`⚠️ ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleCancelEdit = () => {
    setDisplayName(socialProfile.display_name || user?.name || 'Apoorv Mehrotra')
    setHandle(socialProfile.username || 'apoorv')
    setBio(socialProfile.bio || 'High-altitude passes, ancient monastery culture, and remote Himalayan valleys.')
    setAvatarUrl(socialProfile.avatar_url || '')
    setHeaderImageUrl(socialProfile.header_image_url || '')
    setLocation(socialProfile.location || 'New Delhi, India')
    setUsernameError('')
    setIsEditing(false)
    showToast('Edit mode discarded.')
  }

  // ─── PROFILE AVATAR UPLOAD & DELETE (CLOUDINARY + POSTGRESQL) ───
  const handleUploadProfileAvatar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Please select a valid image (JPG, PNG, WEBP, GIF)')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('⚠️ Profile image must be under 10MB')
      return
    }

    setIsUpdatingAvatar(true)
    try {
      const token = localStorage.getItem('ghummakad_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
      if (csrfRes.ok) {
        const { csrfToken } = await csrfRes.json()
        if (csrfToken) headers['x-csrf-token'] = csrfToken
      }

      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch(`${API_BASE_URL}/avatar`, {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Could not upload profile picture')
      }

      const nextUrl = data.user?.avatarUrl || ''
      setAvatarUrl(nextUrl)
      socialProfileStore.updateProfile(socialProfile.id, { avatar_url: nextUrl })
      const updatedUser = { ...user, avatarUrl: nextUrl }
      setUser(updatedUser)
      localStorage.setItem('ghummakad_user', JSON.stringify(updatedUser))
      window.dispatchEvent(new CustomEvent('ghummakad-user-updated'))
      setSyncTick((p) => p + 1)
      showToast('✓ Profile picture updated!')
    } catch (err) {
      showToast(`⚠️ ${err.message || 'Failed to update profile picture'}`)
    } finally {
      setIsUpdatingAvatar(false)
    }
  }

  const handleDeleteProfileAvatar = async () => {
    if (!avatarUrl || isUpdatingAvatar) return
    if (!await confirm({ title: 'Remove profile picture?', message: 'Your current profile picture will be removed.', confirmLabel: 'Remove picture' })) return
    setIsUpdatingAvatar(true)
    try {
      const token = localStorage.getItem('ghummakad_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
      if (csrfRes.ok) {
        const { csrfToken } = await csrfRes.json()
        if (csrfToken) headers['x-csrf-token'] = csrfToken
      }

      const res = await fetch(`${API_BASE_URL}/avatar`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || data.message || 'Could not remove profile picture')
      }

      setAvatarUrl('')
      socialProfileStore.updateProfile(socialProfile.id, { avatar_url: '' })
      const updatedUser = { ...user, avatarUrl: null }
      setUser(updatedUser)
      localStorage.setItem('ghummakad_user', JSON.stringify(updatedUser))
      window.dispatchEvent(new CustomEvent('ghummakad-user-updated'))
      setSyncTick((p) => p + 1)
      showToast('Profile picture removed.')
    } catch (err) {
      showToast(`⚠️ ${err.message || 'Failed to remove profile picture'}`)
    } finally {
      setIsUpdatingAvatar(false)
    }
  }

  // ─── UPLOAD / SHARE NEW PHOTO ───
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Please select a valid image (JPG, PNG, WEBP, GIF)')
      return
    }
    setSelectedPhotoFile(file)
    const reader = new FileReader()
    reader.onload = () => setPhotoPreviewUrl(reader.result)
    reader.readAsDataURL(file)
  }

  const handleSharePhotoSubmit = async (e) => {
    e?.preventDefault()
    if (!selectedPhotoFile) {
      showToast('⚠️ Please choose a photograph to share')
      return
    }

    setIsUploadingPhoto(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedPhotoFile)
      formData.append('caption', photoCaptionInput.trim())

      const API_URL = import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace('/api/auth', '')
        : 'http://localhost:5000'

      const res = await fetch(`${API_URL}/api/trip-photos/upload`, {
        method: 'POST',
        body: formData,
      })

      let finalUrl = photoPreviewUrl
      if (res.ok) {
        const data = await res.json()
        if (data.url) finalUrl = data.url
      }

      socialProfileStore.createPost({
        userId: socialProfile.id,
        imageUrl: finalUrl,
        caption: photoCaptionInput.trim() || 'Expedition moment',
        tripCode: upcomingTrips[0]?.code || 'GHUM-7K9A',
      })

      setSyncTick((p) => p + 1)
      showToast('✓ Photograph added to your profile moments!')
      setShowSharePhotoModal(false)
      setSelectedPhotoFile(null)
      setPhotoPreviewUrl('')
      setPhotoCaptionInput('')
    } catch (err) {
      // High-res local fallback
      socialProfileStore.createPost({
        userId: socialProfile.id,
        imageUrl: photoPreviewUrl,
        caption: photoCaptionInput.trim() || 'Expedition moment',
        tripCode: upcomingTrips[0]?.code || 'GHUM-7K9A',
      })
      setSyncTick((p) => p + 1)
      showToast('✓ Photograph added to your profile moments!')
      setShowSharePhotoModal(false)
      setSelectedPhotoFile(null)
      setPhotoPreviewUrl('')
      setPhotoCaptionInput('')
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  // ─── LOGOUT HANDLERS ───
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
    navigate('/', { replace: true })
  }

  const handleLogoutAllDevices = async () => {
    try {
      const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
      if (csrfRes.ok) {
        const { csrfToken } = await csrfRes.json()
        await fetch(`${API_BASE_URL}/logoutAll`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'include',
        })
      }
    } catch {}
    showToast('✓ All other device sessions successfully invalidated.')
  }

  const userInitial = (displayName || 'A').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans selection:bg-[#C1121F] selection:text-[#FDF0D5] flex flex-col justify-between overflow-x-hidden">
      {/* ─── DOCK NAVBAR ─── */}
      <NavbarDock />

      {/* ─── AMBIENT LUXURY ATMOSPHERIC GLOWS ─── */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[350px] bg-gradient-to-br from-[#C1121F]/10 via-[#F5E5C9]/50 to-transparent rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-10 w-[550px] h-[450px] bg-gradient-to-tl from-[#F5B82E]/10 via-[#FDF0D5] to-transparent rounded-full blur-[140px] pointer-events-none z-0" />

      {/* ─── FLOATING TOAST FEEDBACK ─── */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#1A1816] text-[#FDF0D5] px-4 py-2.5 rounded-2xl shadow-xl border border-stone-800 flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-300">
          <Sparkles className="w-4 h-4 text-[#F5B82E]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── MASTER LANDSCAPE PROFILE SUITE ─── */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-12 flex-1">
        
        {/* ══════════════════════════════════════════════════════════════════════════════
            EXPANSIVE LANDSCAPE CONTAINER (NO SIDEBAR, EVERYTHING IN ONE CANVAS)
           ══════════════════════════════════════════════════════════════════════════════ */}
        <div
          className="bg-white/95 backdrop-blur-md rounded-3xl sm:rounded-[32px] border border-[#C1121F]/20 shadow-xl overflow-hidden flex flex-col transition-all duration-300"
          style={{
            boxShadow: '0 20px 50px -15px rgba(26, 24, 22, 0.12), 0 0 0 1px rgba(193, 18, 31, 0.08)',
          }}
        >

          {/* ────────────────────────────────────────────────────────────────────────
              1. PANORAMIC SCENIC COVER BANNER WITH GRADIENT MIST
             ──────────────────────────────────────────────────────────────────────── */}
          <div className="relative h-44 sm:h-52 md:h-60 w-full overflow-hidden bg-gradient-to-r from-[#1A1816] via-[#2A2421] to-[#3B2F2A]">
            <img
              src={headerImageUrl || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=85"}
              alt="Panoramic Cover Banner"
              className="w-full h-full object-cover opacity-75 transform scale-102 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />

            {/* Top Right Quick Bar Actions */}
            <div className="absolute top-4 right-4 sm:right-6 z-20 flex items-center gap-2.5">
              {/* Profile View Link */}
              <button
                type="button"
                onClick={() => navigate(`/u/${handle}`)}
                className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white text-white hover:text-[#1A1816] backdrop-blur-md text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                title="View public profile view"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Public Link</span>
              </button>

              {/* Owner Edit Pencil Button (Transforms static text to edit mode) */}
              {isOwn && !isEditing && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#9E1B32] hover:from-[#A00F1A] hover:to-[#780000] text-[#FDF0D5] text-xs font-black uppercase tracking-wider transition-all shadow-md hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Edit Profile</span>
                </button>
              )}

              {/* Active Edit Mode Controls */}
              {isOwn && isEditing && (
                <div className="flex items-center gap-2 animate-in fade-in duration-200">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3.5 py-1.5 rounded-full bg-white/30 hover:bg-white/40 text-white backdrop-blur-md text-xs font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={saving || !!usernameError}
                    className="px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-md hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Cursive Location Tag inside Cover */}
            <div className="absolute bottom-3 right-4 sm:right-6 z-10 hidden sm:flex items-center gap-1.5 text-white/85 text-xs font-mono font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span>{location}</span>
            </div>
          </div>

          {/* ────────────────────────────────────────────────────────────────────────
              2. LANDSCAPE TOP STRIP: OVERLAPPING AVATAR & PRIMARY IDENTITY
             ──────────────────────────────────────────────────────────────────────── */}
          <div className="px-5 sm:px-8 -mt-12 sm:-mt-14 relative z-10 pb-5 border-b border-[#1A1816]/10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              
              {/* Avatar + Verified Status + Display Name + Handle */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
                <div className="relative shrink-0 self-start">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-white shadow-xl bg-[#1A1816]"
                    />
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#1A1816] text-[#FDF0D5] font-black text-3xl sm:text-4xl flex items-center justify-center ring-4 ring-white shadow-xl">
                      {userInitial}
                    </div>
                  )}

                  {/* Upload / Change Profile Picture */}
                  <label
                    htmlFor="profile-avatar-upload"
                    className={`absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] border-2 border-white flex items-center justify-center text-[#FDF0D5] shadow-md transition-transform hover:scale-105 cursor-pointer ${isUpdatingAvatar ? 'opacity-60 pointer-events-none' : ''}`}
                    title="Upload profile picture"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      id="profile-avatar-upload"
                      type="file"
                      accept="image/*"
                      disabled={isUpdatingAvatar}
                      onChange={handleUploadProfileAvatar}
                      className="hidden"
                    />
                  </label>

                  {/* Delete Profile Picture (only shown when a picture is set) */}
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={isUpdatingAvatar}
                      onClick={handleDeleteProfileAvatar}
                      className="absolute top-0 right-0 w-7 h-7 rounded-full bg-white hover:bg-[#C1121F] text-[#C1121F] hover:text-white border border-[#C1121F]/25 flex items-center justify-center shadow-md transition-all hover:scale-105 cursor-pointer disabled:opacity-60"
                      title="Delete profile picture"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {/* Dynamic: Static vs Inline Edit for Display Name */}
                  {isEditing ? (
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#C1121F] block">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="text-xl sm:text-2xl font-brand font-black text-[#1A1816] px-2.5 py-1 rounded-xl border border-[#C1121F]/30 bg-[#FFFDF8] focus:border-[#C1121F] focus:outline-none w-full max-w-sm"
                        placeholder="Your full name"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="font-brand font-black text-2xl sm:text-3xl text-[#1A1816] tracking-tight leading-none">
                        {displayName}
                      </h1>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F5B82E]/15 border border-[#F5B82E]/30 text-[#1A1816] text-[10px] font-bold font-mono tracking-wider uppercase">
                        {socialProfile.tier || 'Master Explorer'}
                      </span>
                    </div>
                  )}

                  {/* Dynamic: Static vs Inline Edit for Handle */}
                  {isEditing ? (
                    <div className="space-y-1 pt-1">
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#C1121F] block">
                        Unique Explorer Username
                      </label>
                      <div className={`flex rounded-xl border overflow-hidden text-xs max-w-sm ${
                        usernameError ? 'border-[#C1121F] bg-[#C1121F]/5' : 'border-stone-300 bg-white'
                      }`}>
                        <span className="px-2.5 py-1 text-stone-400 font-mono select-none bg-stone-100 border-r border-stone-200">
                          ghumakkad.in/u/
                        </span>
                        <input
                          type="text"
                          value={handle}
                          onChange={(e) => handleUsernameChange(e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-transparent text-[#1A1816] focus:outline-none font-bold font-mono"
                          placeholder="username"
                        />
                      </div>
                      {usernameError && (
                        <p className="text-[11px] font-semibold text-[#C1121F] flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>{usernameError}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 text-xs text-stone-500 font-medium">
                      <span className="font-mono font-bold text-[#C1121F]">@{handle}</span>
                      <span>•</span>
                      <span>{user?.email || 'traveler@gmail.com'}</span>
                      <span>•</span>
                      <span className="text-emerald-700 font-semibold">Active Member</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Landscape Metrics Strip (Followers REMOVED as requested) */}
              <div className="flex items-center gap-3 sm:gap-6 self-start md:self-auto bg-[#FAF3E5]/70 p-2 sm:p-2.5 rounded-2xl border border-[#C1121F]/15 shrink-0">
                <div className="text-center px-2">
                  <p className="text-[10px] font-mono font-bold text-stone-500 uppercase tracking-wider">Embarking</p>
                  <p className="font-brand font-black text-lg sm:text-xl text-[#C1121F] mt-0.5">{upcomingTrips.length}</p>
                </div>
                <div className="w-[1px] h-7 bg-[#C1121F]/15" />
                <div className="text-center px-2">
                  <p className="text-[10px] font-mono font-bold text-stone-500 uppercase tracking-wider">Completed</p>
                  <p className="font-brand font-black text-lg sm:text-xl text-[#1A1816] mt-0.5">{completedTrips.length}</p>
                </div>
                <div className="w-[1px] h-7 bg-[#C1121F]/15" />
                <div className="text-center px-2">
                  <p className="text-[10px] font-mono font-bold text-stone-500 uppercase tracking-wider">Moments</p>
                  <p className="font-brand font-black text-lg sm:text-xl text-stone-800 mt-0.5">{sharedMoments.length}</p>
                </div>
              </div>

            </div>
          </div>

          {/* ────────────────────────────────────────────────────────────────────────
              3. LANDSCAPE 2-COLUMN MAIN VIEWPORT (IDENTITY / TRIPS / SHARED PHOTOS)
             ──────────────────────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-8 items-start">
            
            {/* ══════════════════════════════════════════════════════════════════════
                LEFT COLUMN (5 COLS): BIO, PREFERENCES & ACCOUNT CONTROLS
               ══════════════════════════════════════════════════════════════════════ */}
            <div className="lg:col-span-5 space-y-5">
              
              {/* Bio Statement Card (Transforms to textarea on edit) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#C1121F] flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Explorer Philosophy</span>
                  </span>
                  {!isEditing && isOwn && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="text-stone-400 hover:text-[#C1121F] transition-colors cursor-pointer"
                      title="Edit bio"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your travel motto, favourite passes, and expedition style..."
                    className="w-full p-2.5 rounded-xl border border-[#C1121F]/30 bg-white text-xs font-medium text-[#1A1816] focus:border-[#C1121F] focus:outline-none resize-none leading-relaxed"
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-[#1A1816]/80 leading-relaxed font-normal italic">
                    "{bio}"
                  </p>
                )}

                {/* Additional Media URL Inputs during Edit Mode */}
                {isEditing && (
                  <div className="pt-2 border-t border-stone-200/70 space-y-2">
                    <div>
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600 block mb-0.5">
                        Avatar Image URL
                      </label>
                      <input
                        type="url"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs text-[#1A1816] focus:border-[#C1121F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600 block mb-0.5">
                        Panoramic Cover URL
                      </label>
                      <input
                        type="url"
                        value={headerImageUrl}
                        onChange={(e) => setHeaderImageUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs text-[#1A1816] focus:border-[#C1121F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600 block mb-0.5">
                        Base Camp Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Manali, Himachal Pradesh"
                        className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs text-[#1A1816] focus:border-[#C1121F] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Travel Preferences Strip */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3">
                <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#C1121F] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Trail Preferences & Style</span>
                </span>
                
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs flex items-center gap-1.5">
                    <span>🏔️</span>
                    <span>High-Altitude Passes (4000m+)</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs flex items-center gap-1.5">
                    <span>⛺</span>
                    <span>Wilderness Camping & Homestays</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs flex items-center gap-1.5">
                    <span>🏍️</span>
                    <span>Himalayan Convoy & Off-roading</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs flex items-center gap-1.5">
                    <span>🍲</span>
                    <span>Authentic Regional Feasts</span>
                  </span>
                </div>
              </div>

              {/* Security & Quick Session Controls */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#1A1816]">Support Access & Alerts</p>
                    <p className="text-[11px] text-stone-500">Host join notifications & expedition sync.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSupportAccess(!supportAccess)}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      supportAccess ? 'bg-[#1A1816]' : 'bg-stone-300'
                    }`}
                    role="switch"
                    aria-checked={supportAccess}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${
                        supportAccess ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleLogoutAllDevices}
                    className="text-[11px] font-bold text-stone-600 hover:text-[#1A1816] transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Lock className="w-3 h-3 text-[#C1121F]" />
                    <span>Invalidate Other Sessions</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3 py-1 rounded-xl bg-[#C1121F]/10 hover:bg-[#C1121F] text-[#C1121F] hover:text-[#FDF0D5] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

            </div>

            {/* ══════════════════════════════════════════════════════════════════════
                RIGHT COLUMN (7 COLS): INLINE TRIP SWITCHER + PAGINATED IMAGES
               ══════════════════════════════════════════════════════════════════════ */}
            <div className="lg:col-span-7 space-y-6">

              {/* ────────────────────────────────────────────────────────────────
                  A. INLINE SWITCHER: ABOUT TO EMBARK vs COMPLETED EXPEDITIONS
                 ──────────────────────────────────────────────────────────────── */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3.5">
                
                {/* Switcher Header + Segmented Tabs */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[#1A1816]/10">
                  <div>
                    <h3 className="font-brand font-black text-base text-[#1A1816]">
                      Expedition Itineraries
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Journeys you lead or travel alongside fellow explorers.
                    </p>
                  </div>

                  {/* Inline Segmented Switcher */}
                  <div className="inline-flex items-center gap-1 bg-[#FAF3E5] p-1 rounded-2xl border border-[#C1121F]/15 self-start sm:self-auto shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setTripTab('upcoming')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        tripTab === 'upcoming'
                          ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs scale-102'
                          : 'text-[#1A1816]/70 hover:text-[#1A1816]'
                      }`}
                    >
                      <span>🚀 About to Embark</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        tripTab === 'upcoming' ? 'bg-[#C1121F] text-white' : 'bg-black/10 text-[#1A1816]'
                      }`}>
                        {upcomingTrips.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTripTab('completed')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        tripTab === 'completed'
                          ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs scale-102'
                          : 'text-[#1A1816]/70 hover:text-[#1A1816]'
                      }`}
                    >
                      <span>🏆 Completed</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        tripTab === 'completed' ? 'bg-[#C1121F] text-white' : 'bg-black/10 text-[#1A1816]'
                      }`}>
                        {completedTrips.length}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Trip Cards Container */}
                <div className="space-y-2.5">
                  {(tripTab === 'upcoming' ? upcomingTrips : completedTrips).length === 0 && (
                    <p className="rounded-xl bg-[#FAF3E5]/60 px-4 py-6 text-center text-xs text-stone-500">
                      {tripTab === 'upcoming' ? 'No upcoming trips yet.' : 'No completed trips yet.'}
                    </p>
                  )}
                  {tripTab === 'upcoming' ? (
                    upcomingTrips.map((trip, idx) => (
                      <div
                        key={`${trip.id || trip.code || 'up'}-${idx}`}
                        onClick={() => navigate(`/trip/${encodeURIComponent(trip.code || trip.id)}`)}
                        className="p-3 rounded-2xl bg-[#FAF3E5]/60 hover:bg-[#FAF3E5] border border-[#C1121F]/15 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer hover:shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {trip.coverImage || trip.image ? (
                            <img
                              src={trip.coverImage || trip.image}
                              alt={trip.title}
                              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#C1121F]/15 group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-xl shrink-0 border border-[#C1121F]/15 bg-gradient-to-br from-[#FFF9ED] to-[#F5E5C9] flex items-center justify-center text-[#C1121F]">
                              <MapPin className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="font-brand font-bold text-xs sm:text-sm text-[#1A1816] truncate group-hover:text-[#C1121F] transition-colors">
                              {trip.title}
                            </h4>
                            <p className="text-[11px] text-[#1A1816]/65 truncate mt-0.5">
                              {trip.route || trip.destination || 'High Himalayan Route'}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-[#C1121F] font-bold">
                              <span>{trip.dates || 'Upcoming'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                            Active Crew
                          </span>
                          <span className="p-1.5 rounded-full bg-white text-[#C1121F] group-hover:translate-x-1 transition-transform shadow-2xs">
                            <ChevronRight className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    completedTrips.map((trip, idx) => (
                      <div
                        key={`${trip.id || trip.code || 'comp'}-${idx}`}
                        onClick={() => navigate(`/trip/${encodeURIComponent(trip.code || trip.id)}`)}
                        className="p-3 rounded-2xl bg-[#FAF3E5]/60 hover:bg-[#FAF3E5] border border-[#C1121F]/15 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer hover:shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {trip.coverImage || trip.image ? (
                            <img
                              src={trip.coverImage || trip.image}
                              alt={trip.title}
                              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#C1121F]/15 group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-xl shrink-0 border border-[#C1121F]/15 bg-gradient-to-br from-[#FFF9ED] to-[#F5E5C9] flex items-center justify-center text-[#C1121F]">
                              <MapPin className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="font-brand font-bold text-xs sm:text-sm text-[#1A1816] truncate group-hover:text-[#C1121F] transition-colors">
                              {trip.title}
                            </h4>
                            <p className="text-[11px] text-[#1A1816]/65 truncate mt-0.5">
                              {trip.route || trip.destination || 'Expedition Route Concluded'}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-stone-600 font-bold">
                              <span>Concluded: {trip.dates}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-700" />
                            <span>Concluded</span>
                          </span>
                          <span className="p-1.5 rounded-full bg-white text-[#C1121F] group-hover:translate-x-1 transition-transform shadow-2xs">
                            <ChevronRight className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* ────────────────────────────────────────────────────────────────
                  B. SHARED PROFILE IMAGES (PAGINATED, NEVER BLOWS UP VIEWPORT)
                 ──────────────────────────────────────────────────────────────── */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3.5">
                
                {/* Gallery Header + Pagination Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[#1A1816]/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-brand font-black text-base text-[#1A1816]">
                        Shared Profile Moments
                      </h3>
                      <p className="text-[11px] text-stone-500">
                        High-altitude photographs and memories shared on expedition profiles.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-start sm:self-auto">
                    {/* Share New Photo Button */}
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => setShowSharePhotoModal(true)}
                        className="px-3 py-1.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Add Photo</span>
                      </button>
                    )}

                    {/* Pagination Strip (Prev / Next Buttons) */}
                    {totalGalleryPages > 1 && (
                      <div className="flex items-center gap-1 bg-[#FAF3E5] p-0.5 rounded-xl border border-[#C1121F]/15 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => setGalleryPage((p) => Math.max(1, p - 1))}
                          disabled={currentGalleryIndex === 1}
                          className={`p-1 rounded-lg transition-all ${
                            currentGalleryIndex === 1
                              ? 'text-stone-300 cursor-not-allowed'
                              : 'text-stone-700 hover:bg-white hover:text-black cursor-pointer'
                          }`}
                          title="Previous photos"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[10px] font-mono font-bold px-1.5 text-stone-700 select-none">
                          {currentGalleryIndex} / {totalGalleryPages}
                        </span>
                        <button
                          type="button"
                          onClick={() => setGalleryPage((p) => Math.min(totalGalleryPages, p + 1))}
                          disabled={currentGalleryIndex === totalGalleryPages}
                          className={`p-1 rounded-lg transition-all ${
                            currentGalleryIndex === totalGalleryPages
                              ? 'text-stone-300 cursor-not-allowed'
                              : 'text-stone-700 hover:bg-white hover:text-black cursor-pointer'
                          }`}
                          title="Next photos"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* 4-Item Paginated Photo Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-in fade-in duration-200">
                  {sharedMoments.length === 0 && (
                    <p className="col-span-full rounded-xl bg-[#FAF3E5]/60 px-4 py-10 text-center text-xs text-stone-500">
                      No shared moments yet. Photos you share will appear here.
                    </p>
                  )}
                  {paginatedMoments.map((moment) => (
                    <div
                      key={moment.id}
                      onClick={() => setActiveLightboxPhoto(moment)}
                      className="group relative rounded-2xl overflow-hidden border border-[#C1121F]/15 h-36 sm:h-40 bg-black/10 cursor-pointer shadow-2xs"
                    >
                      <img
                        src={moment.image_url}
                        alt={moment.caption}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-108"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

                      {/* Top trip tag */}
                      {moment.trip_code && (
                        <div className="absolute top-2 left-2 z-10">
                          <span className="px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[8.5px] font-mono font-bold text-white/90">
                            #{moment.trip_code}
                          </span>
                        </div>
                      )}

                      {/* Bottom Caption & Likes */}
                      <div className="absolute bottom-2 left-2 right-2 z-10 text-white">
                        <p className="text-[10.5px] font-bold line-clamp-1 leading-snug drop-shadow-sm">
                          {moment.caption}
                        </p>
                        <div className="flex items-center justify-between text-[9px] text-white/75 mt-0.5">
                          <span className="flex items-center gap-1 font-mono">
                            <Heart className="w-2.5 h-2.5 fill-red-500 text-red-500" />
                            <span>{moment.likes?.length || 1}</span>
                          </span>
                          <span className="text-[8.5px] font-mono text-white/60">Zoom</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

              </div>

            </div>

          </div>

        </div>

      </main>

      {/* ─── MODAL: SHARE PHOTO (POWERED BY CLOUDINARY) ─── */}
      {showSharePhotoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => {
            if (!isUploadingPhoto) {
              setShowSharePhotoModal(false)
              setSelectedPhotoFile(null)
              setPhotoPreviewUrl('')
            }
          }}
        >
          <div
            className="bg-[#FFFDF8] rounded-3xl max-w-md w-full p-6 border border-[#C1121F]/20 shadow-2xl relative space-y-4 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-brand font-black text-base text-[#1A1816]">Share Profile Photograph</h3>
                  <p className="text-[10.5px] text-stone-500">Cloud photo storage ready.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSharePhotoModal(false)
                  setSelectedPhotoFile(null)
                  setPhotoPreviewUrl('')
                }}
                className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSharePhotoSubmit} className="space-y-3.5">
              <div>
                <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1A1816] block mb-1">
                  Choose Photo from Device
                </label>
                {photoPreviewUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-[#C1121F]/30 bg-black/5">
                    <img src={photoPreviewUrl} alt="Preview" className="w-full h-44 object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPhotoFile(null)
                        setPhotoPreviewUrl('')
                      }}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/70 hover:bg-[#C1121F] text-white text-[10px] font-bold"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="profile-photo-picker"
                    className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-[#C1121F]/30 hover:border-[#C1121F] bg-[#FAF3E5]/60 hover:bg-[#FAF3E5] cursor-pointer transition-all text-center"
                  >
                    <Upload className="w-6 h-6 text-[#C1121F] mb-1.5" />
                    <p className="font-bold text-xs text-[#1A1816]">Click to choose photograph</p>
                    <p className="text-[10px] text-stone-500 mt-0.5">JPG, PNG, WEBP up to 15MB</p>
                  </label>
                )}
                <input
                  id="profile-photo-picker"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1A1816] block mb-1">
                  Caption & Memory
                </label>
                <input
                  type="text"
                  value={photoCaptionInput}
                  onChange={(e) => setPhotoCaptionInput(e.target.value)}
                  placeholder="e.g. Crossing Kunzum Pass at sunset"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-[#1A1816] focus:border-[#C1121F] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSharePhotoModal(false)
                    setSelectedPhotoFile(null)
                    setPhotoPreviewUrl('')
                  }}
                  className="px-3.5 py-1.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedPhotoFile || isUploadingPhoto}
                  className="px-4 py-1.5 rounded-xl bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] text-xs font-bold uppercase tracking-wider shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isUploadingPhoto ? 'Uploading...' : 'Publish Photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: FULLSCREEN LIGHTBOX ─── */}
      {activeLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setActiveLightboxPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveLightboxPhoto(null)}
              className="absolute -top-12 right-0 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white text-white hover:text-black font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-black max-h-[75vh]">
              <img
                src={activeLightboxPhoto.image_url || activeLightboxPhoto.url}
                alt={activeLightboxPhoto.caption}
                className="max-h-[75vh] w-auto max-w-full object-contain mx-auto"
              />
            </div>
            <div className="mt-3 text-center text-white">
              <h4 className="font-brand font-bold text-base">{activeLightboxPhoto.caption}</h4>
              <p className="text-xs text-white/70 font-mono mt-0.5">
                {activeLightboxPhoto.trip_code ? `Expedition #${activeLightboxPhoto.trip_code} • ` : ''}Shared by {displayName}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ─── FOOTER ─── */}
      {confirmationDialog}
      <Footer />
    </div>
  )
}
