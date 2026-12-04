import { Op } from "sequelize";
import {
    ExpenseMembers,
    ExpenseSettlements,
    Expenses,
    sequelize,
    TripMembers,
    Trips,
    userAuth,
} from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import { emitTripUpdate } from "../config/socketServer.js";

const httpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const toCents = (value) => Math.round(Number(value) * 100);

const requireMember = async (tripId, userId, options = {}) => {
    const member = await TripMembers.findOne({ where: { tripId, userId }, ...options });
    if (!member) throw httpError("You are not a member of this trip", 403);
    return member;
};

const lockTrip = async (tripId, transaction) => {
    const trip = await Trips.findByPk(tripId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
    });
    if (!trip) throw httpError("Trip does not exist", 404);
};

export const getTripBalances = async (tripId, transaction) => {
    const [members, expenses, shares, settlements] = await Promise.all([
        TripMembers.findAll({
            where: { tripId },
            include: [{ model: userAuth, as: "user", attributes: ["id", "name", "email"] }],
            transaction,
        }),
        Expenses.findAll({ where: { tripId }, transaction }),
        ExpenseMembers.findAll({
            include: [{ model: Expenses, where: { tripId }, attributes: [] }],
            transaction,
        }),
        ExpenseSettlements.findAll({ where: { tripId }, transaction }),
    ]);

    const totals = new Map(
        members.map((member) => [
            Number(member.userId),
            {
                userId: Number(member.userId),
                name: member.user?.name ?? null,
                email: member.user?.email ?? null,
                totalPaidCents: 0,
                totalOwedCents: 0,
                balanceCents: 0,
            },
        ])
    );

    for (const expense of expenses) {
        const payer = totals.get(Number(expense.paidBy));
        if (payer) payer.totalPaidCents += toCents(expense.amount);
    }
    for (const share of shares) {
        const participant = totals.get(Number(share.userId));
        if (participant) participant.totalOwedCents += toCents(share.shareAmount);
    }
    for (const entry of totals.values()) {
        entry.balanceCents = entry.totalPaidCents - entry.totalOwedCents;
    }

    for (const settlement of settlements) {
        if (settlement.status !== "completed") continue;
        const payer = totals.get(Number(settlement.payerId));
        const receiver = totals.get(Number(settlement.receiverId));
        if (!payer || !receiver) continue;
        const amount = toCents(settlement.amount);
        payer.balanceCents += amount;
        receiver.balanceCents -= amount;
    }

    const balances = [...totals.values()].map((entry) => ({
        userId: entry.userId,
        name: entry.name,
        email: entry.email,
        totalPaid: entry.totalPaidCents / 100,
        totalOwed: entry.totalOwedCents / 100,
        balance: entry.balanceCents / 100,
    }));

    // Account for pending settlements so suggestedSettlements doesn't double-count in-flight payments
    const availableBalances = new Map(
        [...totals.values()].map((entry) => [
            entry.userId,
            { userId: entry.userId, name: entry.name, amount: entry.balanceCents },
        ])
    );
    for (const settlement of settlements) {
        if (settlement.status !== "pending") continue;
        const payer = availableBalances.get(Number(settlement.payerId));
        const receiver = availableBalances.get(Number(settlement.receiverId));
        if (!payer || !receiver) continue;
        const amount = toCents(settlement.amount);
        payer.amount += amount;
        receiver.amount -= amount;
    }

    const debtors = [...availableBalances.values()]
        .filter((b) => b.amount < 0)
        .map((b) => ({ ...b, amount: -b.amount }))
        .sort((a, b) => a.userId - b.userId);
    const creditors = [...availableBalances.values()]
        .filter((b) => b.amount > 0)
        .map((b) => ({ ...b, amount: b.amount }))
        .sort((a, b) => a.userId - b.userId);

    const suggestions = [];
    let debtorIndex = 0;
    let creditorIndex = 0;
    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
        const debtor = debtors[debtorIndex];
        const creditor = creditors[creditorIndex];
        const amountCents = Math.min(debtor.amount, creditor.amount);
        const amount = amountCents / 100;
        suggestions.push({
            from: debtor.userId,
            fromName: debtor.name,
            to: creditor.userId,
            toName: creditor.name,
            payer: { id: debtor.userId, name: debtor.name },
            receiver: { id: creditor.userId, name: creditor.name },
            amount,
        });
        debtor.amount -= amountCents;
        creditor.amount -= amountCents;
        if (debtor.amount === 0) debtorIndex++;
        if (creditor.amount === 0) creditorIndex++;
    }

    return { suggestions, balances, members, expenses, shares, settlements };
};

export const addExpense = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    const paidBy = req.user.id;
    const { title, amount, splitType, participants, splits } = req.body;
    const amountValue = Number(amount);

    const expense = await sequelize.transaction(async (transaction) => {
        await lockTrip(tripId, transaction);
        await requireMember(tripId, paidBy, { transaction });

        let normalizedSplits;
        if (splitType === "equal") {
            const participantIds = participants?.length
                ? [...participants]
                : (await TripMembers.findAll({ where: { tripId }, attributes: ["userId"], transaction }))
                    .map((member) => member.userId);
            if (new Set(participantIds.map(Number)).size !== participantIds.length) {
                throw httpError("Participants must be unique", 400);
            }
            const amountInCents = toCents(amountValue);
            const baseShare = Math.floor(amountInCents / participantIds.length);
            const extraCents = amountInCents % participantIds.length;
            normalizedSplits = participantIds.map((userId, index) => ({
                userId,
                amount: (baseShare + (index < extraCents ? 1 : 0)) / 100,
            }));
        } else {
            normalizedSplits = splits.map((split) => ({
                userId: split.userId,
                amount: Number(split.amount),
            }));
            if (new Set(normalizedSplits.map((split) => Number(split.userId))).size !== normalizedSplits.length) {
                throw httpError("Split participants must be unique", 400);
            }
            const totalSplitCents = normalizedSplits.reduce((total, split) => total + toCents(split.amount), 0);
            if (totalSplitCents !== toCents(amountValue)) {
                throw httpError("Split amounts must equal the expense amount", 400);
            }
        }

        const participantIds = normalizedSplits.map((split) => Number(split.userId));
        const members = await TripMembers.findAll({
            where: { tripId, userId: { [Op.in]: participantIds } },
            attributes: ["userId"],
            transaction,
        });
        const memberIds = new Set(members.map((member) => Number(member.userId)));
        if (participantIds.some((userId) => !memberIds.has(userId))) {
            throw httpError("Every participant must be a member of this trip", 400);
        }

        const createdExpense = await Expenses.create(
            {
                tripId,
                title: title.trim(),
                amount: amountValue,
                splitType,
                paidBy,
            },
            { transaction }
        );
        await ExpenseMembers.bulkCreate(
            normalizedSplits.map((split) => ({
                expenseId: createdExpense.id,
                userId: split.userId,
                shareAmount: split.amount,
            })),
            { transaction }
        );
        return createdExpense;
    });

    emitTripUpdate(tripId, {
        actorUserId: paidBy,
        notification: {
            kind: "expense",
            message: `${title.trim()} was added to the trip`,
            targetTab: "all-expenses",
        },
    });

    res.status(201).json({ message: "Expense added successfully", expense });
});

export const getTripExpenses = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    await requireMember(tripId, req.user.id);
    const expenses = await Expenses.findAll({
        where: { tripId },
        include: [
            { model: userAuth, as: "payer", attributes: ["id", "name", "email"] },
            {
                model: ExpenseMembers,
                include: [{ model: userAuth, as: "user", attributes: ["id", "name", "email"] }],
            },
        ],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ message: "Trip expenses retrieved successfully", expenses });
});

export const getMyExpenses = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    await requireMember(tripId, req.user.id);
    const expenses = await Expenses.findAll({
        where: { tripId, paidBy: req.user.id },
        include: [
            {
                model: ExpenseMembers,
                include: [{ model: userAuth, as: "user", attributes: ["id", "name", "email"] }],
            },
        ],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ message: "Your expenses retrieved successfully", expenses });
});

export const getBalancesEndpoint = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    await requireMember(tripId, req.user.id);
    const { balances, suggestions } = await getTripBalances(tripId);
    res.status(200).json({
        message: "Trip balances retrieved successfully",
        balances,
        suggestedSettlements: suggestions,
    });
});

export const getUserBalance = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    const userId = Number(req.user.id);
    await requireMember(tripId, userId);

    const { balances, suggestions } = await getTripBalances(tripId);
    const mine = balances.find((b) => Number(b.userId) === userId) || {
        totalPaid: 0,
        totalOwed: 0,
        balance: 0,
    };

    const youOwe = suggestions.filter((d) => Number(d.from) === userId);
    const owesYou = suggestions.filter((d) => Number(d.to) === userId);

    res.status(200).json({
        message: "User balance retrieved successfully",
        balance: {
            totalPaid: mine.totalPaid,
            totalOwed: mine.totalOwed,
            netBalance: mine.balance,
            status: mine.balance === 0 ? "settled" : mine.balance > 0 ? "owed" : "owes",
            youOwe,
            owesYou,
        },
    });
});

export const getSuggestedSettlements = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    await requireMember(tripId, req.user.id);
    const { suggestions, balances } = await getTripBalances(tripId);
    res.status(200).json({
        message: "Suggested settlements retrieved successfully",
        suggestions,
        suggestedSettlements: suggestions,
        balances,
    });
});

export const getTripSettlements = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    await requireMember(tripId, req.user.id);
    const settlements = await ExpenseSettlements.findAll({
        where: { tripId },
        include: [
            { model: userAuth, as: "payer", attributes: ["id", "name", "email"] },
            { model: userAuth, as: "receiver", attributes: ["id", "name", "email"] },
        ],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ message: "Trip settlements retrieved successfully", settlements });
});

export const getMySettlements = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    const userId = req.user.id;
    await requireMember(tripId, userId);
    const settlements = await ExpenseSettlements.findAll({
        where: { tripId, [Op.or]: [{ payerId: userId }, { receiverId: userId }] },
        include: [
            { model: userAuth, as: "payer", attributes: ["id", "name", "email"] },
            { model: userAuth, as: "receiver", attributes: ["id", "name", "email"] },
        ],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ message: "Your settlements retrieved successfully", settlements });
});

export const requestSettlement = asyncHandler(async (req, res) => {
    const tripId = req.params.tripId;
    const actorId = Number(req.user.id);
    const receiverId = Number(req.body.receiverId);
    const payerId = req.body.payerId ? Number(req.body.payerId) : actorId;
    const amountValue = Number(req.body.amount);
    const amountCents = toCents(amountValue);
    const isReceiverMarkingPaid = actorId === receiverId;

    if (actorId !== receiverId && actorId !== payerId) {
        throw httpError("Only the payer or receiver can record this settlement", 403);
    }

    const settlement = await sequelize.transaction(async (transaction) => {
        await lockTrip(tripId, transaction);
        await requireMember(tripId, payerId, { transaction });
        await requireMember(tripId, receiverId, { transaction });
        if (payerId === receiverId) throw httpError("You cannot settle with yourself", 400);

        const pending = await ExpenseSettlements.findOne({
            where: { tripId, payerId, receiverId, status: "pending" },
            transaction,
        });
        if (pending && !isReceiverMarkingPaid) {
            throw httpError("A pending settlement already exists", 409);
        }

        const { suggestions } = await getTripBalances(tripId, transaction);
        const suggested = suggestions.find((item) => item.from === payerId && item.to === receiverId);
        if (!suggested || amountCents > toCents(suggested.amount)) {
            throw httpError("Settlement exceeds the amount currently owed", 400);
        }

        const now = new Date();
        return ExpenseSettlements.create(
            {
                tripId,
                payerId,
                receiverId,
                amount: amountCents / 100,
                status: isReceiverMarkingPaid ? "completed" : "pending",
                ...(isReceiverMarkingPaid ? { clearedAt: now, confirmedAt: now } : {}),
            },
            { transaction }
        );
    });

    emitTripUpdate(tripId, {
        actorUserId: actorId,
        notification: {
            kind: "settlement",
            message: isReceiverMarkingPaid
                ? "Payment marked as paid and balances updated"
                : "A payment was marked as paid and is awaiting confirmation",
            targetTab: isReceiverMarkingPaid ? "all-settlements" : "settle-up",
        },
    });

    res.status(201).json({
        message: isReceiverMarkingPaid
            ? "Payment marked as paid and balances updated."
            : "Payment marked as paid. Waiting for the recipient to confirm.",
        settlement,
    });
});

export const respondToSettlement = asyncHandler(async (req, res) => {
    const settlementId = req.params.settlementId;
    const accepted = req.body.accept !== undefined ? Boolean(req.body.accept) : req.body.action === "accept";

    const settlement = await sequelize.transaction(async (transaction) => {
        const current = await ExpenseSettlements.findByPk(settlementId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!current) throw httpError("Settlement not found", 404);
        await lockTrip(current.tripId, transaction);
        if (Number(current.receiverId) !== Number(req.user.id)) {
            throw httpError("Only the receiver can respond", 403);
        }
        if (current.status !== "pending") throw httpError("Settlement already processed", 409);

        if (accepted) {
            current.status = "completed";
            current.confirmedAt = new Date();
            current.clearedAt = new Date();
        } else {
            current.status = "rejected";
        }
        await current.save({ transaction });
        return current;
    });

    emitTripUpdate(settlement.tripId, {
        actorUserId: req.user.id,
        notification: {
            kind: "settlement",
            message: accepted ? "A trip payment was confirmed" : "A trip payment was rejected",
            targetTab: "all-settlements",
        },
    });

    res.status(200).json({
        message: accepted ? "Payment confirmed and balances updated." : "Payment rejected.",
        settlement,
    });
});

export const deleteExpense = asyncHandler(async (req, res) => {
    const expenseId = req.params.expenseId;
    const deletedTripId = await sequelize.transaction(async (transaction) => {
        const expense = await Expenses.findByPk(expenseId, { transaction });
        if (!expense) throw httpError("Expense not found", 404);
        await lockTrip(expense.tripId, transaction);
        await requireMember(expense.tripId, req.user.id, { transaction });
        if (Number(expense.paidBy) !== Number(req.user.id)) {
            throw httpError("Only the user who added this expense can delete it", 403);
        }
        await ExpenseSettlements.update(
            { status: "rejected" },
            { where: { tripId: expense.tripId, status: "pending" }, transaction }
        );
        await ExpenseMembers.destroy({ where: { expenseId }, transaction });
        const tripId = expense.tripId;
        await expense.destroy({ transaction });
        return tripId;
    });

    emitTripUpdate(deletedTripId, {
        actorUserId: req.user.id,
        notification: {
            kind: "expense",
            message: "An expense was removed from the trip",
            targetTab: "all-expenses",
        },
    });

    res.status(200).json({ message: "Expense deleted successfully" });
});
