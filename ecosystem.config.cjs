// PM2 process definitions for the Daleel platform.
//
// Usage:
//   pm2 start ecosystem.config.cjs            # start / reload all
//   pm2 stop all  /  pm2 restart all
//   pm2 logs daleel-backend                   # tail logs for one app
//   pm2 status                                # overview
//   pm2 save                                  # persist list across reboots
//
// The backend runs the compiled JS in production mode so we don't depend on
// tsx at runtime. The frontend runs `next start` against a pre-built .next/
// (run `next build` first). Both auto-restart on crash with an exponential
// backoff PM2 handles internally. Memory caps force a restart if a leak
// creeps in so "never stops" also means "never silently degrades".

module.exports = {
  apps: [
    {
      name: "daleel-backend",
      script: "dist/index.js",
      cwd: __dirname,
      interpreter: "node",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      restart_delay: 5000,
      max_restarts: 100,
      min_uptime: "30s",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
      out_file: "./logs/backend.out.log",
      error_file: "./logs/backend.err.log",
      merge_logs: true,
      time: true,
    },
    {
      name: "daleel-frontend",
      script: "c:/Users/user/Documents/GitHub/daleel/node_modules/next/dist/bin/next",
      args: "start -p 3001",
      cwd: "c:/Users/user/Documents/GitHub/daleel/frontend",
      interpreter: "node",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      restart_delay: 5000,
      max_restarts: 100,
      min_uptime: "30s",
      env: {
        NODE_ENV: "production",
        NEXT_PUBLIC_DALEEL_API_URL: "http://localhost:3000",
      },
      out_file: "c:/Users/user/Documents/GitHub/Daleel-Backend/logs/frontend.out.log",
      error_file: "c:/Users/user/Documents/GitHub/Daleel-Backend/logs/frontend.err.log",
      merge_logs: true,
      time: true,
    },
  ],
};
