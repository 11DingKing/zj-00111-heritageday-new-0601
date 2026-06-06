const express = require("express");
const router = express.Router();
const statisticsController = require("../controllers/statisticsController");

router.get("/overview", statisticsController.getOverview);
router.get("/by-province", statisticsController.getByProvince);
router.get("/by-type", statisticsController.getByType);
router.get("/by-format", statisticsController.getByFormat);
router.get("/audit-efficiency", statisticsController.getAuditEfficiency);
router.get(
  "/supervision-overview",
  statisticsController.getSupervisionOverview,
);
router.get(
  "/by-province-supervision",
  statisticsController.getByProvinceWithSupervision,
);
router.get("/supervision-trend", statisticsController.getSupervisionTrend);

module.exports = router;
