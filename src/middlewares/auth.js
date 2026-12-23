import { prisma } from '../lib/prisma.js';

// Lightweight identity for this assignment. A production API should replace
// this header-based mechanism with verified sessions or signed access tokens.
export const requireAuth = async (req, res, next) => {
  const rawUserId = req.get('x-user-id');
  const userId = Number(rawUserId);

  if (!rawUserId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid user credentials' });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
