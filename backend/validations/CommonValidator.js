import Joi from "joi";

const positiveId = Joi.number().integer().positive();

const idParamsSchema = (name) => Joi.object({
    [name]: positiveId.required(),
});

export default {
    positiveId,
    idParamsSchema,
};
