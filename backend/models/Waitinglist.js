const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const WaitingList = sequelize.define('WaitingList', {
  student_id: { type: DataTypes.INTEGER, allowNull: false, unique: 'uq_waiting' },
  course_id: { type: DataTypes.INTEGER, allowNull: false, unique: 'uq_waiting' },
  data_aplikimit: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: 'waiting_lists', timestamps: false });

module.exports = WaitingList;
