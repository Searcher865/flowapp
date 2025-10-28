const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  databaseUri: process.env.DATABASE_URI,
  corsOrigins: process.env.CORS_ORIGINS.split(','),
  jwtSecret: process.env.JWT_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
  encryptionKey: process.env.ENCRYPTION_KEY,
  jwtCookieName: process.env.JWT_COOKIE_NAME,
  port: process.env.PORT || 3002,
};
