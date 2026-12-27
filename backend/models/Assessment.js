const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Një vlerësim i studentit në një lëndë: kuiz, detyrë, projekt ose provim (0-100 pikë)
const Assessment = sequelize.define('Assessment', {
  enrollment_id: { type: DataTypes.INTEGER, allowNull: false },
  lloji: { type: DataTypes.ENUM('Kuiz', 'Detyrë', 'Projekt', 'Provim'), allowNull: false },
  pike: { type: DataTypes.DECIMAL(5, 2), allowNull: false, validate: { min: 0, max: 100 } },
  komenti: { type: DataTypes.STRING(255) },
  data: { type: DataTypes.DATEONLY, allowNull: false },
}, { tableName: 'assessments', timestamps: false });

module.exports = Assessment;
