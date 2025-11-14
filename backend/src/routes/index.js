const { Router } = require("express");
const authRoutes = require("./auth.routes");
const userRoutes = require("./user.routes");
const transactionRoutes = require("./transaction.routes");
const slotRoutes = require("./slot.routes");
const lotteryRoutes = require("./lottery.routes");
const adminRoutes = require("./admin.routes");
const controlCenterRoutes = require("./controlCenter.routes");

const router = Router();

router.use("/auth", authRoutes);
router.use("/user", userRoutes);
router.use("/transaction", transactionRoutes);
router.use("/slots", slotRoutes);
router.use("/lottery", lotteryRoutes);
router.use("/admin/control-center", controlCenterRoutes);
router.use("/admin", adminRoutes);

module.exports = router;
