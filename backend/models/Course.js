const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Course = sequelize.define('Course', {
  kodi: { type: DataTypes.STRING(20), allowNull: false, unique: 'uq_courses_kodi' },
  emertimi: { type: DataTypes.STRING(120), allowNull: false },
  pershkrimi: { type: DataTypes.TEXT },
  kredite: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 30 } },
  kapaciteti: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 1000 } },
  professor_id: { type: DataTypes.INTEGER, allowNull: true },
  semester_id: { type: DataTypes.INTEGER, allowNull: true },
}, { tableName: 'courses', timestamps: true });

module.exports = Course;
