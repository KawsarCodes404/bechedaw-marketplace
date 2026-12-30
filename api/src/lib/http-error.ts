import { randomUUID } from 'node:crypto';
import type { Response } from 'express';

/** Sends a consistent JSON error envelope with top-level `message` for compatibility. */
export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string
) {
  res.status(status).json({
    message,
    error: {
      code,
      message,
      requestId: `req_${randomUUID()}`,
    },
  });
}
