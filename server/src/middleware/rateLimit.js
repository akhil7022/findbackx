import { RateEvent } from '../models/RateEvent.js';
import crypto from 'crypto';

export const createRateLimiter = () => {
  return async (req, res, next) => {
    const token = req.cookies?.refreshToken;
    const ip = req.ip || req.headers['x-forwarded-for'];
    const email = req.body?.email;
    const bucket = ip || (token ? 'auth-token' : 'anon');

    const windowStart = new Date(Date.now() - 15 * 60 * 1000); // 15 minutes

    const count = await RateEvent.countDocuments({
      bucket: email || bucket,
      createdAt: { $gte: windowStart }
    });

    if (count >= 10) {
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests'
        }
      });
    }

    if (req.method === 'POST') {
      await RateEvent.create({ bucket: email || bucket });
    }

    next();
  };
};

// Hash IP for privacy
export const hashIp = (ip) => {
  return crypto
    .createHash('sha256')
    .update(ip + process.env.JWT_SECRET)
    .digest('hex');
};