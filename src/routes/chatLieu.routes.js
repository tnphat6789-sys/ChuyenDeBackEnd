const createCrudRouter = require('../utils/crudRouter');
const chatLieuController = require('../controllers/chatLieu.controller');

module.exports = createCrudRouter(chatLieuController);
