// Community & Public Trips API Service
// Encapsulates REST API calls to backend (/api/trip/*, /api/request/*)
// Implements the critical date-overlap business rule and robust reactive local store synchronization.

import { requestService as requestStore } from './requestService.js';
import { scopedKey, getActiveUser } from '../utils/userScope.js';

const TRIP_COUNT_DELTAS_KEY = 'ghummakad_trip_count_deltas';

export function getUserLeftTripCodes(user = null) {
  try {
    const raw = localStorage.getItem(scopedKey('ghummakad_left_trips', user));
    return new Set(Array.isArray(JSON.parse(raw || '[]')) ? JSON.parse(raw || '[]').map(normalizeTripCode) : []);
  } catch {
    return new Set();
  }
}

export function markTripLeftForUser(tripCode, user = null) {
  const code = normalizeTripCode(tripCode);
  if (!code || typeof localStorage === 'undefined') return;
  try {
    const set = getUserLeftTripCodes(user);
    set.add(code);
    localStorage.setItem(scopedKey('ghummakad_left_trips', user), JSON.stringify([...set]));
  } catch { }
}

export function unmarkTripLeftForUser(tripCode, user = null) {
  const code = normalizeTripCode(tripCode);
  if (!code || typeof localStorage === 'undefined') return;
  try {
    const set = getUserLeftTripCodes(user);
    if (set.delete(code)) {
      localStorage.setItem(scopedKey('ghummakad_left_trips', user), JSON.stringify([...set]));
    }
  } catch { }
}

export function getTripCountDeltas() {
  try {
    return JSON.parse(localStorage.getItem(TRIP_COUNT_DELTAS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function adjustTripMemberCount(tripCode, delta) {
  const code = normalizeTripCode(tripCode);
  if (!code || typeof localStorage === 'undefined') return;
  try {
    const deltas = getTripCountDeltas();
    deltas[code] = (Number(deltas[code]) || 0) + Number(delta || 0);
    localStorage.setItem(TRIP_COUNT_DELTAS_KEY, JSON.stringify(deltas));
  } catch { }
}

export function applyTripCountDelta(trip, isFromBackend = false) {
  if (!trip || isFromBackend) return trip;
  const code = normalizeTripCode(trip);
  const deltas = getTripCountDeltas();
  const delta = Number(deltas[code]) || 0;
  if (delta === 0) return trip;

  const maxPeople = Number(trip.maxPeople) || 6;
  const baseMembers = Number(trip.memberCount ?? (Array.isArray(trip.members) ? trip.members.length : 4));
  const updatedCount = Math.max(1, Math.min(maxPeople, baseMembers + delta));
  const spotsLeft = Math.max(0, maxPeople - updatedCount);

  return {
    ...trip,
    memberCount: updatedCount,
    spotsLeft,
    spotsRemaining: spotsLeft,
  };
}

import { getCsrfToken as getCachedCsrfToken } from '../utils/csrfToken.js';
import { verifyOrRefreshSession } from '../utils/authSession.js';

const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'http://localhost:5000/api';

/**
 * Fetch CSRF Token from backend
 */
export async function getCsrfToken() {
  if (localStorage.getItem('ghummakad_token')) return '';
  return getCachedCsrfToken(`${BASE_URL}/auth/csrf-token`);
}

async function fetchWithSessionRefresh(url) {
  const token = localStorage.getItem('ghummakad_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  let response = await fetch(url, {
    headers,
    credentials: 'include',
  });
  if (response.status !== 401) return response;

  const session = await verifyOrRefreshSession();
  const refreshedToken = localStorage.getItem('ghummakad_token');
  if (!session.authenticated) return response;

  response = await fetch(url, {
    headers: refreshedToken ? { Authorization: `Bearer ${refreshedToken}` } : {},
    credentials: 'include',
  });
  return response;
}

function toLocalMidnight(raw) {
  if (!raw) return null;
  if (raw instanceof Date) {
    return isNaN(raw) ? null : new Date(raw.getFullYear(), raw.getMonth(), raw.getDate());
  }
  const str = String(raw).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }
  const parsed = new Date(str);
  return isNaN(parsed) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function extractDurationDays(trip) {
  if (!trip) return null;
  if (typeof trip.durationDays === 'number' && trip.durationDays > 0) return trip.durationDays;
  const durStr = String(trip.duration || '');
  const m = durStr.match(/(\d+)\s*days?/i);
  if (m) return Math.max(1, parseInt(m[1], 10));
  return null;
}

/**
 * Parse date string or { startDate, endDate } into local-midnight Date objects
 * Handles '18 May – 24 May 2025', '16 Dec 2026 – 7 Days', ISO '2025-05-18', etc.
 */
export function parseTripDates(trip) {
  if (!trip) return null;

  // 1. Direct ISO/date fields
  if (trip.startDate) {
    const s = toLocalMidnight(trip.startDate);
    if (s) {
      if (trip.endDate) {
        const e = toLocalMidnight(trip.endDate);
        if (e && e >= s) {
          return { start: s, end: e, isValid: true };
        }
      }
      const days = extractDurationDays(trip);
      if (days) {
        const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + days - 1);
        return { start: s, end: e, isValid: true };
      }
    }
  }

  // 2. Parse formatted string (e.g., '18 May – 24 May 2025' or '16 Dec 2026 – 7 Days')
  const dateStr = trip.dates || trip.travelDates || '';
  if (dateStr && typeof dateStr === 'string') {
    const parts = dateStr.split(/[–—-]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const yearMatch = parts[1].match(/\d{4}/) || parts[0].match(/\d{4}/);
      const year = yearMatch ? yearMatch[0] : new Date().getFullYear().toString();

      let startStr = parts[0];
      if (!startStr.match(/\d{4}/)) {
        startStr = `${startStr} ${year}`;
      }

      const start = toLocalMidnight(startStr);
      if (start) {
        const daysMatch = parts[1].match(/^(\d+)\s*days?$/i);
        if (daysMatch) {
          const days = Math.max(1, parseInt(daysMatch[1], 10));
          const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days - 1);
          return { start, end, isValid: true };
        }

        let endStr = parts[1];
        if (!endStr.match(/\d{4}/)) {
          endStr = `${endStr} ${year}`;
        }
        const end = toLocalMidnight(endStr);
        if (end && end >= start) {
          return { start, end, isValid: true };
        }
      }
    }
  }

  // 3. Fallback: departureDate + duration
  if (trip.departureDate) {
    const s = toLocalMidnight(trip.departureDate);
    if (s) {
      const days = extractDurationDays(trip) || 1;
      const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + days - 1);
      return { start: s, end: e, isValid: true };
    }
  }

  return null;
}

/**
 * Returns true if the trip's start date is today or in the past (already started).
 * Once started, the crew is final and no new members can be added.
 */
export function hasTripStarted(trip) {
  if (!trip) return false;
  const parsed = parseTripDates(trip);
  if (!parsed || !parsed.isValid) return false;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return parsed.start <= todayMidnight;
}

/**
 * CRITICAL BUSINESS RULE: DATE OVERLAP CHECK
 * Condition for date-only trips:
 *   existing_start <= new_end AND new_start <= existing_end
 *
 * A user must NEVER be an accepted participant in two trips whose date ranges overlap.
 * This treats trips with a shared calendar date as overlapping.
 */
export function checkDateOverlap(candidateTrip, acceptedTrips = []) {
  if (!candidateTrip || !Array.isArray(acceptedTrips) || acceptedTrips.length === 0) {
    return { hasOverlap: false, conflictingTrip: null, message: '' };
  }

  const candDates = parseTripDates(candidateTrip);
  if (!candDates || !candDates.isValid) {
    return { hasOverlap: false, conflictingTrip: null, message: '' };
  }

  for (const existing of acceptedTrips) {
    // Skip comparing a trip with itself
    const candCode = (candidateTrip.code || candidateTrip.id || '').toUpperCase();
    const exCode = (existing.code || existing.id || '').toUpperCase();
    if (candCode && exCode && candCode === exCode) continue;

    const exDates = parseTripDates(existing);
    if (!exDates || !exDates.isValid) continue;

    // Overlap condition: existing_start <= candidate_end AND candidate_start <= existing_end
    const isOverlapping = exDates.start <= candDates.end && candDates.start <= exDates.end;

    if (isOverlapping) {
      const conflictTitle = existing.title || existing.name || 'Confirmed Expedition';
      const conflictDates = existing.dates || `${existing.startDate} to ${existing.endDate}`;
      return {
        hasOverlap: true,
        conflictingTrip: existing,
        message: `Date Conflict: You are already confirmed on “${conflictTitle}” (${conflictDates}). Ghumakkad prohibits overlapping trip commitments.`,
      };
    }
  }

  return { hasOverlap: false, conflictingTrip: null, message: '' };
}

/**
 * Check if user has a pending request on overlapping dates (shows advisory warning)
 */
export function checkPendingOverlap(candidateTrip, pendingRequests = []) {
  if (!candidateTrip || !Array.isArray(pendingRequests) || pendingRequests.length === 0) {
    return { hasPendingOverlap: false, conflictingRequest: null };
  }

  const candDates = parseTripDates(candidateTrip);
  if (!candDates || !candDates.isValid) {
    return { hasPendingOverlap: false, conflictingRequest: null };
  }

  for (const req of pendingRequests) {
    if (req.status !== 'pending') continue;
    const reqDates = parseTripDates(req);
    if (!reqDates || !reqDates.isValid) continue;

    if (reqDates.start <= candDates.end && candDates.start <= reqDates.end) {
      return {
        hasPendingOverlap: true,
        conflictingRequest: req,
        message: `Heads up: You already have a pending join request for “${req.tripTitle || req.title || 'another trip'}” during these dates. If both are accepted, the backend will reject the second.`,
      };
    }
  }

  return { hasPendingOverlap: false, conflictingRequest: null };
}

const LEGACY_CODE_ALIASES = {
  'GHUM-KGL8': 'KGL-5N82',
  'GHUM-MEG4': 'MEGH-3B91',
  'GHUM-JAI6': 'RAJ-8J34',
  'GHUM-LAD9': 'LADK-4Q19',
  'GHUM-KER5': 'KER-9L21',
};

/**
 * Normalize trip identifier / code for consistent deduplication
 */
export function normalizeTripCode(tripOrCode) {
  if (!tripOrCode) return '';
  const raw =
    typeof tripOrCode === 'string' || typeof tripOrCode === 'number'
      ? String(tripOrCode)
      : String(tripOrCode.code || tripOrCode.tripCode || tripOrCode.id || '');
  const upper = raw.toUpperCase().trim();
  const aliased = LEGACY_CODE_ALIASES[upper] || upper;
  const compact = aliased.replace(/[^A-Z0-9]/g, '');
  if (compact.length === 7) {
    return `${compact.slice(0, 3)}0${compact.slice(3)}`;
  }
  return compact || aliased;
}

/**
 * Determine if the current user is the Host / Creator of a given trip
 */
export function isUserHostOfTrip(trip, currentUser) {
  if (!trip || !currentUser) return false;

  const userId = currentUser.id !== undefined && currentUser.id !== null ? String(currentUser.id) : null;
  const userEmail = (currentUser.email || '').toLowerCase().trim();

  if (userId && trip.ownerId !== undefined && trip.ownerId !== null) {
    return String(trip.ownerId) === userId;
  }
  const knownOwnerEmail = (trip.ownerEmail || trip.organizerEmail || trip.hostEmail || '').toLowerCase().trim();
  if (userEmail && knownOwnerEmail) {
    return knownOwnerEmail === userEmail;
  }
  if (trip.userRole === 'Admin') return true;
  if (trip.isCreator === true && (!trip.ownerEmail || trip.ownerEmail.toLowerCase().trim() === userEmail)) {
    return true;
  }

  return false;
}

/**
 * Determine if a trip must be excluded from Public Available Trips for this user
 * (True if user is Host/Creator OR has already successfully joined)
 */
export function isTripExcludedFromPublic(
  trip,
  currentUser,
  joinedTrips = [],
  createdTrips = [],
  sentRequests = []
) {
  if (!trip) return true;
  if (hasTripStarted(trip)) return true;
  const code = normalizeTripCode(trip);

  // 1. User is Host / Creator
  if (isUserHostOfTrip(trip, currentUser)) return true;
  if (code && createdTrips.some((c) => normalizeTripCode(c) === code)) return true;

  // 2. User has already successfully joined
  if (code && joinedTrips.some((j) => normalizeTripCode(j) === code)) return true;
  if (
    code &&
    sentRequests.some(
      (r) => r.status === 'accepted' && normalizeTripCode(r.tripCode || r.code) === code
    )
  ) {
    return true;
  }
  if (code && typeof localStorage !== 'undefined') {
    try {
      if (localStorage.getItem(scopedKey(`ghummakad_join_status_${code}`, currentUser)) === 'accepted') {
        return true;
      }
    } catch { }
  }

  return false;
}

export function getPrivateTripCodes() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem('ghummakad_private_trip_codes') || '[]');
    return Array.isArray(raw) ? raw.map((c) => String(c).toUpperCase().trim()) : [];
  } catch {
    return [];
  }
}

export function isTripMarkedPrivate(tripOrCode) {
  if (typeof tripOrCode === 'object' && tripOrCode !== null && hasTripStarted(tripOrCode)) {
    return true;
  }
  const code = normalizeTripCode(tripOrCode);
  if (!code) return false;
  return getPrivateTripCodes().includes(code);
}

export async function setTripVisibility(trip, makePublic, currentUser = null) {
  if (!trip || typeof localStorage === 'undefined') return { ok: false, error: 'Invalid trip' };
  if (makePublic && hasTripStarted(trip)) {
    return {
      ok: false,
      isPublic: false,
      error: 'Once a trip has started, it stays private forever and cannot be made public.',
    };
  }
  const code = normalizeTripCode(trip);
  if (!code) return { ok: false, error: 'Invalid trip code' };

  // Persist to real backend database when trip has a numeric DB ID
  if (Number.isInteger(Number(trip.id))) {
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
      const token = localStorage.getItem('ghummakad_token');
      const csrfToken = await getCsrfToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const res = await fetch(`${backendUrl}/api/trip/trip/${encodeURIComponent(trip.id)}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: JSON.stringify({ isPublic: Boolean(makePublic) }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        return {
          ok: false,
          isPublic: !makePublic,
          error: errData.message || errData.error || 'Failed to update trip visibility.',
        };
      }
    } catch (err) {
      console.warn('Backend trip visibility update failed:', err);
      return { ok: false, isPublic: !makePublic, error: 'Network error updating trip visibility.' };
    }
  }

  try {
    const privateSet = new Set(getPrivateTripCodes());
    if (makePublic) privateSet.delete(code);
    else privateSet.add(code);
    localStorage.setItem('ghummakad_private_trip_codes', JSON.stringify(Array.from(privateSet)));
  } catch { }

  try {
    const comm = JSON.parse(localStorage.getItem('ghummakad_community_trips') || '[]');
    const filtered = Array.isArray(comm)
      ? comm.filter((t) => normalizeTripCode(t) !== code)
      : [];
    if (makePublic) {
      filtered.unshift({
        id: trip.id || `pub-${code.toLowerCase()}`,
        code,
        status: trip.status || 'upcoming',
        title: trip.title || 'Expedition',
        destination: trip.destination || trip.city || 'India',
        host: trip.hostName || trip.organizer || currentUser?.name || 'Host',
        hostName: trip.hostName || trip.organizer || currentUser?.name || 'Host',
        hostEmail: trip.ownerEmail || currentUser?.email || '',
        hostAvatar: (trip.hostName || currentUser?.name || 'H').charAt(0).toUpperCase(),
        dates: trip.dates || 'Upcoming',
        startDate: trip.startDate,
        endDate: trip.endDate,
        duration: trip.duration || 'Custom Trip',
        cost: trip.budget || trip.cost || '₹14,500',
        budget: trip.budget || trip.cost || '₹14,500',
        memberCount: Array.isArray(trip.members) ? trip.members.length : trip.memberCount || 1,
        maxPeople: trip.maxPeople || 6,
        spotsLeft: Math.max(0, (trip.maxPeople || 6) - (Array.isArray(trip.members) ? trip.members.length : 1)),
        spotsRemaining: Math.max(0, (trip.maxPeople || 6) - (Array.isArray(trip.members) ? trip.members.length : 1)),
        image: trip.coverImage || trip.image,
        coverImage: trip.coverImage || trip.image,
        category: trip.category || 'Adventure',
        description: trip.description || 'Community-led expedition.',
        isPublic: true,
      });
    }
    localStorage.setItem('ghummakad_community_trips', JSON.stringify(filtered));
  } catch { }

  try {
    const custom = JSON.parse(localStorage.getItem('ghummakad_custom_trips') || '{}');
    if (custom[code]) {
      custom[code].isPublic = Boolean(makePublic);
      localStorage.setItem('ghummakad_custom_trips', JSON.stringify(custom));
    }
  } catch { }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ghummakad-request-update'));
  }
  return Boolean(makePublic);
}

/** Fetch trips marked public by the backend. */
export function getStoredCommunityTrip(trip) {
  if (!trip || typeof localStorage === 'undefined') return null;

  try {
    const storedByCode = JSON.parse(localStorage.getItem('ghummakad_custom_trips') || '{}');
    const code = String(trip.code || trip.joinCode || '').toUpperCase();
    if (code && storedByCode[code]) return storedByCode[code];

    const storedTrips = JSON.parse(localStorage.getItem('ghummakad_community_trips') || '[]');
    if (!Array.isArray(storedTrips)) return null;
    return storedTrips.find((stored) =>
      (trip.id != null && String(stored.id) === String(trip.id)) ||
      (code && String(stored.code || '').toUpperCase() === code)
    ) || null;
  } catch (error) {
    console.warn('Unable to read locally saved trip details:', error);
    return null;
  }
}

export async function getPublicTrips() {
  const response = await fetchWithSessionRefresh(`${BASE_URL}/trip/public`);
  if (!response) return [];

  if (!response.ok) {
    throw new Error('Unable to load public trips. Please try again.');
  }

  const data = await response.json();
  return (Array.isArray(data.trips) ? data.trips : [])
    .filter((trip) => trip?.isPublic === true)
    .map((trip) => {
      const stored = getStoredCommunityTrip(trip);
      const publicTrip = { ...trip };
      delete publicTrip.code;
      delete publicTrip.joinCode;
      return {
        ...publicTrip,
        title: trip.title || trip.name || stored?.title || 'Untitled trip',
        startingLocation: trip.startingLocation || stored?.startingLocation || null,
        destination: trip.destination || stored?.destination || trip.title || trip.name || null,
        dates: trip.dates || `${trip.startDate || ''} – ${trip.endDate || ''}`,
        image: trip.image || trip.coverImage || stored?.image || stored?.coverImage || null,
        coverImage: trip.coverImage || trip.image || stored?.coverImage || stored?.image || null,
      };
    });
}

/**
 * Fetch individual trip details by code or ID
 */
export async function getTripDetails(tripCodeOrId) {
  if (!tripCodeOrId) return null;
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
  if (!token) return null;
  try {
    const response = await fetch(`${BASE_URL}/trip/by-code/${encodeURIComponent(tripCodeOrId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.trip || null;
  } catch {
    return null;
  }
}

/**
 * Create / publish a new public expedition
 */
export async function createPublicTrip(formData, currentUser) {
  const csrfToken = await getCsrfToken();
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  let tripCode = `GHUM-${randomSuffix}`;
  let backendTrip = null;

  const payload = {
    name: formData.title,
    desc: formData.description || 'Community organized expedition.',
    startingLocation: formData.startingLocation?.trim() || null,
    destination: formData.destination?.trim() || null,
    startDate: formData.startDate,
    endDate: formData.endDate,
    isPublic: true,
    maxPeople: Number(formData.maxPeople) || 6,
  };

  // 1. Post to backend API created by backend developer
  try {
    const res = await fetch(`${BASE_URL}/trip/create-trip`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.trip) {
        backendTrip = data.trip;
        if (data.trip.joinCode) {
          // Use the exact cryptographic joinCode generated by backend (randomBytes(3).toString("hex").toUpperCase())
          tripCode = data.trip.joinCode;
        }
      }
    }
  } catch (err) {
    console.warn('Backend create-trip skipped or unauthenticated, using local fallback:', err);
  }

  // 2. Synchronize to local persistent store for instant reactive availability
  const newExpedition = {
    id: backendTrip?.id ? String(backendTrip.id) : `trip-pub-${Date.now()}`,
    code: tripCode,
    title: formData.title,
    startingLocation: formData.startingLocation?.trim() || null,
    destination: formData.destination,
    whereTo: formData.destination,
    host: currentUser?.name || 'You (Host)',
    hostName: currentUser?.name || 'You (Host)',
    hostEmail: currentUser?.email || null,
    ownerId: currentUser?.id || null,
    ownerEmail: currentUser?.email || null,
    hostAvatar: (currentUser?.name || 'Y').charAt(0).toUpperCase(),
    startDate: formData.startDate,
    endDate: formData.endDate,
    dates: `${formData.startDate} – ${formData.endDate}`,
    duration: formData.duration || 'Custom Expedition',
    budget: formData.budget ? `₹${formData.budget}` : 'Shared Expense',
    cost: formData.budget ? `₹${formData.budget}` : 'Shared Expense',
    memberCount: 1,
    maxPeople: Number(formData.maxPeople) || 6,
    spotsLeft: Math.max(0, (Number(formData.maxPeople) || 6) - 1),
    spotsRemaining: Math.max(0, (Number(formData.maxPeople) || 6) - 1),
    badge: '★ NEW EXPEDITION',
    coverImage: formData.coverImage || null,
    category: formData.category || 'High Altitude',
    travelStyle: formData.travelStyle || 'Adventure',
    meetingPoint: formData.meetingPoint || 'Central Transit Hub',
    requirements: formData.requirements || 'Standard high-altitude fitness, warm layers & boots.',
    activities: formData.activities || ['Scenic trekking', 'Campfire briefing', 'Stargazing'],
    description: formData.description || 'Newly launched community expedition ready for explorers.',
    tagline: formData.description?.slice(0, 90) || 'Exciting community voyage.',
    isCreator: true,
    organizer: currentUser?.name || 'You',
    members: [
      {
        name: currentUser?.name || 'You',
        role: 'Lead Explorer & Host',
        avatar: (currentUser?.name || 'Y').charAt(0).toUpperCase(),
      },
    ],
  };

  try {
    const existing = JSON.parse(localStorage.getItem('ghummakad_community_trips') || '[]');
    localStorage.setItem('ghummakad_community_trips', JSON.stringify([newExpedition, ...existing]));

    const customTrips = JSON.parse(localStorage.getItem('ghummakad_custom_trips') || '{}');
    customTrips[tripCode] = newExpedition;
    localStorage.setItem('ghummakad_custom_trips', JSON.stringify(customTrips));

    window.dispatchEvent(new CustomEvent('ghummakad-request-update'));
  } catch { }

  return newExpedition;
}

/**
 * Send request to join a public trip
 */
export async function sendJoinRequest(trip, applicantMessage = '', currentUser = null) {
  if (hasTripStarted(trip)) {
    return { error: 'This trip has already started. Crew is final and no new members can join.' };
  }
  const tripCode = trip.code || trip.id;
  const tripId = Number(trip.id);
  let savedRequest = null;

  if (Number.isInteger(tripId) && tripId > 0) {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
    const csrfToken = await getCsrfToken();
    const response = await fetch(`${BASE_URL}/request/join-public/${tripId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Unable to send join request. Please try again.');
    }
    savedRequest = data.newReq;
  }

  // Reflect the successful server write in the local request list.
  const res = requestStore.sendJoinRequest({
    id: savedRequest?.id ? String(savedRequest.id) : undefined,
    tripId: trip.id,
    source: 'public',
    tripCode,
    tripTitle: trip.title,
    destination: trip.destination,
    hostId: trip.ownerId || trip.hostId,
    hostName: trip.hostName || trip.host,
    applicantName: currentUser?.name || 'Explorer',
    applicantEmail: currentUser?.email || 'test.explorer@gmail.com',
    applicantAvatar: (currentUser?.name || 'E').charAt(0).toUpperCase(),
    message:
      applicantMessage ||
      `Hi ${trip.hostName || 'Host'}! I'd love to join your expedition crew. My gear and fitness are ready!`,
    createdAt: savedRequest?.createdAt,
    status: savedRequest?.status || 'pending',
    coverImage: trip.coverImage || trip.image,
    startDate: trip.startDate,
    endDate: trip.endDate,
    dates: trip.dates,
  });

  return res;
}

export async function submitCodeJoinRequest(trip, joinCode, currentUser = null) {
  const tripId = Number(trip?.id);
  if (!Number.isInteger(tripId) || tripId < 1) {
    throw new Error('This trip is not available for code-based requests.');
  }

  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
  const csrfToken = await getCsrfToken();
  const response = await fetch(`${BASE_URL}/request/join-code/${tripId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    body: JSON.stringify({ joinCode }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error || 'Unable to submit join request.');
  }

  if (data.status === 'pending') {
    requestStore.sendJoinRequest({
      id: data.request?.id ? String(data.request.id) : undefined,
      tripId,
      source: 'code',
      tripCode: trip.code || joinCode,
      tripTitle: trip.title || trip.name,
      destination: trip.destination || trip.title || trip.name,
      hostName: trip.hostName || trip.host || 'Expedition Host',
      applicantName: currentUser?.name || 'Explorer',
      applicantEmail: currentUser?.email || '',
      applicantAvatar: (currentUser?.name || 'E').charAt(0).toUpperCase(),
      message: 'Join request sent using the trip code.',
      status: 'pending',
    });
  }

  return data;
}

/**
 * Cancel a pending join request
 */
export async function cancelJoinRequest(tripCode, requestId) {
  const request = requestStore.getSentRequests().find((item) => String(item.id) === String(requestId));
  const tripId = Number(request?.tripId || (Number.isInteger(Number(tripCode)) ? tripCode : null));
  if (!Number.isInteger(tripId) || tripId < 1) {
    throw new Error('Unable to identify the trip for this join request.');
  }
  const csrfToken = await getCsrfToken();
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
  const response = await fetch(`${BASE_URL}/request/${tripId}`, {
    method: 'DELETE',
    headers: {
      'x-csrf-token': csrfToken,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || 'Unable to cancel join request.');

  try {
    const list = requestStore.getSentRequests();
    const updated = list.map((r) => String(r.id) === String(requestId) ? { ...r, status: 'cancelled' } : r);
    requestStore.updateSentRequests(updated);
  } catch { }
}

/**
 * Accept an incoming applicant request (Host action)
 */
export async function acceptJoinRequest(tripCode, requestId, applicantUserId = null) {
  const cachedRequest = requestStore.getReceivedRequests().find((item) => String(item.id) === String(requestId));
  const tripId = Number(cachedRequest?.tripId || (Number.isInteger(Number(tripCode)) ? tripCode : null));
  const userId = Number(applicantUserId || cachedRequest?.applicantUserId || cachedRequest?.userId);
  if (!Number.isInteger(tripId) || tripId < 1 || !Number.isInteger(userId) || userId < 1) {
    return { error: 'Unable to identify the applicant and trip for this request.' };
  }

  const csrfToken = await getCsrfToken();
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
  const res = await fetch(`${BASE_URL}/request/accept/${tripId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    return { error: errData.message || errData.error || 'Cannot accept member after trip has started.' };
  }

  requestStore.updateReceivedRequests(requestStore.getReceivedRequests().map((item) =>
    String(item.id) === String(requestId) ? { ...item, status: 'accepted' } : item
  ));
  unmarkTripLeftForUser(tripCode, getActiveUser());
  adjustTripMemberCount(tripCode, 1);
  return { success: true };
}

/**
 * Leave a joined trip (available to all joined members EXCEPT the host)
 * Decrements member count, increments open spots, and makes public trip visible again.
 */
export async function leaveTrip(trip, currentUser = null) {
  const user = currentUser || getActiveUser();
  if (!trip) throw new Error('Trip not found');
  if (isUserHostOfTrip(trip, user)) {
    throw new Error('Hosts cannot leave their own trip.');
  }

  const code = normalizeTripCode(trip);
  const numericId = Number(trip.id);

  // 1. If numeric DB trip, call backend DELETE /api/trip/leave-trip/:tripId
  if (Number.isInteger(numericId) && numericId > 0) {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
    const csrfToken = await getCsrfToken();
    const headers = { 'x-csrf-token': csrfToken };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}/trip/leave-trip/${numericId}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || errData.message || 'Unable to leave trip');
    }
  }

  // 2. Remove user's accepted sent request & join status for this trip
  try {
    const sent = requestStore.getSentRequests();
    const matching = sent.filter((r) => normalizeTripCode(r.tripCode || r.code) === code);
    for (const req of matching) {
      requestStore.deleteSentRequest(req.id);
    }
  } catch { }

  try {
    localStorage.removeItem(scopedKey(`ghummakad_join_status_${code}`, user));
  } catch { }

  // 3. Remove from cached backend user trips & record left trip code for this user
  markTripLeftForUser(code, user);
  try {
    const cacheKey = scopedKey('ghummakad_backend_user_trips', user);
    const cached = JSON.parse(localStorage.getItem(cacheKey) || '[]');
    const updated = cached.filter((t) => normalizeTripCode(t) !== code);
    localStorage.setItem(cacheKey, JSON.stringify(updated));
  } catch { }

  // 4. Decrement memberCount (+1 open spot) so public community post becomes visible/joinable again
  adjustTripMemberCount(code, -1);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ghummakad-request-update'));
  }
}

/**
 * Reject an incoming applicant request (Host action)
 */
export async function rejectJoinRequest(tripCode, requestId, applicantUserId = null) {
  const request = requestStore.getReceivedRequests().find((item) => String(item.id) === String(requestId))
  const tripId = Number(request?.tripId || (Number.isInteger(Number(tripCode)) ? tripCode : null))
  const userId = Number(applicantUserId || request?.applicantUserId || request?.userId)
  if (!Number.isInteger(tripId) || tripId < 1 || !Number.isInteger(userId) || userId < 1) {
    return { error: 'Unable to identify the applicant and trip for this request.' }
  }

  const csrfToken = await getCsrfToken();
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
  const response = await fetch(`${BASE_URL}/request/reject/${tripId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    body: JSON.stringify({ userId }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { error: data.message || data.error || 'Unable to decline this request.' };

  requestStore.updateReceivedRequests(requestStore.getReceivedRequests().map((item) =>
    String(item.id) === String(requestId) ? { ...item, status: 'declined' } : item
  ));
  return { success: true };
}

/**
 * Fetch user's personal trips (hosted & joined) from PostgreSQL backend and cache per user
 */
export async function fetchUserTripsFromBackend(currentUser) {
  const user = currentUser || getActiveUser();
  if (!user) return [];
  try {
    const res = await fetchWithSessionRefresh(`${BASE_URL}/trip/trips`);
    if (!res) return [];
    if (!res.ok) return [];
    const data = await res.json();
    const rawTrips = Array.isArray(data.trips) ? data.trips : [];
    const normalized = rawTrips
      .filter((m) => m.Trip)
      .map((m) => {
        const t = m.Trip;
        const stored = getStoredCommunityTrip({
          id: t.id,
          code: t.joinCode || String(t.id),
        });
        const startingLocation = t.startingLocation || stored?.startingLocation || null;
        const destination = t.destination || stored?.destination || t.name;
        const isCreator = m.role === 'admin';
        const days =
          Number(t.totalDays) ||
          (t.startDate && t.endDate
            ? Math.max(1, Math.round((new Date(t.endDate) - new Date(t.startDate)) / 86400000) + 1)
            : null);
        const img = t.coverImage || t.image || null;
        const memberCount = Number(m.memberCount ?? t.memberCount) || 1;
        const maxPeople = Number(t.maxPeople) || 6;
        const spotsRemaining = Math.max(0, maxPeople - memberCount);
        return {
          id: String(t.id),
          code: t.joinCode || String(t.id),
          title: t.name,
          description: t.desc,
          startingLocation,
          destination,
          route: t.route || (startingLocation ? `${startingLocation} → ${destination}` : ''),
          startDate: t.startDate,
          endDate: t.endDate,
          dates: `${t.startDate} – ${t.endDate}`,
          duration: days ? `${days} ${days === 1 ? 'Day' : 'Days'}` : 'Custom Trip',
          memberCount,
          maxPeople,
          spotsRemaining,
          spotsLeft: spotsRemaining,
          isPublic: t.isPublic,
          userRole: isCreator ? 'Admin' : 'Joined',
          isCreator,
          ownerId: isCreator ? user.id : null,
          ownerEmail: isCreator ? user.email : null,
          hostName: m.hostName || t.hostName || (isCreator ? user.name : null),
          createdBy: m.hostName || t.hostName || (isCreator ? user.name : ''),
          image: img,
          coverImage: img,
        };
      });
    localStorage.setItem(scopedKey('ghummakad_backend_user_trips', user), JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('ghummakad-request-update'));
    return normalized;
  } catch {
    return [];
  }
}

function getCachedBackendUserTrips(currentUser) {
  try {
    const raw = localStorage.getItem(scopedKey('ghummakad_backend_user_trips', currentUser));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Retrieve user's joined trips (accepted memberships, excluding trips they host)
 */
export function getUserJoinedTrips(currentUser) {
  const user = currentUser || getActiveUser();
  const joined = [];
  const seen = new Set();
  const leftCodes = getUserLeftTripCodes(user);

  const addIfJoined = (trip) => {
    if (!trip) return;
    if (isUserHostOfTrip(trip, user)) return;
    const key = normalizeTripCode(trip);
    if (!key || seen.has(key) || leftCodes.has(key)) return;
    seen.add(key);
    joined.push({ ...trip, userRole: 'Joined' });
  };

  // 1. From synced PostgreSQL backend trips where role is 'member'
  const backendTrips = getCachedBackendUserTrips(user);
  const backendTripIds = new Set(backendTrips.map((trip) => String(trip.id)));
  for (const t of backendTrips) {
    if (!t.isCreator && t.userRole === 'Joined') {
      addIfJoined(t);
    }
  }

  // 2. From accepted sent requests (user-scoped in requestStore)
  const sent = requestStore.getSentRequests();
  for (const s of sent) {
    if (s.status === 'accepted') {
      if (s.tripId && backendTripIds.has(String(s.tripId))) continue;
      addIfJoined({ code: s.tripCode, title: s.tripTitle, destination: s.destination });
    }
  }

  // 3. From direct TripDetailsPage join status persistence (user-scoped)
  if (typeof localStorage !== 'undefined') {
    try {
      const prefix = 'ghummakad_join_status_';
      const suffix = `__${scopedKey('', user).replace(/^__/, '')}`;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix) && k.endsWith(suffix) && localStorage.getItem(k) === 'accepted') {
          const code = k.slice(prefix.length, k.length - suffix.length);
          const cachedTrip = backendTrips.find((trip) => normalizeTripCode(trip) === normalizeTripCode(code));
          if (cachedTrip) addIfJoined(cachedTrip);
        }
      }
    } catch { }
  }

  return joined;
}

/**
 * Retrieve user's created / hosted trips
 */
export function getUserCreatedTrips(currentUser) {
  const user = currentUser || getActiveUser();
  const created = [];
  const seen = new Set();

  const addIfHost = (trip) => {
    if (!trip) return;
    const key = normalizeTripCode(trip);
    if (!key || seen.has(key)) return;
    seen.add(key);
    created.push({ ...trip, userRole: 'Admin', isCreator: true });
  };

  // 1. From synced PostgreSQL backend trips where role is 'admin'
  const backendTrips = getCachedBackendUserTrips(user);
  for (const t of backendTrips) {
    if (t.isCreator || t.userRole === 'Admin') {
      addIfHost(t);
    }
  }
  if (backendTrips.length > 0) {
    return created;
  }

  // 2. From custom trips created in localStorage owned by this user
  try {
    const custom = JSON.parse(localStorage.getItem('ghummakad_custom_trips') || '{}');
    Object.values(custom).forEach((t) => {
      if (t && isUserHostOfTrip(t, user)) {
        addIfHost(t);
      }
    });
  } catch { }

  return created;
}

/**
 * Retrieve user's completed trips (for Bookshelf & Calendar)
 */
export function getUserCompletedTrips(currentUser) {
  const user = currentUser || getActiveUser();
  const completed = [];
  const seen = new Set();
  const today = new Date().toISOString().split('T')[0];

  const addCompleted = (t) => {
    if (!t) return;
    const key = normalizeTripCode(t);
    if (!key || seen.has(key)) return;
    seen.add(key);
    completed.push({ ...t, status: 'completed', isCompleted: true });
  };

  // 1. Any backend trips whose endDate is in the past
  const backendTrips = getCachedBackendUserTrips(user);
  for (const t of backendTrips) {
    if (t.endDate && t.endDate < today) {
      addCompleted(t);
    }
  }
  if (backendTrips.length > 0) {
    return completed;
  }

  return completed;
}
