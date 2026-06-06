const Activity = require("../models/Activity");
const AuditRecord = require("../models/AuditRecord");
const Organization = require("../models/Organization");
const Supervision = require("../models/Supervision");

const refreshSupervisionForProvince = async (province) => {
  const supervisions = await Supervision.find({
    province,
    status: { $in: ["待督办", "督办中"] },
  });

  for (const supervision of supervisions) {
    const orgs = await Organization.find({ province }).select("_id");
    const orgIds = orgs.map((o) => o._id);

    const submittedCount = await Activity.countDocuments({
      organizationId: { $in: orgIds },
    });

    const approvedCount = await Activity.countDocuments({
      organizationId: { $in: orgIds },
      status: "已通过",
      currentStage: "国家备案",
    });

    const pendingCount = await Activity.countDocuments({
      organizationId: { $in: orgIds },
      status: "待审核",
    });

    supervision.submittedCount = submittedCount;
    supervision.approvedCount = approvedCount;
    supervision.pendingCount = pendingCount;

    await supervision.save();
  }
};

exports.submit = async (req, res) => {
  try {
    const activity = new Activity({
      ...req.body,
      currentStage: "单位自审",
      status: "待审核",
    });
    await activity.save();

    const org = await Organization.findById(activity.organizationId);
    if (org) {
      await refreshSupervisionForProvince(org.province);
    }

    res.status(201).json({
      success: true,
      data: activity,
      message: "活动申报成功",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAll = async (req, res) => {
  try {
    const {
      province,
      type,
      format,
      isWelfare,
      status,
      currentStage,
      organizationId,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (type) filter.type = type;
    if (format) filter.format = format;
    if (isWelfare !== undefined) filter.isWelfare = isWelfare === "true";
    if (status) filter.status = status;
    if (currentStage) filter.currentStage = currentStage;
    if (organizationId) filter.organizationId = organizationId;

    let orgIds = null;
    if (province) {
      const orgs = await Organization.find({ province }).select("_id");
      orgIds = orgs.map((o) => o._id);
      filter.organizationId = { $in: orgIds };
    }

    const activities = await Activity.find(filter)
      .populate("organizationId", "name type province city")
      .populate("auditRecords")
      .sort({ submittedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Activity.countDocuments(filter);

    res.json({
      success: true,
      data: activities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getById = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id)
      .populate(
        "organizationId",
        "name type province city contactPerson contactPhone",
      )
      .populate("auditRecords");

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "活动不存在",
      });
    }
    res.json({
      success: true,
      data: activity,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.update = async (req, res) => {
  try {
    delete req.body.status;
    delete req.body.currentStage;
    delete req.body.auditRecords;

    const activity = await Activity.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "活动不存在",
      });
    }
    res.json({
      success: true,
      data: activity,
      message: "更新成功",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const nextStage = {
  单位自审: "省级复审",
  省级复审: "国家备案",
  国家备案: "国家备案",
};

exports.audit = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, reason, auditor, stage } = req.body;

    const activity = await Activity.findById(id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "活动不存在",
      });
    }

    if (activity.status !== "待审核") {
      return res.status(400).json({
        success: false,
        message: `活动当前状态为 ${activity.status}，不能审核`,
      });
    }

    if (activity.currentStage !== stage) {
      return res.status(400).json({
        success: false,
        message: `当前审核阶段为 ${activity.currentStage}，不能在 ${stage} 阶段审核`,
      });
    }

    const auditRecord = new AuditRecord({
      activityId: id,
      stage,
      action,
      reason,
      auditor,
    });
    await auditRecord.save();

    let newStatus = activity.status;
    let newStage = activity.currentStage;

    if (action === "通过") {
      newStatus = "已通过";
      if (stage !== "国家备案") {
        newStage = nextStage[stage];
        newStatus = "待审核";
      }
    } else if (action === "退回补充") {
      newStatus = "退回补充";
    } else if (action === "驳回") {
      newStatus = "已驳回";
    }

    activity.status = newStatus;
    activity.currentStage = newStage;
    activity.auditRecords.push(auditRecord._id);
    await activity.save();

    await activity.populate("auditRecords");

    res.json({
      success: true,
      data: activity,
      message: `审核${action}成功`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getApproved = async (req, res) => {
  try {
    const {
      province,
      type,
      format,
      isWelfare,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {
      status: "已通过",
      currentStage: "国家备案",
    };

    if (type) filter.type = type;
    if (format) filter.format = format;
    if (isWelfare !== undefined) filter.isWelfare = isWelfare === "true";

    let orgIds = null;
    if (province) {
      const orgs = await Organization.find({ province }).select("_id");
      orgIds = orgs.map((o) => o._id);
      filter.organizationId = { $in: orgIds };
    }

    const activities = await Activity.find(filter)
      .populate("organizationId", "name province city")
      .sort({ startTime: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Activity.countDocuments(filter);

    res.json({
      success: true,
      data: activities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.resubmit = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const activity = await Activity.findById(id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "活动不存在",
      });
    }

    if (activity.status !== "退回补充" && activity.status !== "已驳回") {
      return res.status(400).json({
        success: false,
        message: "只有退回补充或已驳回的活动才能重新提交",
      });
    }

    let newStage = activity.currentStage;
    if (activity.status === "已驳回") {
      newStage = "单位自审";
    }

    const auditRecord = new AuditRecord({
      activityId: id,
      stage: newStage,
      action: "重新提交",
      reason: reason || "",
      auditor: "申报单位",
    });
    await auditRecord.save();

    activity.status = "待审核";
    activity.currentStage = newStage;
    activity.auditRecords.push(auditRecord._id);
    await activity.save();

    await activity.populate("auditRecords");

    const org = await Organization.findById(activity.organizationId);
    if (org) {
      await refreshSupervisionForProvince(org.province);
    }

    res.json({
      success: true,
      data: activity,
      message: "活动重新提交成功",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
