const path = require('path');
const express = require('express');
const http = require('http');
const { env } = require('./config/env');
const { sequelize } = require('../db/models');
const app = require('./app');

const PORT = process.env.PORT || 5000;
const staticFolder = path.resolve(__dirname, '../../client/dist');
const clientPublicFolder = path.resolve(__dirname, '../../client/public');

app.use(express.static(staticFolder));
app.use(express.static(clientPublicFolder));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', environment: env });
});

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || path.extname(req.path)) return next();
  return res.sendFile(path.join(staticFolder, 'index.html'));
});

const server = http.createServer(app);
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? 'Порт ' + PORT + ' уже занят. Остановите предыдущий сервер или задайте другой PORT.' : 'Ошибка запуска сервера: ' + error.code);
  sequelize.close().finally(() => { process.exitCode = 1; });
});

async function start() {
  await sequelize.authenticate();
  server.listen(PORT, '0.0.0.0', () => {
    console.log('Тихий план: http://localhost:' + PORT);
  });
}

start().catch((error) => {
  console.error('Не удалось подключиться к базе данных:', error.name);
  sequelize.close().finally(() => { process.exitCode = 1; });
});
