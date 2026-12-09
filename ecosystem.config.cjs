module.exports = {
  apps: [
    {
      name: 'biteck-portfolio',
      script: 'server/index.js',
      cwd: '/var/www/biteckethan.com',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3100
      }
    }
  ]
};
