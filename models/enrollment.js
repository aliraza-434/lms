const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('Enrollment', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    status: { type: DataTypes.ENUM('active','completed','cancelled'), defaultValue: 'active' },
    progressPercent: { type: DataTypes.INTEGER, defaultValue: 0 }
  }, {
    timestamps: true
  });
};
