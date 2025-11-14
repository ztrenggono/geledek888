const { Router } = require('express');
const controller = require('../controllers/transaction.controller');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.use(authenticate);

router.post('/deposit', controller.deposit);
router.post('/withdraw', controller.withdraw);
router.get('/history', controller.history);
router.get('/:id', controller.getTransaction);

module.exports = router;
