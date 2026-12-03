'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Task',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      title: {
        type: DataTypes.STRING(500),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 500] },
      },
      completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'Tasks' },
  );
