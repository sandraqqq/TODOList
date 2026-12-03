
const path = require('path');
require('dotenv').config({
  path: path.resolve(__dirname, '..', `.env.${process.env.NODE_ENV || 'development'}`),
});

module.exports = {
  development: {
    use_env_variable: 'DB',
    dialect: 'postgres',
    logging: false,
    seederStorage: 'sequelize',
  },
  test: {
    use_env_variable: 'DB',
    dialect: 'postgres',
    logging: false,
    seederStorage: 'sequelize',
  },
  production: {
    use_env_variable: 'DB',
    dialect: 'postgres',
    logging: false,
    seederStorage: 'sequelize',
  },
};
