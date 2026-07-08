import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Express 4 does not auto-forward rejected promises to the error handler; this closes that gap. */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
