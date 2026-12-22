const { Router } = require('express');
const conversationController = require('../controllers/conversationController');

const conversationRouter = Router();

conversationRouter.post('/', conversationController.postConversation);
conversationRouter.post('/:conversationId', conversationController.postMessage);

module.exports = conversationRouter;
