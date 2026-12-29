const createCrudRouter = require('../utils/crudRouter');
const thuongHieuController = require('../controllers/thuongHieu.controller');

module.exports = createCrudRouter(thuongHieuController);
