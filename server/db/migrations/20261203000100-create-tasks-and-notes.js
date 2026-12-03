'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable('Tasks', {
        id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
        title: { type: Sequelize.STRING(500), allowNull: false },
        completed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        createdAt: { type: Sequelize.DATE, allowNull: false },
        updatedAt: { type: Sequelize.DATE, allowNull: false },
      }, { transaction });
      await queryInterface.createTable('Notes', {
        id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
        title: { type: Sequelize.STRING(200), allowNull: false },
        content: { type: Sequelize.TEXT, allowNull: false, defaultValue: '' },
        color: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'lavender' },
        drawing: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
        createdAt: { type: Sequelize.DATE, allowNull: false },
        updatedAt: { type: Sequelize.DATE, allowNull: false },
      }, { transaction });
    });
  },
  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('Notes', { transaction });
      await queryInterface.dropTable('Tasks', { transaction });
    });
  },
};
