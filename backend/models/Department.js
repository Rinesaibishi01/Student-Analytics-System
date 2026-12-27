const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Department = sequelize.define('Department', {
  emri_departamentit: { type: DataTypes.STRING(120), allowNull: false, unique: 'uq_departments_emri' },
  shkurtesa: { type: DataTypes.STRING(10), allowNull: false },
}, { tableName: 'departments', timestamps: false });

module.exports = Department;
