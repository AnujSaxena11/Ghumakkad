import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { idParamsSchema } = CommonValidator;

const tripIdParamsSchema = idParamsSchema("tripId");
const docIdParamsSchema = idParamsSchema("docId");
const createDocSchema = Joi.object({
    title: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().trim().min(1).max(255).required(),
});
const updateDocSchema = Joi.object({
    title: Joi.string().trim().min(1).max(255),
    description: Joi.string().trim().min(1).max(255),
}).min(1);

export default {
    tripIdParamsSchema,
    docIdParamsSchema,
    createDocSchema,
    updateDocSchema,
};
