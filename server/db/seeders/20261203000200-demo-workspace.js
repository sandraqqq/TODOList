'use strict';

const taskIds = [
  '0d730001-0000-4000-8000-000000000001',
  '0d730001-0000-4000-8000-000000000002',
  '0d730001-0000-4000-8000-000000000003',
  '0d730001-0000-4000-8000-000000000004',
];
const noteIds = [
  '0d730002-0000-4000-8000-000000000001',
  '0d730002-0000-4000-8000-000000000002',
  '0d730002-0000-4000-8000-000000000003',
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkInsert(
        'Tasks',
        [
          {
            id: taskIds[0],
            title: 'Составить спокойный план на неделю',
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
          {
            id: taskIds[1],
            title: 'Выделить 30 минут на новую идею',
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
          {
            id: taskIds[2],
            title: 'Прогуляться и немного перезагрузиться',
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
          {
            id: taskIds[3],
            title: 'Навести порядок на рабочем столе',
            completed: true,
            createdAt: now,
            updatedAt: now,
          },
        ],
        { transaction, ignoreDuplicates: true },
      );
      await queryInterface.bulkInsert(
        'Notes',
        [
          {
            id: noteIds[0],
            title: 'Место для хороших идей',
            content:
              'Не обязательно продумывать всё сразу.\nЗапишите мысль, сделайте набросок и вернитесь к ней позже.',
            color: 'lavender',
            drawing: JSON.stringify([]),
            createdAt: now,
            updatedAt: now,
          },
          {
            id: noteIds[1],
            title: 'Маленькие радости',
            content:
              'Тёплый кофе утром.\nНовая книга.\nПрогулка без телефона.\nВремя на то, что нравится.',
            color: 'peach',
            drawing: JSON.stringify([]),
            createdAt: now,
            updatedAt: now,
          },
          {
            id: noteIds[2],
            title: 'Набросок: горы и тишина',
            content: 'Рисуйте ручкой или карандашом прямо в заметке.',
            color: 'mint',
            drawing: JSON.stringify([
              {
                tool: 'pen',
                color: '#58776a',
                width: 3,
                points: [
                  [0.08, 0.8],
                  [0.35, 0.2],
                  [0.58, 0.8],
                ],
              },
              {
                tool: 'pencil',
                color: '#58776a',
                width: 3,
                points: [
                  [0.4, 0.8],
                  [0.67, 0.3],
                  [0.92, 0.8],
                ],
              },
            ]),
            createdAt: now,
            updatedAt: now,
          },
        ],
        { transaction, ignoreDuplicates: true },
      );
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkDelete(
        'Tasks',
        { id: { [Sequelize.Op.in]: taskIds } },
        { transaction },
      );
      await queryInterface.bulkDelete(
        'Notes',
        { id: { [Sequelize.Op.in]: noteIds } },
        { transaction },
      );
    });
  },
};
