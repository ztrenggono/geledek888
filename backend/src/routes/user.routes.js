const { Router } = require('express');
const controller = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.use(authenticate);

router.get('/profile', controller.getProfile);
router.put('/profile', controller.updateProfile);
router.get('/balance', controller.getBalance);
router.get('/transactions', controller.getTransactions);
router.post('/enable-2fa', controller.enableTwoFactor);
router.post('/verify-2fa', controller.verifyTwoFactor);

module.exports = router;
