const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('Lesson', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING, allowNull: false },
    contentType: { type: DataTypes.ENUM('text','video','code'), defaultValue: 'text' },
    content: { type: DataTypes.TEXT }  // could be markdown, URL for video, or instructions
  }, {
    timestamps: true
  });
};
