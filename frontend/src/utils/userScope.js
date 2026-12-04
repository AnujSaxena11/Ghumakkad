// User-Scoped Persistence Helper
// Ensures every user's trips, requests, bookshelf, and calendar are strictly linked to their userId & email

export function getActiveUser() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const saved = localStorage.getItem('ghummakad_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export function getUserScopeKey(user = null) {
  const u = user || getActiveUser();
  if (!u) return 'guest';
  if (u.id !== undefined && u.id !== null && String(u.id).trim() !== '') {
    return `uid_${String(u.id).trim()}`;
  }
  if (u.email) {
    return `email_${String(u.email).toLowerCase().trim()}`;
  }
  if (u.name) {
    return `name_${String(u.name).toLowerCase().trim().replace(/\s+/g, '_')}`;
  }
  return 'guest';
}

export function scopedKey(baseKey, user = null) {
  return `${baseKey}__${getUserScopeKey(user)}`;
}

// Identifies the primary demo seed account by email only (never by display name)
export function isSeedDemoUser(user = null) {
  const u = user || getActiveUser();
  if (!u) return false;
  const email = (u.email || '').toLowerCase().trim();
  return email === 'codeguy2024@gmail.com' || email === 'apoorv@example.com';
}
