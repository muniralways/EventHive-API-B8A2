import 'dotenv/config';
import { app } from './app.js';
import { env } from './config/env.js';

async function startServer() {


  app.listen(env.PORT, () => {
    console.log(`EventHive API running on port ${env.PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
