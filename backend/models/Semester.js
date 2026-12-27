const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Semester = sequelize.define('Semester', {
  emertimi: { type: DataTypes.STRING(60), allowNull: false, unique: 'uq_semesters' },
  viti_akademik: { type: DataTypes.STRING(9), allowNull: false, unique: 'uq_semesters' },
}, { tableName: 'semesters', timestamps: false });

module.exports = Semester;
