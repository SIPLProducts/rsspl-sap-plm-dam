// PM2: keeps the SAP middleware running, restarts it on crash and on server reboot.
//   npm i -g pm2 && pm2 start ecosystem.config.js && pm2 save && pm2 startup
module.exports = {
  apps: [{
    name: 'sap-middleware',
    script: 'server.js',
    cwd: __dirname,
    instances: 1,
    autorestart: true,
    max_restarts: 50,
    restart_delay: 3000,
    max_memory_restart: '500M',
    env: { NODE_ENV: 'production' },
  }],
};
