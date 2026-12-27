const sequelize = require('../config/db');
const User = require('./User');
const Student = require('./Student');
const Professor = require('./Professor');
const Course = require('./Course');
const Semester = require('./Semester');
const Enrollment = require('./Enrollment');
const WaitingList = require('./Waitinglist');
const Schedule = require('./Schedule');
const Department = require('./Department');
const Announcement = require('./Announcement');
const Assessment = require('./Assessment');
const analytics = require('./analytics');

// onDelete vendoset në të dyja anët, që çelësi i huaj në MySQL të jetë i qartë.
const link = (Parent, Child, foreignKey, onDelete, many = true) => {
  Parent[many ? 'hasMany' : 'hasOne'](Child, { foreignKey, onDelete });
  Child.belongsTo(Parent, { foreignKey, onDelete });
};

link(User, Student, 'user_id', 'CASCADE', false);
link(User, Professor, 'user_id', 'CASCADE', false);
link(Department, Professor, 'department_id', 'SET NULL');
link(Professor, Course, 'professor_id', 'SET NULL');
link(Semester, Course, 'semester_id', 'SET NULL');
link(Student, Enrollment, 'student_id', 'CASCADE');
// Kursi me studentë të regjistruar nuk fshihet, që të mos humbin notat
link(Course, Enrollment, 'course_id', 'RESTRICT');
link(Enrollment, Assessment, 'enrollment_id', 'CASCADE');
link(Student, WaitingList, 'student_id', 'CASCADE');
link(Course, WaitingList, 'course_id', 'CASCADE');
link(Course, Schedule, 'course_id', 'CASCADE');
link(Course, Announcement, 'course_id', 'CASCADE');

module.exports = {
  sequelize, User, Student, Professor, Course, Semester, Enrollment,
  WaitingList, Schedule, Department, Announcement, Assessment, ...analytics,
};
