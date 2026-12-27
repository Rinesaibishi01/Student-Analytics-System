const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Student = sequelize.define('Student', {
  user_id: { type: DataTypes.INTEGER, allowNull: false, unique: 'uq_students_user' },
  numri_studentit: { type: DataTypes.STRING(20), allowNull: false, unique: 'uq_students_numri' },
  programi: { type: DataTypes.STRING(100), allowNull: false },
  viti_studimit: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 6 } },
}, { tableName: 'students', timestamps: true });

module.exports = Student;
