const createCrudRouter = require('../utils/crudRouter');
const mauSacController = require('../controllers/mauSac.controller');

module.exports = createCrudRouter(mauSacController);
