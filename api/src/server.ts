import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { db } from './db.js';
import { createApiRouter } from './routes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '1mb' }));

app.use('/api', createApiRouter());

app.listen(PORT, '0.0.0.0', async () => {
  const mode = await db.ensureInitialized();
  console.log(`[titikkunci-api] Running on http://localhost:${PORT} (DB mode: ${mode})`);
});
