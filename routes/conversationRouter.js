const { Router } = require('express');
const conversationController = require('../controllers/conversationController');

const conversationRouter = Router();
conversationRouter.get('/list', conversationController.getList);
conversationRouter.get('/:conversationId', conversationController.getConversation);
conversationRouter.post('/', conversationController.postConversation);
conversationRouter.post('/:conversationId', conversationController.postMessage);

module.exports = conversationRouter;
