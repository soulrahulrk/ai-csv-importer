import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import { getAiProvider } from '../services/ai/provider.factory.js';

export function getHealth(_req: Request, res: Response): void {
  res.status(200).json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    aiProvider: env.AI_PROVIDER,
    timestamp: new Date().toISOString(),
  });
}

export function getReadiness(_req: Request, res: Response): void {
  try {
    const provider = getAiProvider();
    res.status(200).json({ status: 'ready', aiProvider: provider.name });
  } catch (error) {
    res.status(503).json({ status: 'not_ready', error: (error as Error).message });
  }
}
