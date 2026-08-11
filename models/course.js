const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('Course', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT },
    visibility: { type: DataTypes.ENUM('public','private'), defaultValue: 'private' }
  }, {
    timestamps: true
  });
};
