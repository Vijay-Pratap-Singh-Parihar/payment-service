import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

const HEADER_NAME = 'x-correlation-id';

export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header(HEADER_NAME);
  const id = incoming && incoming.trim().length > 0 ? incoming : crypto.randomUUID();
  res.setHeader(HEADER_NAME, id);
  (res.locals as { correlationId?: string }).correlationId = id;
  next();
}

