const PROFILES_KEY = 'ghumakkad_user_profiles_v1'
const FOLLOWS_KEY = 'ghumakkad_follows_v1'
const POSTS_KEY = 'ghumakkad_posts_v1'

function readObject(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function save(key, value, eventName) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new CustomEvent(eventName))
  } catch {}
}

export const profileService = {
  getAllProfiles() {
    return Object.values(readObject(PROFILES_KEY))
  },

  getProfile(usernameOrId) {
    if (!usernameOrId) return null
    const search = String(usernameOrId).toLowerCase().trim()
    const profiles = readObject(PROFILES_KEY)
    return profiles[search] || Object.values(profiles).find((profile) => (
      [profile.id, profile.username, profile.email].some((value) => String(value || '').toLowerCase() === search)
    )) || null
  },

  isUsernameAvailable(username, currentUserId) {
    const clean = String(username || '').toLowerCase().trim()
    if (!/^[a-z0-9_-]{3,24}$/.test(clean)) {
      return { valid: false, message: 'Username must be 3–24 characters and only contain letters, numbers, underscores, or hyphens.' }
    }
    const used = Object.values(readObject(PROFILES_KEY)).some((profile) => (
      profile.id !== currentUserId && String(profile.username || '').toLowerCase() === clean
    ))
    return used ? { valid: false, message: `Username @${clean} is already in use.` } : { valid: true }
  },

  updateProfile(userId, data) {
    if (!userId) throw new Error('A user ID is required to save profile details.')
    const profiles = readObject(PROFILES_KEY)
    const existing = profiles[userId] || { id: userId, created_at: new Date().toISOString() }
    const username = String(data.username ?? existing.username ?? '').toLowerCase().trim()
    if (username && username !== existing.username) {
      const result = this.isUsernameAvailable(username, userId)
      if (!result.valid) throw new Error(result.message)
    }
    const profile = { ...existing, ...data, id: userId, username, last_active: new Date().toISOString() }
    profiles[userId] = profile
    save(PROFILES_KEY, profiles, 'ghummakad-profile-update')
    return profile
  },

  getFollowers(userId) {
    const profiles = readObject(PROFILES_KEY)
    return readArray(FOLLOWS_KEY).filter((edge) => edge.following_id === userId).map((edge) => profiles[edge.follower_id]).filter(Boolean)
  },

  getFollowing(userId) {
    const profiles = readObject(PROFILES_KEY)
    return readArray(FOLLOWS_KEY).filter((edge) => edge.follower_id === userId).map((edge) => profiles[edge.following_id]).filter(Boolean)
  },

  getFollowCounts(userId) {
    const follows = readArray(FOLLOWS_KEY)
    return {
      followers: follows.filter((edge) => edge.following_id === userId).length,
      following: follows.filter((edge) => edge.follower_id === userId).length,
    }
  },

  isFollowing(followerId, followingId) {
    return readArray(FOLLOWS_KEY).some((edge) => edge.follower_id === followerId && edge.following_id === followingId)
  },

  toggleFollow(followerId, followingId) {
    if (!followerId || !followingId || followerId === followingId) return false
    const follows = readArray(FOLLOWS_KEY)
    const index = follows.findIndex((edge) => edge.follower_id === followerId && edge.following_id === followingId)
    if (index >= 0) follows.splice(index, 1)
    else follows.push({ follower_id: followerId, following_id: followingId, created_at: new Date().toISOString() })
    save(FOLLOWS_KEY, follows, 'ghummakad-follow-update')
    return index < 0
  },

  getUserPosts(userId) {
    return userId ? readArray(POSTS_KEY).filter((post) => post.user_id === userId).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) : []
  },

  createPost({ userId, imageUrl, caption, tripCode }) {
    if (!userId || !imageUrl) return null
    const profile = readObject(PROFILES_KEY)[userId]
    const post = {
      id: `post-${Date.now()}`,
      user_id: userId,
      profile_username: profile?.username || '',
      caption: caption?.trim() || '',
      image_url: imageUrl,
      trip_code: tripCode || null,
      likes: [],
      created_at: new Date().toISOString(),
    }
    save(POSTS_KEY, [post, ...readArray(POSTS_KEY)], 'ghummakad-posts-update')
    return post
  },

  deletePost(postId, userId) {
    const posts = readArray(POSTS_KEY)
    const post = posts.find((item) => item.id === postId)
    if (!post || post.user_id !== userId) return false
    save(POSTS_KEY, posts.filter((item) => item.id !== postId), 'ghummakad-posts-update')
    return true
  },
}
