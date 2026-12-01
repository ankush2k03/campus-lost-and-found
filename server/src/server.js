import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { seedDatabaseIfEmpty } from './seed.js';

async function bootstrap() {
  await connectDB();
  if (env.nodeEnv === 'development') {
    await seedDatabaseIfEmpty();
  }
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
