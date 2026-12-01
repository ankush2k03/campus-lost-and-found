import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hashToken } from '../utils/crypto.js';

function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), email: user.email, role: user.role },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { sub: String(user._id) },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

function setRefreshCookie(res, refreshToken) {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, studentId, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this campus email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const rawVerificationToken = crypto.randomBytes(3).toString('hex').toUpperCase();

  const user = await User.create({
    name,
    email,
    studentId,
    passwordHash,
    emailVerificationTokenHash: hashToken(rawVerificationToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
  });

  // TODO: Send rawVerificationToken via campus SMTP / Nodemailer in production
  res.status(201).json({
    message: 'Registration successful. Please verify your campus email.',
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    ...(env.nodeEnv !== 'production' ? { devVerificationToken: rawVerificationToken } : {})
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, token } = req.body;
  const user = await User.findOne({ email }).select(
    '+emailVerificationTokenHash +emailVerificationExpiresAt'
  );
  if (!user) throw new AppError('Account not found', 404);
  if (user.isEmailVerified) {
    return res.json({ message: 'Email already verified' });
  }

  const isExpired =
    !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt < new Date();
  if (isExpired || user.emailVerificationTokenHash !== hashToken(token)) {
    throw new AppError('Invalid or expired verification token', 400);
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();

  res.json({ message: 'Campus email verified successfully' });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isEmailVerified) {
    throw new AppError('Please verify your campus email before logging in', 403);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  setRefreshCookie(res, refreshToken);
  res.json({
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role }
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw new AppError('Refresh token missing', 401);

  let payload;
  try {
    payload = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(token)) {
    throw new AppError('Refresh token revoked', 401);
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  setRefreshCookie(res, newRefreshToken);
  res.json({ accessToken: newAccessToken });
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { $unset: { refreshTokenHash: 1 } });
  res.clearCookie('refreshToken');
  res.json({ message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ user });
});
