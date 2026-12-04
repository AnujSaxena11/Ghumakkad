import React from 'react'
import { Plus, Trash2, Check, X } from 'lucide-react'

export default function TripExpensesTab({
  useBackendExpenses,
  openAddExpenseModal,
  totalExpenseCost,
  expenses,
  perPersonCost,
  crewCount,
  myBalanceEntry,
  tripFinancials,
  settlements,
  expenseSubTab,
  setExpenseSubTab,
  isCurrentUserIdentity,
  handleDeleteExpense,
  handleRespondSettlement,
  handleRequestSettlement,
  showAddExpenseModal,
  setShowAddExpenseModal,
  handleAddExpenseSubmit,
  expenseFormError,
  setExpenseFormError,
  newExpense,
  setNewExpense,
  expenseCrewMembers,
  budgetPlan,
}) {
  return (
    <>
      <div className="space-y-4 animate-in fade-in duration-300">
        <div
          className="rounded-3xl p-5 sm:p-6 border shadow-sm space-y-4"
          style={{
            background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
            borderColor: 'rgba(193, 18, 31, 0.20)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1A1816]/10">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-brand font-black text-lg text-[#1A1816]">
                  Expedition Expense Splitter
                </h2>
                {useBackendExpenses && (
                  <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Live Cloud Sync
                  </span>
                )}
              </div>
              <p className="text-xs text-[#1A1816]/65 mt-0.5">
                Equal & custom splits, simplified crew debts, and verified settlement confirmations.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddExpenseModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm cursor-pointer hover:scale-105 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Add Expense</span>
            </button>
          </div>

          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 shadow-2xs">
              <p className="text-[10px] uppercase font-mono font-bold text-[#1A1816]/60">Total Expedition Cost</p>
              <p className="font-black text-xl text-[#1A1816] mt-0.5">₹{totalExpenseCost.toLocaleString()}</p>
              <p className="text-[10px] text-[#1A1816]/60 mt-0.5">{expenses.length} Logged Entries</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 shadow-2xs">
              <p className="text-[10px] uppercase font-mono font-bold text-[#1A1816]/60">Cost Per Crew Member</p>
              <p className="font-black text-xl text-[#C1121F] mt-0.5">₹{perPersonCost.toLocaleString()}</p>
              <p className="text-[10px] text-[#1A1816]/60 mt-0.5">Across {crewCount} explorers</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 shadow-2xs">
              <p className="text-[10px] uppercase font-mono font-bold text-[#1A1816]/60">Your Balance Status</p>
              <p
                className={`font-black text-xl mt-0.5 ${
                  myBalanceEntry.balance > 0
                    ? 'text-emerald-700'
                    : myBalanceEntry.balance < 0
                      ? 'text-rose-700'
                      : 'text-[#1A1816]'
                }`}
              >
                {myBalanceEntry.balance > 0
                  ? `+₹${myBalanceEntry.balance.toLocaleString()}`
                  : myBalanceEntry.balance < 0
                    ? `-₹${Math.abs(myBalanceEntry.balance).toLocaleString()}`
                    : '₹0'}
              </p>
              <p
                className={`text-[10px] font-semibold mt-0.5 ${
                  myBalanceEntry.balance > 0
                    ? 'text-emerald-800'
                    : myBalanceEntry.balance < 0
                      ? 'text-rose-800'
                      : 'text-[#1A1816]/60'
                }`}
              >
                {myBalanceEntry.balance > 0
                  ? 'You are owed by crew'
                  : myBalanceEntry.balance < 0
                    ? 'You owe to crew'
                    : 'All settled up'}
              </p>
            </div>
          </div>

          {/* Expense Sub-Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-black/5 text-xs font-bold">
            {[
              { id: 'all-expenses', label: `All Expenses (${expenses.length})` },
              { id: 'balances', label: `Balances (${tripFinancials.balances.length})` },
              {
                id: 'settle-up',
                label: `Settle Up (${
                  tripFinancials.suggestedSettlements.length +
                  settlements.filter((s) => s.status === 'pending').length
                })`,
              },
              { id: 'all-settlements', label: `History (${settlements.length})` },
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setExpenseSubTab(sub.id)}
                className={`py-2 px-3 rounded-xl transition-all cursor-pointer truncate ${
                  expenseSubTab === sub.id
                    ? 'bg-white text-[#C1121F] shadow-xs'
                    : 'text-[#1A1816]/70 hover:text-[#1A1816]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {/* SUB-TAB 1: ALL EXPENSES */}
          {expenseSubTab === 'all-expenses' && (
            <div className="space-y-2.5">
              {expenses.length === 0 ? (
                <div className="text-center py-8 rounded-2xl bg-white/70 border border-[#1A1816]/10 text-xs text-[#1A1816]/60">
                  No expenses logged yet. Click "Add Expense" to log your first group cost.
                </div>
              ) : (
                expenses.map((exp) => {
                  const canDelete = isCurrentUserIdentity(exp.paidById, exp.paidBy)
                  return (
                    <div
                      key={exp.id}
                      className="p-3.5 rounded-2xl bg-white/95 border border-[#C1121F]/12 shadow-2xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-[#1A1816]">{exp.title}</p>
                            <span
                              className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                                exp.splitType === 'custom'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {exp.splitType === 'custom' ? 'Custom Split' : 'Equal Split'}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#1A1816]/60 mt-0.5">
                            Paid by <span className="font-semibold text-[#C1121F]">{exp.paidBy}</span> • {exp.category || 'General'} • {exp.date}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right">
                            <p className="font-black text-sm text-[#1A1816]">₹{Number(exp.amount).toLocaleString()}</p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp)}
                              className="p-1.5 rounded-lg text-[#1A1816]/40 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete expense"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {Array.isArray(exp.participants) && exp.participants.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-[#1A1816]/8">
                          {exp.participants.map((p, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] px-2 py-0.5 rounded-lg bg-[#FAF2DE]/70 text-[#1A1816]/80 font-mono"
                            >
                              {p.name}: <strong className="text-[#1A1816]">₹{Number(p.shareAmount).toLocaleString()}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}

          {/* SUB-TAB 2: CREW BALANCES */}
          {expenseSubTab === 'balances' && (
            <div className="space-y-2.5">
              {tripFinancials.balances.map((bal) => (
                <div
                  key={bal.userId}
                  className="p-3.5 rounded-2xl bg-white/95 border border-[#C1121F]/12 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold flex items-center justify-center shrink-0">
                      {(bal.name || 'E').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-[#1A1816]">{bal.name}</p>
                      <p className="text-[10px] text-[#1A1816]/60 font-mono">
                        Paid: ₹{bal.totalPaid.toLocaleString()} • Share: ₹{bal.totalOwed.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block font-black text-xs px-2.5 py-1 rounded-full ${
                        bal.balance > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : bal.balance < 0
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {bal.balance > 0
                        ? `Owed +₹${bal.balance.toLocaleString()}`
                        : bal.balance < 0
                          ? `Owes -₹${Math.abs(bal.balance).toLocaleString()}`
                          : 'Settled ₹0'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SUB-TAB 3: SETTLE UP */}
          {expenseSubTab === 'settle-up' && (
            <div className="space-y-4">
              {settlements.some((s) => s.status === 'pending') && (
                <div className="space-y-2">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#C1121F]">
                    Pending Payment Confirmations
                  </h3>
                  {settlements
                    .filter((s) => s.status === 'pending')
                    .map((s) => {
                      const payerName = s.payer?.name || `User ${s.payerId}`
                      const receiverName = s.receiver?.name || `User ${s.receiverId}`
                      const isReceiver = isCurrentUserIdentity(s.receiver?.id ?? s.receiverId, receiverName)
                      return (
                        <div
                          key={s.id}
                          className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-[#1A1816]">
                              {payerName} → {receiverName}
                            </p>
                            <p className="text-[10.5px] text-amber-900 font-semibold">
                              ₹{Number(s.amount).toLocaleString()} marked as paid • Awaiting confirmation
                            </p>
                          </div>
                          {isReceiver ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleRespondSettlement(s, false)}
                                className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-[11px] cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRespondSettlement(s, true)}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shadow-2xs"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>Confirm Received</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-200 text-amber-900">
                              Awaiting Receiver
                            </span>
                          )}
                        </div>
                      )
                    })}
                </div>
              )}

              <div className="space-y-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-[#1A1816]/70">
                  Suggested Simplified Settlements
                </h3>
                {tripFinancials.suggestedSettlements.length === 0 ? (
                  <div className="text-center py-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                    All crew balances are settled! No payments required.
                  </div>
                ) : (
                  tripFinancials.suggestedSettlements.map((sug, idx) => {
                    const payerName = sug.payer?.name || sug.fromName
                    const receiverName = sug.receiver?.name || sug.toName
                    const canMarkPaid = isCurrentUserIdentity(
                      sug.receiver?.id ?? sug.to,
                      receiverName
                    )
                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-white/95 border border-[#C1121F]/15 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs"
                      >
                        <div>
                          <p className="font-bold text-[#1A1816]">
                            <span className="text-rose-700">{payerName}</span> owes{' '}
                            <span className="text-emerald-700">{receiverName}</span>
                          </p>
                          <p className="text-[11px] font-mono font-bold text-[#1A1816]/70 mt-0.5">
                            Amount: ₹{Number(sug.amount).toLocaleString()}
                          </p>
                        </div>
                        {canMarkPaid ? (
                          <button
                            type="button"
                            onClick={() => handleRequestSettlement(sug)}
                            className="px-3.5 py-1.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-[11px] cursor-pointer shadow-2xs transition-all"
                          >
                            Mark as Paid
                          </button>
                        ) : (
                          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-black/5 text-[#1A1816]/60">
                            Only {receiverName} can mark paid
                          </span>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}

          {/* SUB-TAB 4: ALL SETTLEMENTS HISTORY */}
          {expenseSubTab === 'all-settlements' && (
            <div className="space-y-2">
              {settlements.length === 0 ? (
                <div className="text-center py-8 rounded-2xl bg-white/70 border border-[#1A1816]/10 text-xs text-[#1A1816]/60">
                  No settlement transactions recorded yet.
                </div>
              ) : (
                settlements.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-2xl bg-white/95 border border-[#C1121F]/12 flex items-center justify-between text-xs shadow-2xs"
                  >
                    <div>
                      <p className="font-bold text-[#1A1816]">
                        {s.payer?.name || `User ${s.payerId}`} → {s.receiver?.name || `User ${s.receiverId}`}
                      </p>
                      <p className="text-[10px] text-[#1A1816]/60 font-mono mt-0.5">
                        ₹{Number(s.amount).toLocaleString()} •{' '}
                        {new Date(s.clearedAt || s.confirmedAt || s.date || s.createdAt || Date.now()).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                        s.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : s.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL: ADD EXPENSE */}
      {showAddExpenseModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setShowAddExpenseModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-5 border shadow-2xl relative"
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF2E3 100%)',
              borderColor: 'rgba(193, 18, 31, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10 mb-3">
              <h3 className="font-brand font-black text-sm text-[#1A1816]">Add Group Expense</h3>
              <button
                type="button"
                onClick={() => setShowAddExpenseModal(false)}
                className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center cursor-pointer text-[#1A1816]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-3 text-xs">
              {expenseFormError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold">
                  {expenseFormError}
                </div>
              )}

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Expense Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Campsite Firewood & Rations"
                  value={newExpense.title}
                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1A1816] mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="e.g. 2500"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1A1816] mb-1">Category</label>
                  <input
                    type="text"
                    placeholder="e.g. Transport, Food, Gear..."
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                  />
                </div>
              </div>

              {!useBackendExpenses && (
                <div>
                  <label className="block font-bold text-[#1A1816] mb-1">Paid By</label>
                  <select
                    value={newExpense.paidBy}
                    onChange={(e) => setNewExpense({ ...newExpense, paidBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                  >
                    {expenseCrewMembers.map((m) => (
                      <option key={m.userId} value={m.name}>
                        {m.name} {m.isSelf ? '(You)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Split Type</label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/5">
                  {['equal', 'custom'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setExpenseFormError('')
                        setNewExpense({ ...newExpense, splitType: mode })
                      }}
                      className={`py-1.5 rounded-lg font-bold capitalize transition-all cursor-pointer ${
                        newExpense.splitType === mode
                          ? 'bg-white text-[#C1121F] shadow-xs'
                          : 'text-[#1A1816]/70 hover:text-[#1A1816]'
                      }`}
                    >
                      {mode} Split
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[#1A1816]">
                    {newExpense.splitType === 'equal' ? 'Split Between Crew' : 'Custom Amounts (₹)'}
                  </label>
                  {newExpense.splitType === 'equal' && newExpense.amount && newExpense.participants.length > 0 && (
                    <span className="text-[10px] font-mono font-bold text-emerald-700">
                      ₹{(Number(newExpense.amount) / newExpense.participants.length).toFixed(2)} / person
                    </span>
                  )}
                  {newExpense.splitType === 'custom' && (
                    <span className="text-[10px] font-mono font-bold text-[#C1121F]">
                      Assigned: ₹
                      {Object.values(newExpense.customSplits || {})
                        .reduce((s, v) => s + (Number(v) || 0), 0)
                        .toFixed(2)}{' '}
                      / ₹{Number(newExpense.amount || 0).toFixed(2)}
                    </span>
                  )}
                </div>

                {expenseCrewMembers.map((m) => {
                  const uid = String(m.userId)
                  const isChecked = newExpense.participants.includes(uid)
                  return (
                    <div
                      key={uid}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/80 border border-[#1A1816]/10"
                    >
                      <span className="font-semibold text-[#1A1816] truncate">
                        {m.name} {m.isSelf ? '(You)' : ''}
                      </span>
                      {newExpense.splitType === 'equal' ? (
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const updated = e.target.checked
                              ? [...newExpense.participants, uid]
                              : newExpense.participants.filter((id) => id !== uid)
                            setNewExpense({ ...newExpense, participants: updated })
                          }}
                          className="w-4 h-4 accent-[#C1121F] cursor-pointer"
                        />
                      ) : (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={newExpense.customSplits[uid] || ''}
                          onChange={(e) =>
                            setNewExpense({
                              ...newExpense,
                              customSplits: {
                                ...newExpense.customSplits,
                                [uid]: e.target.value,
                              },
                            })
                          }
                          className="w-24 px-2 py-1 rounded-lg bg-white border border-[#C1121F]/20 text-right font-mono text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                        />
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-black/5 hover:bg-black/10 text-[#1A1816] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#C1121F] text-[#FDF0D5] font-bold cursor-pointer"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
