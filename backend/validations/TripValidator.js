import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { idParamsSchema } = CommonValidator;

const tripFields = {
    name: Joi.string().trim().min(1),
    desc: Joi.string().allow("", null),
    startingLocation: Joi.string().trim().allow("", null),
    destination: Joi.string().trim().allow("", null),
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso(),
    isPublic: Joi.boolean(),
    maxPeople: Joi.number().integer().min(1),
};

const createTripSchema = Joi.object({
    ...tripFields,
    name: tripFields.name.required(),
    startDate: tripFields.startDate.required(),
    endDate: tripFields.endDate.required().min(Joi.ref("startDate")),
    maxPeople: tripFields.maxPeople.required(),
});

const updateTripSchema = Joi.object(tripFields).min(1);
const tripIdParamsSchema = idParamsSchema("tripId");

export default {
    createTripSchema,
    updateTripSchema,
    tripIdParamsSchema,
};
