const { Router } = require("express");
const controller = require("../controllers/admin.controller");
const { authenticate, authorize } = require("../middleware/auth");

const router = Router();

router.use(authenticate, authorize("admin"));

router.get("/users", controller.listUsers);
router.get("/users/:id", controller.getUser);
router.put("/users/:id/status", controller.updateUserStatus);
router.post("/users/:id/adjust-balance", controller.adjustBalance);
router.get("/users/:id/activity", controller.userActivity);

router.post("/slots", controller.createSlot);
router.put("/slots/:id", controller.updateSlot);
router.delete("/slots/:id", controller.deleteSlot);
router.put("/slots/:id/toggle", controller.toggleSlot);

router.post("/lottery/draws", controller.createDraw);
router.put("/lottery/draws/:id", controller.updateDraw);
router.post("/lottery/draws/:id/execute", controller.executeDraw);
router.post("/lottery/draws/:id/publish", controller.publishDraw);

router.get("/withdrawals", controller.listWithdrawals);
router.put("/withdrawals/:id/approve", controller.approveWithdrawal);
router.put("/withdrawals/:id/reject", controller.rejectWithdrawal);

router.get("/deposits", controller.listDeposits);
router.put("/deposits/:id/approve", controller.approveDeposit);
router.put("/deposits/:id/reject", controller.rejectDeposit);
router.get("/financial-report", controller.financialReport);

router.get("/analytics/overview", controller.analyticsOverview);
router.get("/analytics/revenue", controller.revenueAnalytics);
router.get("/analytics/users", controller.userAnalytics);
router.get("/analytics/games", controller.gameAnalytics);

module.exports = router;
