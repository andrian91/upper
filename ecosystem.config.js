/* PM2 (dipakai oleh "Node Project" aaPanel atau manual: pm2 start ecosystem.config.js) */
module.exports = {
  apps: [{ name: 'syafana-rapor', script: 'server.js', instances: 1, autorestart: true, max_memory_restart: '400M', env: { NODE_ENV: 'production' } }]
};
