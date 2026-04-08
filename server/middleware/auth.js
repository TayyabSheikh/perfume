const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'noiressence2025';

export function adminAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization required' });
  }

  const token = authHeader.split(' ')[1];

  if (token !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: 'Invalid credentials' });
  }

  next();
}
