import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { importRouter } from './import.routes.js';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(importRouter);
