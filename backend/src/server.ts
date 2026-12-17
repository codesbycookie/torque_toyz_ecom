import mongoose from 'mongoose';
import { ENV } from '@config/env.config.ts';
import app, { bootstrap } from './app.ts';

(async () => {
  try {
    await bootstrap();

    const server = app.listen(ENV.PORT as number, '0.0.0.0', () => {
      console.log(`✅ Torque Toyz Ecom Server running on port ${ENV.PORT} (${ENV.NODE_ENV}) — REST`);
    });

    let isShuttingDown = false;
    const shutdown = (signal: string) => {
      if (isShuttingDown) return;
      isShuttingDown = true;
      console.log(`\n🛑 ${signal} received. Starting graceful shutdown...`);

      const forceExitTimer = setTimeout(() => {
        console.error('❌ Forced shutdown after 10s timeout');
        process.exit(1);
      }, 10_000);
      forceExitTimer.unref();

      server.close(async (err) => {
        if (err) {
          console.error('❌ Error closing HTTP server:', err);
          process.exit(1);
        }
        try {
          await mongoose.connection.close(false);
          console.log('✅ MongoDB connection closed cleanly');
          process.exit(0);
        } catch (dbErr) {
          console.error('❌ Error closing MongoDB connection:', dbErr);
          process.exit(1);
        }
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('❌ Startup failed:', err);
    process.exit(1);
  }
})();
