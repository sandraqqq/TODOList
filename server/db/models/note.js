'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Note',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 200] },
      },
      content: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      font: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'sans', validate: { isIn: [['sans', 'serif', 'handwritten', 'mono']] } },
      color: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'lavender' },
      drawing: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
      stickers: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    },
    { tableName: 'Notes' },
  );
