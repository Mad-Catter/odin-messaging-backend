const { Router } = require('express');
const profileController = require('../controllers/profileController');
const verifyUser = require('../middlewares/verifyUser');

const profileRouter = Router();

profileRouter.post('/', profileController.postProfile);

// Verify user is placed here so someone without an account can still post to make a new profile, but everything after this point we want them to be verified.
profileRouter.use(verifyUser);
profileRouter.get('/online', profileController.getOnline);
profileRouter.put('/', profileController.putProfile);
profileRouter.get('/:profileId', profileController.getProfile);
profileRouter.delete('/', profileController.deleteProfile);

module.exports = profileRouter;
