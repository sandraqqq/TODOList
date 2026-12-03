const path = require('path');
const dotenv = require('dotenv');

const env = process.env.NODE_ENV || 'development';
const envFile = `.env.${env}`;
const envFilePath = path.resolve(__dirname, '..', '..', envFile);
if (require('fs').existsSync(envFilePath)) {
  dotenv.config({ path: envFilePath });
} else {
  console.warn(` ${envFile} not found, trying .env`);
  dotenv.config();
}

module.exports = {
  env,
  isDevelopment: env === 'development',
  isProduction: env === 'production',
};
