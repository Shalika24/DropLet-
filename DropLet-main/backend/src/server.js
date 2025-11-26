import 'dotenv/config';
import http from 'http';
import dns from 'dns';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

// Ensure Node resolves MongoDB SRV records with IPv4 addresses first.
if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI;

async function start() {
  try {
    await connectDB(MONGODB_URI);
    const server = http.createServer(app);

    server.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.log('Shutting down server...');
      await disconnectDB();
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start server:', error?.message || error);
    if (error?.code === 'ENOTFOUND') {
      console.error(
        'Unable to resolve MongoDB host. Please verify your MONGODB_URI in backend/.env, ensure internet connectivity, and that the Atlas cluster allows your IP.'
      );
    }
    process.exit(1);
  }
}

start();
