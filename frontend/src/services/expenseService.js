// Unified Expense Splitter & Settlement Service
// Supports full backend REST + Socket.IO sync for DB trips and cents-accurate local engine for demo trips

import { getCsrfToken } from '../utils/csrfToken.js';

const BACKEND_URL = import.meta.env?.VITE_BACKEND_URL || 'http://localhost:5000';

const toCents = (value) => Math.round(Number(value || 0) * 100);

const getAuthHeaders = async (includeCsrf = true) => {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  try {
    if (!includeCsrf || token) return headers;
    const csrfToken = await getCsrfToken(`${BACKEND_URL}/api/auth/csrf-token`);
    if (csrfToken) headers['x-csrf-token'] = csrfToken;
  } catch {}
  return headers;
};

const emitExpenseSync = (tripKey, detail = {}) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ghummakad-expense-update', { detail: { tripKey, ...detail } }));
    try {
      localStorage.setItem(`ghummakad_expense_sync_${tripKey}`, String(Date.now()));
    } catch {}
  }
};

// Pure cents-accurate balance & simplified debt calculator (mirrors backend getTripBalances)
export const computeLocalTripFinancials = (members = [], expenses = [], settlements = []) => {
  const normalizedMembers = members.map((m, idx) => ({
    userId: m.userId ?? m.id ?? idx + 1,
    name: m.name || `Member ${idx + 1}`,
    email: m.email || null,
  }));

  const findMember = (identifier) => {
    if (identifier === null || identifier === undefined) return null;
    if (typeof identifier === 'object') {
      return normalizedMembers.find(
        (m) => String(m.userId) === String(identifier.id ?? identifier.userId) || m.name === identifier.name
      );
    }
    return normalizedMembers.find(
      (m) => String(m.userId) === String(identifier) || m.name === identifier
    );
  };

  const totals = new Map(
    normalizedMembers.map((m) => [
      String(m.userId),
      {
        userId: m.userId,
        name: m.name,
        email: m.email,
        totalPaidCents: 0,
        totalOwedCents: 0,
        balanceCents: 0,
      },
    ])
  );

  for (const exp of expenses) {
    const payerMember = findMember(exp.paidBy);
    const amountCents = toCents(exp.amount);
    if (payerMember && totals.has(String(payerMember.userId))) {
      totals.get(String(payerMember.userId)).totalPaidCents += amountCents;
    }

    if (Array.isArray(exp.participants) && exp.participants.length > 0) {
      for (const share of exp.participants) {
        const participant = findMember(share.userId ?? share.id ?? share.name ?? share);
        if (participant && totals.has(String(participant.userId))) {
          totals.get(String(participant.userId)).totalOwedCents += toCents(share.shareAmount ?? share.amount ?? 0);
        }
      }
    } else if (normalizedMembers.length > 0) {
      // Legacy equal split across all crew members
      const baseShare = Math.floor(amountCents / normalizedMembers.length);
      const extraCents = amountCents % normalizedMembers.length;
      normalizedMembers.forEach((m, index) => {
        const entry = totals.get(String(m.userId));
        if (entry) entry.totalOwedCents += baseShare + (index < extraCents ? 1 : 0);
      });
    }
  }

  for (const entry of totals.values()) {
    entry.balanceCents = entry.totalPaidCents - entry.totalOwedCents;
  }

  for (const s of settlements) {
    if (s.status !== 'completed') continue;
    const payer = findMember(s.payer?.id ?? s.payerId);
    const receiver = findMember(s.receiver?.id ?? s.receiverId);
    if (!payer || !receiver) continue;
    const amount = toCents(s.amount);
    const pEntry = totals.get(String(payer.userId));
    const rEntry = totals.get(String(receiver.userId));
    if (pEntry) pEntry.balanceCents += amount;
    if (rEntry) rEntry.balanceCents -= amount;
  }

  const balances = [...totals.values()].map((e) => ({
    userId: e.userId,
    name: e.name,
    email: e.email,
    totalPaid: e.totalPaidCents / 100,
    totalOwed: e.totalOwedCents / 100,
    balance: e.balanceCents / 100,
  }));

  // Account for pending settlements so we don't suggest paying the same debt twice
  const available = new Map(
    [...totals.values()].map((e) => [
      String(e.userId),
      { userId: e.userId, name: e.name, amount: e.balanceCents },
    ])
  );
  for (const s of settlements) {
    if (s.status !== 'pending') continue;
    const payer = findMember(s.payer?.id ?? s.payerId);
    const receiver = findMember(s.receiver?.id ?? s.receiverId);
    if (!payer || !receiver) continue;
    const amount = toCents(s.amount);
    const pAvail = available.get(String(payer.userId));
    const rAvail = available.get(String(receiver.userId));
    if (pAvail) pAvail.amount += amount;
    if (rAvail) rAvail.amount -= amount;
  }

  const debtors = [...available.values()]
    .filter((b) => b.amount < 0)
    .map((b) => ({ ...b, amount: -b.amount }));
  const creditors = [...available.values()]
    .filter((b) => b.amount > 0)
    .map((b) => ({ ...b, amount: b.amount }));

  const suggestedSettlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amtCents = Math.min(debtor.amount, creditor.amount);
    const amt = amtCents / 100;
    suggestedSettlements.push({
      from: debtor.userId,
      fromName: debtor.name,
      to: creditor.userId,
      toName: creditor.name,
      payer: { id: debtor.userId, name: debtor.name },
      receiver: { id: creditor.userId, name: creditor.name },
      amount: amt,
    });
    debtor.amount -= amtCents;
    creditor.amount -= amtCents;
    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return { balances, suggestedSettlements };
};

export const isNumericTripId = (trip) => {
  const id = trip?.id;
  return Number.isInteger(Number(id)) && Number(id) > 0;
};

export const expenseService = {
  // Fetch all expense data (expenses, balances, suggestedSettlements, settlements) from backend if available
  fetchAllFromBackend: async (tripId) => {
    if (!Number.isInteger(Number(tripId)) || Number(tripId) <= 0) return null;
    try {
      const headers = await getAuthHeaders(false);
      const [expRes, balRes, setRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/expense/get-expenses/${tripId}`, { headers, credentials: 'include' }),
        fetch(`${BACKEND_URL}/api/expense/get-balances/${tripId}`, { headers, credentials: 'include' }),
        fetch(`${BACKEND_URL}/api/expense/get-settlements/${tripId}`, { headers, credentials: 'include' }),
      ]);
      if (!expRes.ok || !balRes.ok || !setRes.ok) return null;
      const [expData, balData, setData] = await Promise.all([expRes.json(), balRes.json(), setRes.json()]);
      return {
        expenses: expData.expenses || [],
        balances: balData.balances || [],
        suggestedSettlements: balData.suggestedSettlements || [],
        settlements: setData.settlements || [],
      };
    } catch {
      return null;
    }
  },

  addExpenseBackend: async (tripId, payload) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BACKEND_URL}/api/expense/add-expense/${tripId}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || 'Failed to add expense');
    emitExpenseSync(tripId, { kind: 'expense' });
    return data;
  },

  deleteExpenseBackend: async (tripId, expenseId) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BACKEND_URL}/api/expense/delete-expense/${expenseId}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || 'Failed to delete expense');
    emitExpenseSync(tripId, { kind: 'expense' });
    return data;
  },

  requestSettlementBackend: async (tripId, { payerId, receiverId, amount }) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BACKEND_URL}/api/expense/settle/${tripId}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...(payerId ? { payerId: Number(payerId) } : {}),
        receiverId: Number(receiverId),
        amount: Number(amount),
      }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || 'Failed to request settlement');
    emitExpenseSync(tripId, { kind: 'settlement' });
    return data;
  },

  respondSettlementBackend: async (tripId, settlementId, accept) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`${BACKEND_URL}/api/expense/settlements/${settlementId}/respond`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ accept: Boolean(accept), action: accept ? 'accept' : 'reject' }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || 'Failed to respond to settlement');
    emitExpenseSync(tripId, { kind: 'settlement' });
    return data;
  },
};
