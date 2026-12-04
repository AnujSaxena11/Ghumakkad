import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { positiveId, idParamsSchema } = CommonValidator;

const amount = Joi.number().positive().precision(2);
const addExpenseSchema = Joi.object({
    title: Joi.string().trim().min(1).max(255).required(),
    amount: amount.required(),
    splitType: Joi.string().valid("equal", "custom").required(),
    participants: Joi.when("splitType", {
        is: "equal",
        then: Joi.array().items(positiveId),
        otherwise: Joi.forbidden(),
    }),
    splits: Joi.when("splitType", {
        is: "custom",
        then: Joi.array().min(1).items(Joi.object({
            userId: positiveId.required(),
            amount: Joi.number().min(0).precision(2).required(),
        })).required(),
        otherwise: Joi.forbidden(),
    }),
});
const settlementSchema = Joi.object({
    payerId: positiveId,
    receiverId: positiveId.required(),
    amount: amount.required(),
});
const settlementResponseSchema = Joi.object({
    action: Joi.string().valid("accept", "reject"),
    accept: Joi.boolean(),
}).or("action", "accept");
const tripIdParamsSchema = idParamsSchema("tripId");
const expenseIdParamsSchema = idParamsSchema("expenseId");
const settlementIdParamsSchema = idParamsSchema("settlementId");

export default {
    addExpenseSchema,
    settlementSchema,
    settlementResponseSchema,
    tripIdParamsSchema,
    expenseIdParamsSchema,
    settlementIdParamsSchema,
};
