export function parseSafeDate(raw) {
  if (!raw) return new Date(NaN);
  if (raw instanceof Date) return raw;
  const str = String(raw).trim();
  if (!str) return new Date(NaN);
  if (
    /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(str) &&
    !str.endsWith('Z') &&
    !/[+-]\d{2}(:\d{2})?$/.test(str)
  ) {
    return new Date(str.includes(' ') ? str.replace(' ', 'T') + 'Z' : str + 'Z');
  }
  return new Date(str);
}

export function formatMessageTime(raw) {
  if (!raw) return '';
  const date = parseSafeDate(raw);
  if (isNaN(date.getTime())) return String(raw);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatMessageDate(raw) {
  const date = parseSafeDate(raw);
  if (isNaN(date.getTime())) return 'Earlier';

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  const formatted = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (isToday) return `Today · ${formatted}`;
  if (isYesterday) return `Yesterday · ${formatted}`;

  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatExactLastSeen(lastActive, isLivePresence = false) {
  if (isLivePresence) {
    return { text: 'Online', isOnline: true };
  }
  if (!lastActive) {
    return { text: 'Active in crew', isOnline: false };
  }

  const date = parseSafeDate(lastActive);
  if (isNaN(date.getTime())) {
    return { text: 'Offline', isOnline: false };
  }

  const diffMs = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs <= 2 * minute) {
    return { text: 'Online', isOnline: true };
  }
  if (diffMs < hour) {
    const mins = Math.max(1, Math.floor(diffMs / minute));
    return { text: `Offline · ${mins}m ago`, isOnline: false };
  }
  if (diffMs < day) {
    const hours = Math.floor(diffMs / hour);
    return { text: `Offline · ${hours}h ago`, isOnline: false };
  }
  if (diffMs < 2 * day) {
    return { text: 'Offline · yesterday', isOnline: false };
  }
  const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return { text: `Offline · ${dateStr}`, isOnline: false };
}

export function formatLastChatted(dateInput) {
  if (!dateInput) return 'No messages yet';
  const date = parseSafeDate(dateInput);
  if (isNaN(date.getTime())) return 'No messages yet';

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (isToday) return `Today at ${timeStr}`;
  if (isYesterday) return `Yesterday at ${timeStr}`;

  const isCurrentYear = date.getFullYear() === now.getFullYear();
  const dateStr = date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    ...(isCurrentYear ? {} : { year: 'numeric' }),
  });
  return `${dateStr} at ${timeStr}`;
}
