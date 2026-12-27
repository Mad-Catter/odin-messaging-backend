const { Router } = require('express');
const conversationController = require('../controllers/conversationController');

const conversationRouter = Router();
conversationRouter.get('/list', conversationController.getList);
conversationRouter.get('/:conversationId', conversationController.getConversation);
conversationRouter.post('/', conversationController.postConversation);
conversationRouter.post('/:conversationId', conversationController.postMessage);
conversationRouter.delete('/:conversationId', conversationController.deleteConversation);

conversationRouter.delete('/:conversationId/:messageId', conversationController.deleteMessage);

module.exports = conversationRouter;
