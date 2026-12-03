import dns from "node:dns";
dns.setServers(["1.1.1.1", "8.8.8.8"]);
import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { expireStaleOrders } from './controllers/orders.js';

const port = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(port, () => console.log(`API running on http://localhost:${port}`));
    // release stock from unpaid orders that have expired (checked every 10 minutes)
    const sweep = () => expireStaleOrders().then((n) => n && console.log(`Cancelled ${n} expired unpaid order(s)`)).catch((e) => console.error('Expiry sweep failed:', e.message));
    sweep();
    setInterval(sweep, 10 * 60 * 1000).unref();
  })
  .catch((err) => {
    console.error('Failed to start:', err.message);
    process.exit(1);
  });
