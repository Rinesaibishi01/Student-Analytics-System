const { Sequelize } = require('sequelize');
const { db } = require('./env');

const sequelize = new Sequelize(db.name, db.user, db.password, {
  host: db.host,
  port: db.port,
  dialect: 'mysql',
  logging: false,
  pool: { max: 10, min: 0, acquire: 30000 },
  define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
});

module.exports = sequelize;
