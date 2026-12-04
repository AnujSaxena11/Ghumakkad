import React, { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Search,
  UserCheck,
  Users,
  UserPlus,
  User,
  ChevronDown,
  X,
  Sparkles,
} from 'lucide-react'
import NavbarDock from '../NavbarDock'
import Footer from '../Footer'
import { profileService as socialProfileStore } from '../../services/profileService'

export default function FollowsPage({ initialTab = 'following' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const targetUserParam = searchParams.get('user') || ''

  const [activeTab, setActiveTab] = useState(initialTab) // 'following' | 'followers'
  const [searchQuery, setSearchQuery] = useState('')
  const [activeDropdownId, setActiveDropdownId] = useState(null)
  const [syncTick, setSyncTick] = useState(0)

  // Current logged in user
  const currentUser = useMemo(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  }, [])

  // Target user profile being viewed
  const targetProfile = useMemo(() => {
    return socialProfileStore.getProfile(targetUserParam)
  }, [targetUserParam, syncTick])

  // Reactive listener for follow changes
  useEffect(() => {
    const handleSync = () => setSyncTick((p) => p + 1)
    window.addEventListener('ghummakad-follow-update', handleSync)
    return () => window.removeEventListener('ghummakad-follow-update', handleSync)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (!e.target.closest('.dropdown-container')) {
        setActiveDropdownId(null)
      }
    }
    window.addEventListener('click', handleOutside)
    return () => window.removeEventListener('click', handleOutside)
  }, [])

  const followersList = useMemo(() => {
    return socialProfileStore.getFollowers(targetProfile?.id)
  }, [targetProfile, syncTick])

  const followingList = useMemo(() => {
    return socialProfileStore.getFollowing(targetProfile?.id)
  }, [targetProfile, syncTick])

  const activeList = activeTab === 'following' ? followingList : followersList

  // Search filter
  const filteredList = useMemo(() => {
    if (!searchQuery.trim()) return activeList
    const q = searchQuery.toLowerCase().trim()
    return activeList.filter(
      (u) =>
        (u.display_name && u.display_name.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.bio && u.bio.toLowerCase().includes(q))
    )
  }, [activeList, searchQuery])

  // Handle follow toggle
  const handleToggleFollow = (targetUser) => {
    if (currentUser?.id) socialProfileStore.toggleFollow(currentUser.id, targetUser.id)
    setActiveDropdownId(null)
  }

  const isSelf = (userId) => {
    return currentUser && (currentUser.id === userId || currentUser.username === userId)
  }

  return (
    <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans selection:bg-[#C1121F] selection:text-[#FDF0D5] flex flex-col justify-between overflow-x-hidden">
      <NavbarDock />

      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-16 flex-1 space-y-6">
        {/* ─── TOP BREADCRUMB / BACK LINK ─── */}
        <div className="flex items-center justify-between">
          <Link
            to={isSelf(targetProfile?.id) ? '/profile' : `/u/${targetProfile?.username || 'explorer'}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to @{targetProfile?.username || 'profile'}</span>
          </Link>

          <span className="text-[11px] font-mono font-bold text-stone-400">
            Explorer Network
          </span>
        </div>

        {/* ─── MAIN CARD ─── */}
        <div className="bg-white rounded-3xl border border-[#1A1816]/10 shadow-sm p-5 sm:p-7 space-y-5">
          {/* Header & Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
            <div>
              <h1 className="font-brand font-black text-xl sm:text-2xl text-[#1A1816]">
                @{targetProfile?.username || 'explorer'}’s Network
              </h1>
              <p className="text-xs text-stone-500 mt-0.5">
                Connecting fellow explorers, high-altitude leaders, and trail photographers.
              </p>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-2xl self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveTab('following')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'following'
                    ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Following ({followingList.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('followers')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'followers'
                    ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Followers ({followersList.length})
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab === 'following' ? 'following' : 'followers'} by name or username...`}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 bg-stone-50/60 focus:bg-white focus:outline-none focus:border-stone-400 focus:ring-1 focus:ring-stone-200 transition-all font-medium"
            />
          </div>

          {/* List of Explorers */}
          {filteredList.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <Users className="w-8 h-8 mx-auto text-stone-300 stroke-[1.5]" />
              <p className="text-xs font-bold text-stone-700">
                {searchQuery ? 'No explorers found' : `No ${activeTab} yet`}
              </p>
              <p className="text-[11px] text-stone-400">
                {searchQuery
                  ? 'Try searching with another name or handle.'
                  : 'Follow other explorers from community trips to build your convoy.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {filteredList.map((traveler) => {
                const isCurrentlyFollowing = socialProfileStore.isFollowing(
                  currentUser?.id || 'user-apoorv',
                  traveler.id
                )
                const isSelfUser = isSelf(traveler.id)
                const isDropdownOpen = activeDropdownId === traveler.id

                return (
                  <div
                    key={traveler.id}
                    className="p-3.5 rounded-2xl border border-stone-200/90 bg-white shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
                  >
                    {/* Top Identity */}
                    <div className="flex items-start gap-3">
                      <Link
                        to={`/u/${traveler.username}`}
                        className="w-11 h-11 rounded-full bg-[#1A1816] text-[#FDF0D5] font-black text-sm flex items-center justify-center shrink-0 overflow-hidden ring-2 ring-stone-100 hover:scale-105 transition-transform"
                      >
                        {traveler.avatar_url ? (
                          <img
                            src={traveler.avatar_url}
                            alt={traveler.display_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{(traveler.display_name || 'E').charAt(0).toUpperCase()}</span>
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/u/${traveler.username}`}
                          className="font-brand font-bold text-sm text-[#1A1816] hover:text-[#C1121F] transition-colors truncate block leading-tight"
                        >
                          {traveler.display_name}
                        </Link>
                        <p className="text-[11px] font-mono text-stone-400 truncate mt-0.5">
                          @{traveler.username}
                        </p>
                        {traveler.bio && (
                          <p className="text-[11px] text-stone-600 line-clamp-1 mt-1 font-normal">
                            {traveler.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions Row */}
                    <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                      <span className="text-[10.5px] font-medium text-stone-400">
                        {traveler.tier || 'Explorer'}
                      </span>

                      <div className="flex items-center gap-1.5 relative dropdown-container">
                        {isSelfUser ? (
                          <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-600 font-bold text-[10.5px]">
                            You
                          </span>
                        ) : isCurrentlyFollowing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setActiveDropdownId(isDropdownOpen ? null : traveler.id)}
                              className="px-3 py-1 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-[11px] font-bold shadow-2xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                            >
                              <UserCheck className="w-3 h-3 text-emerald-600 stroke-[2.5]" />
                              <span>Following</span>
                              <ChevronDown className="w-3 h-3 text-stone-400" />
                            </button>

                            {/* Dropdown for Unfollow (Shotzi Style) */}
                            {isDropdownOpen && (
                              <div className="absolute right-0 bottom-full mb-1.5 bg-white border border-stone-200 rounded-xl shadow-lg p-1 z-30 animate-in fade-in zoom-in-95 w-32">
                                <button
                                  type="button"
                                  onClick={() => handleToggleFollow(traveler)}
                                  className="w-full text-left px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Unfollow</span>
                                </button>
                              </div>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(traveler)}
                            className="px-3.5 py-1 rounded-full bg-[#1A1816] hover:bg-black text-[#FDF0D5] text-[11px] font-bold shadow-2xs flex items-center gap-1 cursor-pointer transition-all hover:scale-102 active:scale-98"
                          >
                            <UserPlus className="w-3 h-3 stroke-[2.5]" />
                            <span>{activeTab === 'followers' ? 'Follow Back' : 'Follow'}</span>
                          </button>
                        )}

                        {/* View Profile Icon */}
                        <Link
                          to={`/u/${traveler.username}`}
                          className="w-7 h-7 rounded-full border border-stone-200 hover:bg-stone-100 flex items-center justify-center text-stone-700 transition-colors"
                          title="View Profile"
                        >
                          <User className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
