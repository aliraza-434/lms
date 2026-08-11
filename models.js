const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const storage = process.env.DATABASE_STORAGE || path.join(__dirname, 'data', 'lms.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false
});

const User = require('./models/user')(sequelize);
const Course = require('./models/course')(sequelize);
const Module = require('./models/module')(sequelize);
const Lesson = require('./models/lesson')(sequelize);
const Enrollment = require('./models/enrollment')(sequelize);
const ParentChild = require('./models/parent_child')(sequelize);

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

// Parent-child relationships (self-referential through table)
User.belongsToMany(User, { through: ParentChild, as: 'Children', foreignKey: 'parentId', otherKey: 'childId' });
User.belongsToMany(User, { through: ParentChild, as: 'Parents', foreignKey: 'childId', otherKey: 'parentId' });

module.exports = {
  sequelize,
  User,
  Course,
  Module,
  Lesson,
  Enrollment,
  ParentChild
};
