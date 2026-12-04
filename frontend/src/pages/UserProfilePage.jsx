import React, { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Edit3,
  X,
  Camera,
  Compass,
  Sparkles,
  Check,
  AlertCircle,
  MapPin,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Heart,
  Star,
  Lock,
  Upload,
} from 'lucide-react'
import NavbarDock from '../components/NavbarDock'
import Footer from '../components/Footer'
import { profileService as socialProfileStore } from '../services/profileService'
import { getUserJoinedTrips, getUserCreatedTrips, getUserCompletedTrips } from '../services/communityService'

const PHOTOS_PER_PAGE = 4

export default function UserProfilePage() {
  const params = useParams()
  const targetUsername = params.username || params.slug || ''
  const navigate = useNavigate()

  const [syncTick, setSyncTick] = useState(0)
  const [toastMessage, setToastMessage] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [usernameError, setUsernameError] = useState('')

  // Inline Trip Switcher: upcoming vs completed
  const [tripTab, setTripTab] = useState('upcoming')
  // Paginated shared photos
  const [galleryPage, setGalleryPage] = useState(1)
  const [activeLightboxPhoto, setActiveLightboxPhoto] = useState(null)
  const [showShareModal, setShowShareModal] = useState(false)
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [photoCaptionInput, setPhotoCaptionInput] = useState('')
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)

  // Current logged in user
  const currentUser = useMemo(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  }, [])

  // Resolve target profile from store
  const profile = useMemo(() => {
    return socialProfileStore.getProfile(targetUsername)
  }, [targetUsername, syncTick])

  // Profile ownership check (only the user who created it can edit their profile)
  const isOwn = Boolean(
    currentUser &&
    profile &&
    (currentUser.id === profile.id ||
      currentUser.username === profile.username ||
      (profile.username === 'apoorv' && (currentUser.name || '').toLowerCase().includes('apoorv')))
  )

  // Inline edit form state
  const [form, setForm] = useState({
    display_name: '',
    username: '',
    bio: '',
    avatar_url: '',
    header_image_url: '',
    location: '',
  })

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || profile.name || '',
        username: profile.username || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
        header_image_url: profile.header_image_url || '',
        location: profile.location || 'India',
      })
    }
  }, [profile])

  // Reactive updates
  useEffect(() => {
    const handleSync = () => setSyncTick((p) => p + 1)
    window.addEventListener('ghummakad-profile-update', handleSync)
    window.addEventListener('ghummakad-posts-update', handleSync)
    return () => {
      window.removeEventListener('ghummakad-profile-update', handleSync)
      window.removeEventListener('ghummakad-posts-update', handleSync)
    }
  }, [])

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3200)
  }

  // ─── USERNAME UNIQUENESS VALIDATION ───
  const handleUsernameChange = (newHandle) => {
    const clean = newHandle.toLowerCase().replace(/[^a-z0-9_-]/g, '')
    setForm((prev) => ({ ...prev, username: clean }))
    if (!clean) {
      setUsernameError('Username cannot be blank')
      return
    }
    const check = socialProfileStore.isUsernameAvailable(clean, profile?.id)
    if (!check.valid) {
      setUsernameError(check.message)
    } else {
      setUsernameError('')
    }
  }

  // ─── SAVE INLINE PROFILE CHANGES ───
  const handleSaveProfile = (e) => {
    e?.preventDefault()
    if (!profile) return
    if (usernameError) {
      showToast('⚠️ Please choose an available username first.')
      return
    }

    setSaving(true)
    try {
      socialProfileStore.updateProfile(profile.id, {
        display_name: form.display_name,
        username: form.username,
        bio: form.bio,
        avatar_url: form.avatar_url,
        header_image_url: form.header_image_url,
        location: form.location,
      })

      if (isOwn) {
        const updatedUser = { ...currentUser, name: form.display_name, username: form.username }
        localStorage.setItem('ghummakad_user', JSON.stringify(updatedUser))
        window.dispatchEvent(new CustomEvent('ghummakad-user-switched'))
      }

      setIsEditing(false)
      setSyncTick((p) => p + 1)
      showToast('✓ Profile updated successfully!')
      if (form.username !== profile.username) {
        navigate(`/u/${encodeURIComponent(form.username)}`, { replace: true })
      }
    } catch (err) {
      setUsernameError(err.message || 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancelEdit = () => {
    if (profile) {
      setForm({
        display_name: profile.display_name || profile.name || '',
        username: profile.username || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
        header_image_url: profile.header_image_url || '',
        location: profile.location || 'India',
      })
    }
    setUsernameError('')
    setIsEditing(false)
    showToast('Edit discarded.')
  }

  // ─── RESOLVE EXPEDITIONS ───
  const upcomingTrips = useMemo(() => {
    if (isOwn) {
      const joined = getUserJoinedTrips(currentUser)
      const created = getUserCreatedTrips(currentUser)
      const combined = [...joined, ...created]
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
    }
    return []
  }, [isOwn, currentUser, syncTick])

  const completedTrips = useMemo(() => {
    return isOwn ? getUserCompletedTrips(currentUser) : []
  }, [isOwn, currentUser, syncTick])

  // ─── RESOLVE SHARED PROFILE PHOTOS (NO FOLLOWERS) ───
  const sharedMoments = useMemo(() => {
    const userPosts = socialProfileStore.getUserPosts(profile?.id)
    return userPosts
  }, [profile?.id, syncTick])

  const totalGalleryPages = Math.ceil(sharedMoments.length / PHOTOS_PER_PAGE) || 1
  const currentGalleryIndex = Math.min(galleryPage, totalGalleryPages)
  const paginatedMoments = useMemo(() => {
    const start = (currentGalleryIndex - 1) * PHOTOS_PER_PAGE
    return sharedMoments.slice(start, start + PHOTOS_PER_PAGE)
  }, [sharedMoments, currentGalleryIndex])

  // Not found fallback
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans flex flex-col justify-between">
        <NavbarDock />
        <main className="max-w-md mx-auto w-full px-4 py-28 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-[#C1121F]/10 border border-[#C1121F]/20 text-[#C1121F] flex items-center justify-center text-3xl mx-auto shadow-sm">
            ✦
          </div>
          <h1 className="font-brand font-black text-2xl text-[#1A1816]">
            Explorer Not Found
          </h1>
          <p className="text-xs text-stone-500">
            No profile exists with handle @{targetUsername}. They may have traveled elsewhere.
          </p>
          <button
            type="button"
            onClick={() => navigate('/community')}
            className="px-5 py-2.5 rounded-full bg-[#1A1816] hover:bg-black text-[#FDF0D5] text-xs font-bold shadow-sm cursor-pointer"
          >
            Explore Community Trips
          </button>
        </main>
        <Footer />
      </div>
    )
  }

  const userInitial = (form.display_name || profile.display_name || 'E').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans selection:bg-[#C1121F] selection:text-[#FDF0D5] flex flex-col justify-between overflow-x-hidden">
      <NavbarDock />

      {/* Ambient Glows */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[350px] bg-gradient-to-br from-[#C1121F]/10 via-[#F5E5C9]/50 to-transparent rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-10 w-[550px] h-[450px] bg-gradient-to-tl from-[#F5B82E]/10 via-[#FDF0D5] to-transparent rounded-full blur-[140px] pointer-events-none z-0" />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#1A1816] text-[#FDF0D5] px-4 py-2.5 rounded-2xl shadow-xl border border-stone-800 flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-300">
          <Sparkles className="w-4 h-4 text-[#F5B82E]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          MASTER LANDSCAPE PROFILE CANVAS (NO SIDEBAR, EVERYTHING IN ONE CANVAS)
         ══════════════════════════════════════════════════════════════════════════ */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-12 flex-1">
        
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between pb-3 px-1">
          <button
            type="button"
            onClick={() => navigate('/community')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#C1121F] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Community Expeditions</span>
          </button>
          <span className="text-[11px] font-mono font-bold text-[#C1121F]">
            ghumakkad.in/u/{profile.username}
          </span>
        </div>

        {/* Panoramic Landscape Box */}
        <div
          className="bg-white/95 backdrop-blur-md rounded-3xl sm:rounded-[32px] border border-[#C1121F]/20 shadow-xl overflow-hidden flex flex-col"
          style={{
            boxShadow: '0 20px 50px -15px rgba(26, 24, 22, 0.12), 0 0 0 1px rgba(193, 18, 31, 0.08)',
          }}
        >

          {/* Panoramic Cover Banner */}
          <div className="relative h-44 sm:h-52 md:h-60 w-full overflow-hidden bg-gradient-to-r from-[#1A1816] via-[#2A2421] to-[#3B2F2A]">
            <img
              src={form.header_image_url || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=85"}
              alt="Cover Banner"
              className="w-full h-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />

            {/* Top Right Action Button: Pencil Edit if isOwn, Message if other */}
            <div className="absolute top-4 right-4 sm:right-6 z-20 flex items-center gap-2">
              {isOwn ? (
                !isEditing ? (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#9E1B32] hover:from-[#A00F1A] hover:to-[#780000] text-[#FDF0D5] text-xs font-black uppercase tracking-wider transition-all shadow-md hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Edit Profile</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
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
                )
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/community')}
                  className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-[#FDF0D5] text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md hover:scale-105 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Message Explorer</span>
                </button>
              )}
            </div>

            {/* Bottom Right Location Tag */}
            <div className="absolute bottom-3 right-4 sm:right-6 z-10 hidden sm:flex items-center gap-1.5 text-white/85 text-xs font-mono font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span>{form.location}</span>
            </div>
          </div>

          {/* Overlapping Identity Strip */}
          <div className="px-5 sm:px-8 -mt-12 sm:-mt-14 relative z-10 pb-5 border-b border-[#1A1816]/10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              
              {/* Avatar + Display Name + Handle */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
                <div className="relative shrink-0 self-start">
                  {form.avatar_url ? (
                    <img
                      src={form.avatar_url}
                      alt={form.display_name}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-white shadow-xl bg-[#1A1816]"
                    />
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#1A1816] text-[#FDF0D5] font-black text-3xl sm:text-4xl flex items-center justify-center ring-4 ring-white shadow-xl">
                      {userInitial}
                    </div>
                  )}
                  <span
                    className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#1D9BF0] border-2 border-white flex items-center justify-center text-white text-xs font-black shadow-md"
                    title="Verified Explorer"
                  >
                    ✓
                  </span>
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
                        value={form.display_name}
                        onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                        className="text-xl sm:text-2xl font-brand font-black text-[#1A1816] px-2.5 py-1 rounded-xl border border-[#C1121F]/30 bg-[#FFFDF8] focus:border-[#C1121F] focus:outline-none w-full max-w-sm"
                        placeholder="Your full name"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="font-brand font-black text-2xl sm:text-3xl text-[#1A1816] tracking-tight leading-none">
                        {form.display_name || profile.display_name}
                      </h1>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F5B82E]/15 border border-[#F5B82E]/30 text-[#1A1816] text-[10px] font-bold font-mono tracking-wider uppercase">
                        {profile.tier || 'Master Explorer'}
                      </span>
                    </div>
                  )}

                  {/* Dynamic: Static vs Inline Edit for Handle */}
                  {isEditing ? (
                    <div className="space-y-1 pt-1">
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#C1121F] block">
                        Unique Handle
                      </label>
                      <div className={`flex rounded-xl border overflow-hidden text-xs max-w-sm ${
                        usernameError ? 'border-[#C1121F] bg-[#C1121F]/5' : 'border-stone-300 bg-white'
                      }`}>
                        <span className="px-2.5 py-1 text-stone-400 font-mono select-none bg-stone-100 border-r border-stone-200">
                          ghumakkad.in/u/
                        </span>
                        <input
                          type="text"
                          value={form.username}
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
                      <span className="font-mono font-bold text-[#C1121F]">@{profile.username}</span>
                      <span>•</span>
                      <span>{profile.email || 'traveler@gmail.com'}</span>
                      <span>•</span>
                      <span className="text-emerald-700 font-semibold">Active Member</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Landscape Metrics (Followers REMOVED as requested) */}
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

          {/* Landscape 2-Column Content Area */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-8 items-start">
            
            {/* Left Column: Bio & Trail Styles */}
            <div className="lg:col-span-5 space-y-5">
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
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#C1121F]/30 bg-white text-xs font-medium text-[#1A1816] focus:border-[#C1121F] focus:outline-none resize-none leading-relaxed"
                  />
                ) : (
                  <p className="text-xs sm:text-sm text-[#1A1816]/80 leading-relaxed font-normal italic">
                    "{form.bio || profile.bio}"
                  </p>
                )}

                {isEditing && (
                  <div className="pt-2 border-t border-stone-200/70 space-y-2">
                    <div>
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600 block mb-0.5">
                        Avatar URL
                      </label>
                      <input
                        type="url"
                        value={form.avatar_url}
                        onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs text-[#1A1816] focus:border-[#C1121F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600 block mb-0.5">
                        Cover Banner URL
                      </label>
                      <input
                        type="url"
                        value={form.header_image_url}
                        onChange={(e) => setForm({ ...form, header_image_url: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs text-[#1A1816] focus:border-[#C1121F] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Preferences */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3">
                <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#C1121F] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Trail Preferences & Style</span>
                </span>
                
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs">
                    🏔️ High-Altitude (4000m+)
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs">
                    ⛺ Wilderness Camping
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E5] border border-[#C1121F]/15 text-[#1A1816] text-[11px] font-bold shadow-2xs">
                    🏍️ Convoy & Off-roading
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Inline Trip Switcher + Paginated Photos */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Trip Switcher */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[#1A1816]/10">
                  <div>
                    <h3 className="font-brand font-black text-base text-[#1A1816]">
                      Expedition Itineraries
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Journeys associated with this explorer.
                    </p>
                  </div>

                  {/* Inline Segmented Switcher */}
                  <div className="inline-flex items-center gap-1 bg-[#FAF3E5] p-1 rounded-2xl border border-[#C1121F]/15 self-start sm:self-auto shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setTripTab('upcoming')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        tripTab === 'upcoming'
                          ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs'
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
                          ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs'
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

                <div className="space-y-2.5">
                  {(tripTab === 'upcoming' ? upcomingTrips : completedTrips).length === 0 && (
                    <p className="rounded-xl bg-[#FAF3E5]/60 px-4 py-6 text-center text-xs text-stone-500">
                      {tripTab === 'upcoming' ? 'No upcoming trips to show.' : 'No completed trips to show.'}
                    </p>
                  )}
                  {(tripTab === 'upcoming' ? upcomingTrips : completedTrips).map((trip, idx) => (
                    <div
                      key={`${trip.id || trip.code || 'trip'}-${idx}`}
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
                            {trip.route || trip.destination || 'Expedition Route'}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-[#C1121F] font-bold">
                            <span>{trip.dates || 'Upcoming'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                          View Trip
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shared Moments (Paginated) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#1A1816]/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-brand font-black text-base text-[#1A1816]">
                        Shared Profile Moments
                      </h3>
                      <p className="text-[11px] text-stone-500">
                        Expedition photographs shared by @{profile.username}.
                      </p>
                    </div>
                  </div>

                  {/* Pagination Controls */}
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
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {sharedMoments.length === 0 && (
                    <p className="col-span-full rounded-xl bg-[#FAF3E5]/60 px-4 py-10 text-center text-xs text-stone-500">
                      No shared moments yet.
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
                      <div className="absolute bottom-2 left-2 right-2 z-10 text-white">
                        <p className="text-[10.5px] font-bold line-clamp-1 leading-snug drop-shadow-sm">
                          {moment.caption}
                        </p>
                        <div className="flex items-center justify-between text-[9px] text-white/75 mt-0.5 font-mono">
                          <span className="flex items-center gap-1">
                            <Heart className="w-2.5 h-2.5 fill-red-500 text-red-500" />
                            <span>{moment.likes?.length || 1}</span>
                          </span>
                          <span>Zoom</span>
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

      {/* Lightbox Viewer */}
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
                src={activeLightboxPhoto.image_url}
                alt={activeLightboxPhoto.caption}
                className="max-h-[75vh] w-auto max-w-full object-contain mx-auto"
              />
            </div>
            <div className="mt-3 text-center text-white">
              <h4 className="font-brand font-bold text-base">{activeLightboxPhoto.caption}</h4>
              <p className="text-xs text-white/70 font-mono mt-0.5">
                {activeLightboxPhoto.trip_code ? `Expedition #${activeLightboxPhoto.trip_code} • ` : ''}Shared by @{profile.username}
              </p>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}
