import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { positiveId, idParamsSchema } = CommonValidator;

const tripIdParamsSchema = idParamsSchema("tripId");
const inquiryParamsSchema = Joi.object({
    tripId: positiveId.required(),
    visitorId: positiveId.required(),
});
const historyQuerySchema = Joi.object({
    recipientId: positiveId,
});
const tripSocketPayloadSchema = Joi.object({
    tripId: positiveId.required(),
});
const message = Joi.string().trim().min(1).max(4000).required();
const groupMessageSchema = Joi.object({
    tripId: positiveId.required(),
    message,
});
const privateMessageSchema = Joi.object({
    tripId: positiveId.required(),
    recipientId: positiveId.required(),
    message,
});
const publicInquiryMessageSchema = Joi.object({
    tripId: positiveId.required(),
    visitorId: positiveId,
    message,
});

export default {
    tripIdParamsSchema,
    inquiryParamsSchema,
    historyQuerySchema,
    tripSocketPayloadSchema,
    groupMessageSchema,
    privateMessageSchema,
    publicInquiryMessageSchema,
};
