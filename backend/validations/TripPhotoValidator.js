import Joi from "joi";
import CommonValidator from "./CommonValidator.js";
const { idParamsSchema } = CommonValidator;

const tripIdParamsSchema = idParamsSchema("tripId");
const photoIdParamsSchema = idParamsSchema("photoId");
const photoCaptionSchema = Joi.object({
    caption: Joi.string().trim().max(500).allow(""),
});

export default {
    tripIdParamsSchema,
    photoIdParamsSchema,
    photoCaptionSchema,
};
