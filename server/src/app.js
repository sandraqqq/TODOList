const express = require('express');
const morgan = require('morgan');

const corsConfig = require('./config/cors.config');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true, limit: '3mb' }));

app.use(morgan('dev'));

app.use(cors(corsConfig));

app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * blob: 'unsafe-inline' 'unsafe-eval'; worker-src 'self' blob:; style-src * 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src * blob: ws: wss:;",
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  next();
});

const uploadsPath = path.join(__dirname, '..', 'public', 'uploads');
app.use('/uploads', express.static(uploadsPath));

const imgPath = path.join(__dirname, '..', 'public', 'img');
app.use('/img', express.static(imgPath));


const assetsPath = path.join(__dirname, '..', 'public', 'assets');
app.use('/static/assets', express.static(assetsPath));

const dirs = [
  path.join(__dirname, '..', 'uploads'),

  path.join(__dirname, '..', 'public', 'uploads', 'reports'),
  path.join(__dirname, '..', 'public', 'uploads', 'imports'), 
];

dirs.forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});




app.use('/api', require('./routes/workspaceRouter'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Маршрут не найден.' }));

app.use((err, req, res, next) => {
  if (!err.status || err.status >= 500) console.error('Ошибка сервера:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.status === 413 ? 'Размер данных превышает допустимый.' :
      err.status === 400 ? (err.type === 'entity.parse.failed' ? 'Некорректный JSON.' : err.message) : 'Не удалось выполнить запрос. Попробуйте ещё раз.',
  });
});

module.exports = app;
