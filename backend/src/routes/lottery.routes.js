const { Router } = require('express');
const controller = require('../controllers/lottery.controller');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.get('/draws', controller.listDraws);
router.get('/draws/:id/winners', controller.winners);
router.get('/draws/:id', controller.getDraw);
router.get('/results', controller.results);

router.post('/draws/:id/purchase', authenticate, controller.purchaseTicket);
router.get('/tickets', authenticate, controller.myTickets);

module.exports = router;
