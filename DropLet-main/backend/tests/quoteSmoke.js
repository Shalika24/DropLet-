import http from 'http';
import { once } from 'events';
import app from '../src/app.js';

async function run() {
  const server = http.createServer(app);
  server.listen(0);
  await once(server, 'listening');
  const { port } = server.address();

  const response = await fetch(`http://127.0.0.1:${port}/api/quotes/daily`);
  const body = await response.json();
  console.log('GET /api/quotes/daily', response.status, body);

  server.close();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
