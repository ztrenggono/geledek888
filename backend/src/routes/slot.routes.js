const { Router } = require('express');
const controller = require('../controllers/slot.controller');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.get('/', controller.listGames);
router.get('/history', authenticate, controller.history);
router.get('/:id/leaderboard', controller.leaderboard);
router.get('/:id', controller.getGame);
router.post('/:id/spin', authenticate, controller.spin);

module.exports = router;
