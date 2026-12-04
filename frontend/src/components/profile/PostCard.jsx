import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MessageCircle, Trash2, Camera, MapPin } from 'lucide-react'
import useConfirmDialog from '../../hooks/useConfirmDialog'

export default function PostCard({
  post,
  currentUser,
  onLike,
  onDelete,
}) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [isLikingAnim, setIsLikingAnim] = useState(false)
  const { confirm, confirmationDialog } = useConfirmDialog()

  const isOwner = currentUser && (currentUser.id === post.user_id || currentUser.username === post.profile_username)
  const currentUserId = currentUser?.id || 'user-apoorv'
  const isLiked = Array.isArray(post.likes) && post.likes.includes(currentUserId)
  const likeCount = Array.isArray(post.likes) ? post.likes.length : 0

  const handleLikeClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsLikingAnim(true)
    setTimeout(() => setIsLikingAnim(false), 350)
    if (onLike) onLike(post.id)
  }

  const handleDeleteClick = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (await confirm({ title: 'Delete this post?', message: 'This post will be permanently removed from your camera roll.', confirmLabel: 'Delete post' })) {
      if (onDelete) onDelete(post.id)
    }
  }

  return (
    <article className="group relative bg-white border border-[#1A1816]/10 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 shadow-2xs hover:shadow-md hover:-translate-y-1">
      {/* ─── IMAGE CONTAINER ─── */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
        {!imgLoaded && (
          <div className="absolute inset-0 bg-stone-200 animate-pulse flex items-center justify-center">
            <Camera className="w-8 h-8 text-stone-400 stroke-[1.5]" />
          </div>
        )}

        <img
          src={post.image_url}
          alt={post.caption || 'Expedition shot'}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Gradient vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

        {/* Creator tag badge */}
        <Link
          to={`/u/${encodeURIComponent(post.profile_username || 'explorer')}`}
          className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-md border border-[#1A1816]/15 text-[10.5px] font-bold text-[#1A1816] shadow-2xs hover:bg-[#FDF0D5] transition-all z-10"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          <span>@{post.profile_username || 'explorer'}</span>
        </Link>

        {/* Trip tag badge if available */}
        {post.trip_code && (
          <Link
            to={`/trip/${encodeURIComponent(post.trip_code)}`}
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C1121F] text-[#FDF0D5] text-[9.5px] font-mono font-bold shadow-2xs z-10 hover:bg-[#9E1B32]"
          >
            <MapPin className="w-2.5 h-2.5" />
            <span>#{post.trip_code}</span>
          </Link>
        )}
      </div>

      {/* ─── CARD DETAILS & CAPTION ─── */}
      <div className="p-3 flex flex-col justify-between flex-1 gap-2">
        {post.caption && (
          <p className="text-xs text-[#1A1816] font-medium line-clamp-2 leading-relaxed">
            {post.caption}
          </p>
        )}

        {/* Footer interactions */}
        <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
          <div className="flex items-center gap-2">
            {/* Like button */}
            <button
              type="button"
              onClick={handleLikeClick}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                isLiked
                  ? 'bg-rose-50 text-[#C1121F] border border-rose-200'
                  : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isLiked ? 'fill-[#C1121F] text-[#C1121F]' : 'text-stone-600'
                } ${isLikingAnim ? 'scale-125' : 'scale-100'}`}
              />
              <span className="font-mono text-[11px]">{likeCount}</span>
            </button>

            {/* Trip details link */}
            {post.trip_code && (
              <Link
                to={`/trip/${encodeURIComponent(post.trip_code)}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-stone-600 hover:text-stone-900 bg-stone-50 hover:bg-stone-100 border border-stone-200 text-xs font-medium"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span className="font-mono text-[11px]">{post.comment_count || 0}</span>
              </Link>
            )}
          </div>

          {/* Delete action if owner */}
          {isOwner && (
            <button
              type="button"
              onClick={handleDeleteClick}
              className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Delete moment"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      {confirmationDialog}
    </article>
  )
}
