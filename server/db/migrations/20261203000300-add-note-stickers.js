'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Notes', 'stickers', {
      type: Sequelize.JSONB, allowNull: false, defaultValue: [],
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('Notes', 'stickers');
  },
};
