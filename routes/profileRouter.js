const { Router } = require('express');
const profileController = require('../controllers/profileController');

const profileRouter = Router();

profileRouter.post('/', profileController.postProfile);

module.exports = profileRouter;
