import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import { apiKeyPersistence, auditLog } from '../../db/persistence.js';
import { config } from '../../config.js';

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Skip auth for health check
  if (req.path === '/health') {
    return next();
  }

  // Check for API key
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    // Allow requests without API key in development mode
    if (process.env.NODE_ENV === 'development') {
      return next();
    }
    res.status(401).json({ error: 'API key required' });
    return;
  }

  const result = apiKeyPersistence.verify(apiKey);

  if (!result.valid) {
    auditLog.log('auth_failed', undefined, { path: req.path, ip: req.ip });
    res.status(401).json({ error: 'Invalid or expired API key' });
    return;
  }

  // Attach user to request
  (req as any).user = result.apiKey;
  (req as any).rateLimit = result.apiKey.rate_limit;

  next();
};

export const rateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: (req: Request) => {
    const user = (req as any).user;
    return user?.rate_limit || 100;
  },
  message: { error: 'Rate limit exceeded' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const securityMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
});

export const corsMiddleware = cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
});

export function generateApiKey(): string {
  return `af_${crypto.randomUUID().replace(/-/g, '')}`;
}
