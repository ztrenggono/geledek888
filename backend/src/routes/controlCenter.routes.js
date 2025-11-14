const { Router } = require("express");
const controller = require("../controllers/controlCenter.controller");
const { authenticate, authorize } = require("../middleware/auth");

const router = Router();

router.use(authenticate, authorize("admin"));

router.get("/snapshot", controller.getSnapshot);
router.get("/finance", controller.getFinance);
router.post("/finance/:id/decision", controller.decideFinance);
router.get("/jackpots", controller.listJackpots);
router.post("/jackpots", controller.upsertJackpot);
router.post("/jackpots/:id/reset", controller.resetJackpot);

module.exports = router;
