const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('User', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    // Added roles: admin, campus, instructor, student, parent
    role: { type: DataTypes.ENUM('admin','campus','instructor','student','parent'), defaultValue: 'student' }
  }, {
    timestamps: true
  });
};
