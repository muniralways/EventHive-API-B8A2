import 'dotenv/config';
import { app } from './app.js';
import { initDb } from './config/initDb.js';
import { env } from './config/env.js';

async function startServer() {
  await initDb();

  app.listen(env.PORT, () => {
    console.log(`EventHive API running on port ${env.PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
