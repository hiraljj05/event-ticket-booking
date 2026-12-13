
import express, { Express } from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.routes';
import { errorHandler } from './middleware/errorHandler';
import { eventRouter } from './routes/event.routes';
import { bookingRouter } from './routes/booking.routes';

export interface AppOptions {
  /** Comma-separated list of allowed browser origins. Any origin is allowed when unset. */
  corsOrigin?: string;
}

export function createApp({ corsOrigin }: AppOptions = {}): Express {
  const app = express();

  const origins = corsOrigin
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(cors(origins?.length ? { origin: origins } : undefined));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventRouter);
  app.use('/api/bookings', bookingRouter);
  app.use(errorHandler);

  return app;
}
