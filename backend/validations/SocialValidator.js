import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { idParamsSchema } = CommonValidator;

const publicTripIdParamsSchema = idParamsSchema("tripId");
const publicTripsQuerySchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).default(10),
});

export default {
    publicTripIdParamsSchema,
    publicTripsQuerySchema,
};
