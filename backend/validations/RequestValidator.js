import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { positiveId, idParamsSchema } = CommonValidator;

const tripIdParamsSchema = idParamsSchema("tripId");

const joinCodeSchema = Joi.object({
    joinCode: Joi.string()
        .trim()
        .uppercase()
        .min(8)
        .max(9)
        .pattern(/^[A-Z0-9-]{8,9}$/)
        .required(),
});

const requestActionSchema = Joi.object({
    userId: positiveId.required(),
});

export default {
    tripIdParamsSchema,
    joinCodeSchema,
    requestActionSchema,
};
