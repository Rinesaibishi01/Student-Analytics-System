const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  firstname: { type: DataTypes.STRING(60), allowNull: false },
  lastname: { type: DataTypes.STRING(60), allowNull: false },
  email: { type: DataTypes.STRING(120), allowNull: false, unique: 'uq_users_email', validate: { isEmail: true } },
  // Ruhet vetëm hash-i bcrypt, kurrë fjalëkalimi
  password_hash: { type: DataTypes.STRING(100), allowNull: false },
  role: { type: DataTypes.ENUM('admin', 'student', 'professor'), allowNull: false, defaultValue: 'student' },
}, {
  tableName: 'users',
  timestamps: true,
  // Hash-i nuk del kurrë nga pyetjet e zakonshme
  defaultScope: { attributes: { exclude: ['password_hash'] } },
  scopes: { withPassword: {} },
});

module.exports = User;
