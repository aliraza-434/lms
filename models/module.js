const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('Module', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    order: { type: DataTypes.INTEGER, defaultValue: 0 }
  }, {
    timestamps: true
  });
};
