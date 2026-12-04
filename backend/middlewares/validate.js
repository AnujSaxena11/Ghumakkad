import Joi from 'joi';

const validate = (schema, property = 'body') => {
    return (req, res, next) => {
        const { error } = schema.validate(req[property]);
        if (error) {
            const message = error.details.map((detail) => detail.message).join(',');
            return res.status(400).json({ error: message });
        }
        next();
    };
};

export default validate;
export { validate };
