const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const storage = process.env.DATABASE_STORAGE || path.join(__dirname, '..', 'data', 'lms.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false
});

const User = require('./user')(sequelize);
const Course = require('./course')(sequelize);
const Module = require('./module')(sequelize);
const Lesson = require('./lesson')(sequelize);
const Enrollment = require('./enrollment')(sequelize);

// Associations
User.hasMany(Course, { foreignKey: 'createdBy' });
Course.belongsTo(User, { as: 'creator', foreignKey: 'createdBy' });

Course.hasMany(Module, { onDelete: 'cascade' });
Module.belongsTo(Course);

Module.hasMany(Lesson, { onDelete: 'cascade' });
Lesson.belongsTo(Module);

// Enrollment join table: User <-> Course
User.belongsToMany(Course, { through: Enrollment });
Course.belongsToMany(User, { through: Enrollment });

module.exports = {
  sequelize,
  User,
  Course,
  Module,
  Lesson,
  Enrollment
};
