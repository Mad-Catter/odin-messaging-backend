const { Router } = require('express');
const sessionController = require('../controllers/sessionController');

const sessionRouter = Router();

sessionRouter.post('/', sessionController.postSession);

module.exports = sessionRouter;
