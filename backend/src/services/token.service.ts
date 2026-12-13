import jwt from 'jsonwebtoken';

export interface TokenPayload {
  id: number;
  role: string;
}

const EXPIRES_IN = '1h';

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET is not set');
  return value;
}

/** Signs a short-lived JWT carrying the user id (sub) and role. */
export function signToken({ id, role }: TokenPayload): string {
  return jwt.sign({ role }, secret(), { subject: String(id), expiresIn: EXPIRES_IN });
}

/** Verifies a JWT and returns its payload. Throws if invalid or expired. */
export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, secret()) as jwt.JwtPayload;
  return { id: Number(decoded.sub), role: String(decoded.role) };
}