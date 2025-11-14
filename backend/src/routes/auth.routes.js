const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const { authLimiter } = require('../middleware/rateLimiters');

const router = Router();

router.post('/register', authLimiter, controller.register);
router.post('/login', authLimiter, controller.login);
router.post('/refresh-token', controller.refreshToken);
router.post('/logout', controller.logout);
router.post('/forgot-password', authLimiter, controller.forgotPassword);
router.post('/reset-password', controller.resetPassword);
router.post('/verify-email', controller.verifyEmail);

module.exports = router;
