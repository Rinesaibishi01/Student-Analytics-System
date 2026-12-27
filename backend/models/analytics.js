// Tabelat e shtresës analitike. Mbushen vetëm nga ETL-ja dhe nga ngjarjet, jo nga përdoruesit.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Një rresht = një student në një kurs në një semestër (e dhënë e pastruar)
const EnrollmentFact = sequelize.define('EnrollmentFact', {
  source: { type: DataTypes.ENUM('csv', 'db'), allowNull: false },
  student_no: { type: DataTypes.STRING(20), allowNull: false, unique: 'uq_fact' },
  program: { type: DataTypes.STRING(100), allowNull: false },
  study_year: { type: DataTypes.INTEGER, allowNull: false },
  course_code: { type: DataTypes.STRING(20), allowNull: false, unique: 'uq_fact' },
  course_name: { type: DataTypes.STRING(120), allowNull: false },
  credits: { type: DataTypes.INTEGER, allowNull: false },
  capacity: { type: DataTypes.INTEGER, allowNull: false },
  academic_year: { type: DataTypes.STRING(9), allowNull: false, unique: 'uq_fact' },
  season: { type: DataTypes.ENUM('Dimëror', 'Veror'), allowNull: false, unique: 'uq_fact' },
  enrolled_at: { type: DataTypes.DATEONLY, allowNull: false },
  grade: { type: DataTypes.INTEGER, allowNull: true },
  status: { type: DataTypes.ENUM('active', 'completed'), allowNull: false },
}, {
  tableName: 'enrollment_facts',
  timestamps: false,
  // Mbulon pyetjen kryesore: filtrim sipas vitit, grupim sipas kursit, mesatare e notës
  indexes: [{ name: 'ix_facts_year_course', fields: ['academic_year', 'season', 'course_code', 'grade'] }],
});

// Treguesit e llogaritur për çdo kurs dhe semestër
const CourseStat = sequelize.define('CourseStat', {
  course_code: { type: DataTypes.STRING(20), primaryKey: true },
  academic_year: { type: DataTypes.STRING(9), primaryKey: true },
  season: { type: DataTypes.ENUM('Dimëror', 'Veror'), primaryKey: true },
  course_name: { type: DataTypes.STRING(120), allowNull: false },
  capacity: { type: DataTypes.INTEGER, allowNull: false },
  enrolled: { type: DataTypes.INTEGER, allowNull: false },
  active_count: { type: DataTypes.INTEGER, allowNull: false },
  avg_grade: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
  pass_rate: { type: DataTypes.DECIMAL(5, 4), allowNull: true },
  fill_rate: { type: DataTypes.DECIMAL(6, 4), allowNull: false },
}, { tableName: 'course_stats', timestamps: false });

const EtlRun = sequelize.define('EtlRun', {
  started_at: { type: DataTypes.DATE, allowNull: false },
  source_name: { type: DataTypes.STRING(120), allowNull: false },
  rows_read: { type: DataTypes.INTEGER, allowNull: false },
  rows_valid: { type: DataTypes.INTEGER, allowNull: false },
  rows_rejected: { type: DataTypes.INTEGER, allowNull: false },
  rows_duplicate: { type: DataTypes.INTEGER, allowNull: false },
  rows_from_db: { type: DataTypes.INTEGER, allowNull: false },
  duration_ms: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'etl_runs', timestamps: false });

const EtlReject = sequelize.define('EtlReject', {
  run_id: { type: DataTypes.INTEGER, allowNull: false },
  line_no: { type: DataTypes.INTEGER, allowNull: false },
  reason: { type: DataTypes.STRING(255), allowNull: false },
}, { tableName: 'etl_rejects', timestamps: false });

const EnrollmentEvent = sequelize.define('EnrollmentEvent', {
  event_id: { type: DataTypes.UUID, primaryKey: true },
  type: { type: DataTypes.ENUM('requested', 'enrolled', 'rejected', 'dropped', 'graded'), allowNull: false },
  student_id: { type: DataTypes.INTEGER, allowNull: false },
  course_id: { type: DataTypes.INTEGER, allowNull: false },
  description: { type: DataTypes.STRING(255), allowNull: false },
  occurred_at: { type: DataTypes.DATE(3), allowNull: false },
}, {
  tableName: 'enrollment_events',
  timestamps: false,
  indexes: [{ name: 'ix_events_time', fields: ['occurred_at'] }],
});

EtlRun.hasMany(EtlReject, { foreignKey: 'run_id', onDelete: 'CASCADE' });
EtlReject.belongsTo(EtlRun, { foreignKey: 'run_id' });

module.exports = { EnrollmentFact, CourseStat, EtlRun, EtlReject, EnrollmentEvent };
