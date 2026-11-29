import { unlink } from 'node:fs/promises';
import { Errors } from '../errors/errors.js';


const validate = (schema, source = 'body') => {
    return async (req, res, next) => {
        const result = schema.safeParse(req[source]);
        if (!result.success) {
            if (req.file?.path) {
                try {
                    await unlink(req.file.path);
                } catch (error) {
                    if (error.code !== 'ENOENT') {
                        return next(error);
                    }
                }
            }

            const validationErrors = result.error.issues.map(e => ({
                field: e.path.join('.'),
                code: e.message
            }));
            return next(Errors.VALIDATION_ERROR('Validation failed', validationErrors));
        }

        if (source === 'query') {
            req.validatedQuery = result.data;
        } else {
            req[source] = result.data;
        }
        next();
    };
};

export default validate;
