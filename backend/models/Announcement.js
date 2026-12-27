const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Announcement = sequelize.define('Announcement', {
  course_id: { type: DataTypes.INTEGER, allowNull: false },
  titulli: { type: DataTypes.STRING(150), allowNull: false },
  permbajtja: { type: DataTypes.TEXT, allowNull: false },
  data_postimit: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: 'announcements', timestamps: false });

module.exports = Announcement;
