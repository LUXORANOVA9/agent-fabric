import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import { apiKeyPersistence, auditLog } from '../../db/persistence.js';
import { Request, Response, NextFunction } from 'express';

// Rate limiter
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limiter for authenticated users
export const authenticatedLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 500,
  message: { error: 'Too many requests' },
});

// API Key authentication middleware
export function authenticateApiKey(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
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
  (req as any).rateLimit = result.apiKey.rate_limit || 100;

  next();
}

// Optional authentication - doesn't fail if no key
export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-api-key'] as string;

  if (apiKey) {
    const result = apiKeyPersistence.verify(apiKey);
    if (result.valid) {
      (req as any).user = result.apiKey;
    }
  }

  next();
}

// Role-based access control
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as any).user;

    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(user.role)) {
      auditLog.log('access_denied', user.id, { path: req.path, requiredRoles: roles });
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}

// Security headers
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
});

// CORS configuration
export const corsConfig = cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
});

// Input validation helpers
export function validateRequest(schema: any) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Basic validation - in production use zod or joi
    const errors: string[] = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      if (rules.required && !value) {
        errors.push(`${field} is required`);
      }

      if (rules.type && value && typeof value !== rules.type) {
        errors.push(`${field} must be of type ${rules.type}`);
      }

      if (rules.minLength && value && value.length < rules.minLength) {
        errors.push(`${field} must be at least ${rules.minLength} characters`);
      }

      if (rules.maxLength && value && value.length > rules.maxLength) {
        errors.push(`${field} must be at most ${rules.maxLength} characters`);
      }
    }

    if (errors.length > 0) {
      res.status(400).json({ error: 'Validation failed', details: errors });
      return;
    }

    next();
  };
}

// Request sanitization
export function sanitizeRequest(req: Request, res: Response, next: NextFunction): void {
  // Remove potential XSS vectors from request body
  if (req.body) {
    for (const key of Object.keys(req.body)) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key]
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/javascript:/gi, '')
          .replace(/on\w+\s*=/gi, '');
      }
    }
  }
  next();
}

// Audit middleware
export function auditMiddleware(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user;
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    auditLog.log('request', user?.id, {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration,
      ip: req.ip,
    });
  });

  next();
}
