const express = require("express");
const router = express.Router();
const activityController = require("../controllers/activityController");

router.post("/", activityController.submit);
router.get("/", activityController.getAll);
router.get("/approved", activityController.getApproved);
router.get("/:id", activityController.getById);
router.put("/:id", activityController.update);
router.post("/:id/audit", activityController.audit);
router.post("/:id/resubmit", activityController.resubmit);

module.exports = router;
