const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Professor = sequelize.define('Professor', {
  user_id: { type: DataTypes.INTEGER, allowNull: false, unique: 'uq_professors_user' },
  department_id: { type: DataTypes.INTEGER, allowNull: true },
  telefoni: { type: DataTypes.STRING(30) },
  universiteti: { type: DataTypes.STRING(120) },
  adresa: { type: DataTypes.STRING(255) },
}, { tableName: 'professors', timestamps: true });

module.exports = Professor;
