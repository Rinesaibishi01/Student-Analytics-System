const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Enrollment = sequelize.define('Enrollment', {
  student_id: { type: DataTypes.INTEGER, allowNull: false, unique: 'uq_enrollment' },
  course_id: { type: DataTypes.INTEGER, allowNull: false, unique: 'uq_enrollment' },
  data_regjistrimit: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  statusi: { type: DataTypes.ENUM('active', 'completed'), allowNull: false, defaultValue: 'active' },
  nota: { type: DataTypes.INTEGER, allowNull: true, validate: { min: 5, max: 10 } },
}, {
  tableName: 'enrollments',
  timestamps: false,
  indexes: [{ name: 'ix_enrollments_course_status', fields: ['course_id', 'statusi'] }],
});

module.exports = Enrollment;
