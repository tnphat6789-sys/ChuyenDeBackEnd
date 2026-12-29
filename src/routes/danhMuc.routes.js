const createCrudRouter = require('../utils/crudRouter');
const danhMucController = require('../controllers/danhMuc.controller');

module.exports = createCrudRouter(danhMucController);
