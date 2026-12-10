import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export const validate = (schema) => (req, _res, next) => {
  const r = schema.safeParse({ body: req.body, params: req.params, query: req.query });
  if (!r.success) {
    return next(new ApiError(422, 'VALIDATION_FAILED', 'Check the form',
      r.error.issues.map(i => ({ field: i.path.join('.'), message: i.message }))));
  }
  Object.assign(req, r.data);
  next();
};