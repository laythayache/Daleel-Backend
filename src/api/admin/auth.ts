import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from '../../db.js';
import { config } from '../../config.js';
import { LoginBody, RegisterBody, success } from '../../types/index.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

export const adminAuthRoutes = Router();

// POST /api/admin/auth/login
adminAuthRoutes.post('/login', async (req, res, next) => {
  try {
    const { email, password } = LoginBody.parse(req.body);
    console.log(`[Auth] Login attempt for: ${email}`);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid credentials' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: 'Invalid credentials' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: '24h' }
    );

    res.json(success({ token, user: { id: user.id, email: user.email, role: user.role } }));
  } catch (err) { next(err); }
});

// POST /api/admin/auth/register — admin-only
adminAuthRoutes.post('/register', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { email, password, role } = RegisterBody.parse(req.body);
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { email, passwordHash, role },
    });

    res.status(201).json(success({ id: user.id, email: user.email, role: user.role }));
  } catch (err) { next(err); }
});

// GET /api/admin/auth/me
adminAuthRoutes.get('/me', requireAuth, (req, res) => {
  res.json(success(req.user));
});
