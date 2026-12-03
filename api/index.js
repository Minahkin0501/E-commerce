// Vercel serverless entry point: every /api/* request is handled by the same Express app
// that runs locally (server/src/app.js).
import app from '../server/src/app.js';
import { connectDB } from '../server/src/config/db.js';

// Reuse the MongoDB connection between requests while the function instance stays warm.
let ready;

export default async function handler(req, res) {
  try {
    ready ||= connectDB();
    await ready;
  } catch (err) {
    ready = undefined; // try again on the next request
    console.error('Database connection failed:', err.message);
    return res.status(500).json({ message: 'The database is unavailable right now. Please try again.' });
  }
  return app(req, res);
}
