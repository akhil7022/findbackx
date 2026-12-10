import { z } from 'zod';
import { loginUser, refreshToken } from '../services/authService.js';
import { ApiError } from '../utils/ApiError.js';
import { hashIp } from '../middleware/rateLimit.js';

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1)
  })
});

export const authController = {
  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const ip = req.ip;

      const { user, accessToken, refreshToken: issuedRefreshToken } = await loginUser(email, password, ip);

      res
        .cookie('refreshToken', issuedRefreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'none',
          path: '/api/auth',
          maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        })
        .json({ accessToken, user: { id: user._id, email: user.email, name: user.name, role: user.role } });
    } catch (error) {
      next(new ApiError(401, 'AUTH_FAILED', 'Invalid credentials'));
    }
  },

  refresh: async (req, res, next) => {
    try {
      const { refreshToken: oldRefreshToken } = req.cookies;
      const { accessToken, refreshToken: newRefreshToken } = await refreshToken(oldRefreshToken);

      res
        .cookie('refreshToken', newRefreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'none',
          path: '/api/auth',
          maxAge: 7 * 24 * 60 * 60 * 1000
        })
        .json({ accessToken });
    } catch (error) {
      next(new ApiError(401, 'TOKEN_REFRESH_FAILED', 'Could not refresh token'));
    }
  },

  logout: async (req, res, next) => {
    res
      .clearCookie('refreshToken', { path: '/api/auth' })
      .json({ message: 'Logged out' });
  },

  me: async (req, res) => {
    res.json({ user: req.user });
  }
};
