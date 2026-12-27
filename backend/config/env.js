// Lexon konfigurimin nga .env. Asnjë sekret nuk shkruhet në kod.
require('dotenv').config({ quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    name: process.env.DB_NAME || 'studentix',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  },
  kafkaBrokers: (process.env.KAFKA_BROKERS || '').split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === '1',
  loginLimit: Number(process.env.LOGIN_LIMIT || 20),
};

if (env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET mungon ose është më i shkurtër se 32 karaktere. Ekzekuto: npm run setup');
}
module.exports = env;
