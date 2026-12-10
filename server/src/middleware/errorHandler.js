import { ApiError } from '../utils/ApiError.js';

export const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        fields: err.fields
      }
    });
  }

  if (err.name === 'ZodError') {
    return res.status(422).json({
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Check the form',
        fields: err.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      }
    });
  }

  if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'Each photo must be 5 MB or smaller.',
      LIMIT_FILE_COUNT: 'You can upload up to 4 photos.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected upload field.'
    };
    return res.status(400).json({
      error: {
        code: err.code || 'UPLOAD_ERROR',
        message: messages[err.code] || err.message
      }
    });
  }

  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: first?.message || 'Check the submitted fields'
      }
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: 'Invalid identifier format'
      }
    });
  }

  if (err.name === 'MongoServerError' && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_VALUE',
        message: `${field} already exists`,
        fields: [{ field, message: `${field} already in use` }]
      }
    });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong'
    }
  });
};
