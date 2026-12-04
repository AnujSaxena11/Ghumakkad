import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UserPlus,
  Check,
  MessageSquare,
  Edit3,
  Camera,
  Users,
  Zap,
  Shield,
  Sparkles,
} from 'lucide-react'

export default function ProfileHeader({
  profile,
  isOwn = false,
  onEditClick,
  isFollowing = false,
  followerCount = 0,
  followingCount = 0,
  postsCount = 0,
  onFollow,
  currentUser,
}) {
  const navigate = useNavigate()
  const bannerUrl = profile?.header_image_url
  const username = profile?.username || 'explorer'
  const displayName = profile?.display_name || profile?.name || username

  const userInitial = (displayName || 'E').charAt(0).toUpperCase()

  return (
    <section className="bg-white rounded-3xl border border-[#1A1816]/10 shadow-sm overflow-hidden mb-6 relative transition-all duration-200">
      {/* ─── 1. HEADER BANNER ─── */}
      <div className="h-36 sm:h-48 md:h-56 w-full relative bg-gradient-to-r from-[#DDE7ED] via-[#EDF3F7] to-[#E3ECF1] overflow-hidden border-b border-[#1A1816]/10">
        {bannerUrl ? (
          <img
            src={bannerUrl}
            alt="Profile banner"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-r from-amber-100 via-rose-100 to-teal-100 flex items-center justify-center text-[#1A1816]/40 font-black text-xl sm:text-2xl select-none tracking-widest uppercase font-brand">
            Ghumakkad Camera Roll
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />

        {/* Vintage Film Badge / Sticker (from Shotzi) */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 bg-white/95 backdrop-blur-md border border-[#1A1816]/15 rounded-full px-3 py-1 shadow-2xs flex items-center gap-1.5 select-none pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#1A1816]">
            {profile?.tier || 'Explorer Roll'}
          </span>
        </div>
      </div>

      {/* ─── 2. MAIN PROFILE INFO ─── */}
      <div className="px-5 sm:px-8 pb-6 relative space-y-4">
        {/* Top Info Row: Overlapping Avatar + Name & Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
          <div className="flex items-start sm:items-end gap-4">
            {/* Avatar overlapping banner */}
            <div className="-mt-12 sm:-mt-16 h-20 w-20 sm:h-28 sm:w-28 rounded-2xl bg-[#1A1816] text-[#FDF0D5] border-4 border-white shadow-md flex items-center justify-center text-2xl sm:text-4xl font-black shrink-0 overflow-hidden">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{userInitial}</span>
              )}
            </div>

            {/* Name, Username & Online status */}
            <div className="pt-2 sm:pt-0 space-y-1 min-w-0 sm:pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-brand font-black text-[#1A1816] tracking-tight">
                  {displayName}
                </h1>
                <span className="w-4 h-4 rounded-full bg-[#1D9BF0] text-white text-[10px] flex items-center justify-center font-bold">
                  ✓
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#10B981] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  online
                </span>
              </div>
              <p className="text-xs font-mono font-medium text-stone-500">
                @{username}
              </p>
            </div>
          </div>

          {/* Action Buttons (Edit Profile if own, Follow + Message if other) */}
          <div className="flex items-center gap-2 self-start sm:self-end pt-2 sm:pt-0">
            {isOwn ? (
              <button
                type="button"
                onClick={onEditClick}
                className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold shadow-xs hover:scale-102 active:scale-98 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {/* Follow Button */}
                <button
                  type="button"
                  onClick={onFollow}
                  className={`px-4 sm:px-5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                    isFollowing
                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300'
                      : 'bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5]'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Follow</span>
                    </>
                  )}
                </button>

                {/* Message / Chat Button */}
                <button
                  type="button"
                  onClick={() => navigate('/trip/GHUM-7K9A')}
                  className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-800 text-xs font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer"
                  title="Message Explorer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Message</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bio Quote Card (Shotzi Diary Quote Style) */}
        {profile?.bio && (
          <div className="inline-flex items-start gap-2 bg-[#FAF7F0] border border-[#1A1816]/10 rounded-2xl px-4 py-2.5 max-w-2xl">
            <span className="text-base select-none">💭</span>
            <p className="text-xs sm:text-sm text-stone-700 font-medium leading-relaxed whitespace-pre-line">
              {profile.bio}
            </p>
          </div>
        )}

        {/* ─── 3. STATS STRIP ─── */}
        <div className="pt-3 border-t border-stone-100 text-xs">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full sm:w-auto sm:flex sm:items-center">
            {/* Followers Pill */}
            <div
              onClick={() => navigate(`/profile/followers?user=${encodeURIComponent(username)}`)}
              className="cursor-pointer flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-white shadow-2xs hover:bg-[#FDF0D5]/70 active:scale-98 transition-all"
            >
              <Users className="w-3.5 h-3.5 text-stone-500 hidden sm:block shrink-0" />
              <span className="font-bold text-xs sm:text-sm text-[#1A1816]">
                {followerCount || 0}
              </span>
              <span className="text-[11px] text-stone-500 font-medium">followers</span>
            </div>

            {/* Following Pill */}
            <div
              onClick={() => navigate(`/profile/following?user=${encodeURIComponent(username)}`)}
              className="cursor-pointer flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-white shadow-2xs hover:bg-[#FDF0D5]/70 active:scale-98 transition-all"
            >
              <Zap className="w-3.5 h-3.5 text-stone-500 hidden sm:block shrink-0" />
              <span className="font-bold text-xs sm:text-sm text-[#1A1816]">
                {followingCount || 0}
              </span>
              <span className="text-[11px] text-stone-500 font-medium">following</span>
            </div>

            {/* Shots / Moments Pill */}
            <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-white shadow-2xs">
              <Camera className="w-3.5 h-3.5 text-stone-500 hidden sm:block shrink-0" />
              <span className="font-bold text-xs sm:text-sm text-[#1A1816]">
                {postsCount || 0}
              </span>
              <span className="text-[11px] text-stone-500 font-medium">shots</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
