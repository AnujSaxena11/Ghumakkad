import React from 'react'
import { Camera } from 'lucide-react'
import PostCard from './PostCard'

export default function PostGrid({
  posts = [],
  currentUser,
  onLikePost,
  onDeletePost,
  emptyMessage = 'No moments posted yet.',
}) {
  if (!posts || posts.length === 0) {
    return (
      <div className="py-14 text-center rounded-3xl bg-white border border-[#1A1816]/10 p-8 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-stone-100 border border-stone-200 text-stone-400 flex items-center justify-center mx-auto">
          <Camera className="w-6 h-6 stroke-[1.5]" />
        </div>
        <h3 className="font-brand font-bold text-base text-[#1A1816]">
          {emptyMessage}
        </h3>
        <p className="text-xs text-stone-500 max-w-sm mx-auto">
          Capture and publish photographs from your high-altitude routes, living root bridges, and campfire evenings.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUser={currentUser}
          onLike={onLikePost}
          onDelete={onDeletePost}
        />
      ))}
    </div>
  )
}
