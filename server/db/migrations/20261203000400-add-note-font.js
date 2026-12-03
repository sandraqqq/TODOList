'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Notes', 'font', {
      type: Sequelize.STRING(20), allowNull: false, defaultValue: 'sans',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('Notes', 'font');
  },
};
