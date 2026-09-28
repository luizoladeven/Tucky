import { Request, Response, NextFunction } from 'express';
import { db } from '../db';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'superadmin';
  status: 'active' | 'suspended' | 'banned';
  avatarUrl?: string | null;
  bio?: string | null;
  sessionId?: string;
}

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      user?: AuthenticatedUser;
      sessionToken?: string;
    }
  }
}

/**
 * Extracts session token from incoming request headers or query.
 * Prioritizes RFC 6750 standard: Authorization: Bearer <token>
 */
export function extractToken(req: Request): string | null {
  const authHeader = req.headers['authorization'];
  if (authHeader && typeof authHeader === 'string') {
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      return authHeader.substring(7).trim();
    }
    return authHeader.trim();
  }

  const sessionHeader = req.headers['x-session-token'];
  if (sessionHeader && typeof sessionHeader === 'string') {
    return sessionHeader.trim();
  }

  if (req.query && typeof req.query.token === 'string') {
    return req.query.token.trim();
  }

  return null;
}

/**
 * requireUser:
 * - Validates cryptographic session token against PostgreSQL user_sessions.
 * - Enforces expiration and revocation checks.
 * - Blocks suspended and banned accounts with 403 Forbidden.
 * - Enforces strict Data Isolation:
 *     req.userId is unconditionally derived from the authenticated session.
 *     If client sends a conflicting x-user-id or body userId, cross-user access is blocked.
 */
export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized: Autenticação necessária. Sessão ausente ou expirada.',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    const sessionResult = await db.validateSession(token);

    if (!sessionResult.isValid || !sessionResult.user) {
      const isBlocked = sessionResult.error?.includes('suspensa') || sessionResult.error?.includes('banida');
      const statusCode = isBlocked ? 403 : 401;
      return res.status(statusCode).json({
        error: sessionResult.error || 'Sessão inválida ou expirada.',
        code: isBlocked ? 'ACCOUNT_BLOCKED' : 'INVALID_SESSION',
      });
    }

    const authUser: AuthenticatedUser = {
      id: sessionResult.user.id,
      email: sessionResult.user.email,
      name: sessionResult.user.name,
      role: sessionResult.user.role,
      status: sessionResult.user.status,
      avatarUrl: sessionResult.user.avatarUrl || null,
      bio: sessionResult.user.bio || null,
      sessionId: sessionResult.sessionId,
    };

    req.user = authUser;
    req.userId = authUser.id;
    req.sessionToken = token;

    // Strict Data Isolation check:
    // If the client explicitly specifies a target user ID via header or body
    const headerUserId = req.headers['x-user-id'];
    const bodyUserId = req.body && typeof req.body === 'object' ? req.body.userId || req.body.user_id : undefined;
    const targetUserId = (headerUserId || bodyUserId) as string | undefined;

    if (targetUserId && targetUserId !== authUser.id) {
      // Normal users are strictly forbidden from targeting another user's data
      if (authUser.role !== 'admin' && authUser.role !== 'superadmin') {
        return res.status(403).json({
          error: 'Forbidden: Acesso cruzado entre usuários é estritamente proibido.',
          code: 'CROSS_USER_ACCESS_DENIED',
        });
      }
    }

    next();
  } catch (err: any) {
    console.error('[Auth Middleware Error]:', err);
    return res.status(500).json({ error: 'Erro interno ao validar autenticação', details: err.message });
  }
}

/**
 * requireAdmin:
 * - Requires a valid user session.
 * - Verifies user role is 'admin' or 'superadmin'.
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  await requireUser(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Não autenticado.', code: 'AUTH_REQUIRED' });
    }

    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        error: 'Acesso negado: Privilégios administrativos requeridos.',
        code: 'ADMIN_REQUIRED',
      });
    }

    next();
  });
}

/**
 * requireSuperAdmin:
 * - Requires a valid user session.
 * - Verifies user role is specifically 'superadmin'.
 */
export async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  await requireUser(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Não autenticado.', code: 'AUTH_REQUIRED' });
    }

    if (req.user.role !== 'superadmin') {
      return res.status(403).json({
        error: 'Acesso negado: Privilégios de Superadministrador requeridos.',
        code: 'SUPERADMIN_REQUIRED',
      });
    }

    next();
  });
}
