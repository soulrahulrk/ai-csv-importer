import type { Response } from 'express';

/** Opens a Server-Sent Events channel on `res` and returns a typed emitter for it. */
export function openSseChannel(res: Response): { send: (event: string, data: unknown) => void; close: () => void } {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();

  const send = (event: string, data: unknown): void => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 15_000);

  const close = (): void => {
    clearInterval(heartbeat);
    res.end();
  };

  return { send, close };
}
