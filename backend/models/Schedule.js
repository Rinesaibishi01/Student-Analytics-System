const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Schedule = sequelize.define('Schedule', {
  course_id: { type: DataTypes.INTEGER, allowNull: false },
  dita: { type: DataTypes.ENUM('E Hënë', 'E Martë', 'E Mërkurë', 'E Enjte', 'E Premte'), allowNull: false },
  ora_fillimit: { type: DataTypes.TIME, allowNull: false },
  ora_mbarimit: { type: DataTypes.TIME, allowNull: false },
  salla: { type: DataTypes.STRING(40), allowNull: false },
}, { tableName: 'schedules', timestamps: false });

module.exports = Schedule;
