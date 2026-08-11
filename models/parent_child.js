const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('ParentChild', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    parentId: { type: DataTypes.INTEGER, allowNull: false },
    childId: { type: DataTypes.INTEGER, allowNull: false }
  }, {
    timestamps: true
  });
};
