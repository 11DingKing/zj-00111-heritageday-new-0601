const Activity = require("../models/Activity");
const Organization = require("../models/Organization");
const AuditRecord = require("../models/AuditRecord");
const Supervision = require("../models/Supervision");
const SupervisionRecord = require("../models/SupervisionRecord");

exports.getOverview = async (req, res) => {
  try {
    const totalActivities = await Activity.countDocuments({
      status: { $ne: "已驳回" },
    });
    const approvedActivities = await Activity.countDocuments({
      status: "已通过",
      currentStage: "国家备案",
    });
    const welfareActivities = await Activity.countDocuments({
      isWelfare: true,
      status: { $ne: "已驳回" },
    });
    const totalOrganizations = await Organization.countDocuments();
    const pendingActivities = await Activity.countDocuments({
      status: "待审核",
    });
    const rejectedActivities = await Activity.countDocuments({
      status: "已驳回",
    });

    res.json({
      success: true,
      data: {
        totalActivities,
        approvedActivities,
        welfareActivities,
        welfarePercentage:
          totalActivities > 0
            ? ((welfareActivities / totalActivities) * 100).toFixed(1)
            : 0,
        totalOrganizations,
        pendingActivities,
        rejectedActivities,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getByProvince = async (req, res) => {
  try {
    const orgs = await Organization.find({}, "province");
    const provinceOrgMap = {};
    orgs.forEach((org) => {
      if (!provinceOrgMap[org.province]) {
        provinceOrgMap[org.province] = [];
      }
      provinceOrgMap[org.province].push(org._id);
    });

    const result = [];
    for (const province of Object.keys(provinceOrgMap)) {
      const orgIds = provinceOrgMap[province];
      const total = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: { $ne: "已驳回" },
      });
      const approved = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: "已通过",
        currentStage: "国家备案",
      });
      const welfare = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        isWelfare: true,
        status: { $ne: "已驳回" },
      });
      const pending = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: "待审核",
      });

      result.push({
        province,
        total,
        approved,
        welfare,
        pending,
        orgCount: orgIds.length,
      });
    }

    result.sort((a, b) => b.total - a.total);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getByType = async (req, res) => {
  try {
    const types = [
      "展览",
      "讲座",
      "研学",
      "普法",
      "文创展示",
      "互动体验",
      "其他",
    ];
    const result = [];

    for (const type of types) {
      const total = await Activity.countDocuments({
        type,
        status: { $ne: "已驳回" },
      });
      const approved = await Activity.countDocuments({
        type,
        status: "已通过",
        currentStage: "国家备案",
      });
      const welfare = await Activity.countDocuments({
        type,
        isWelfare: true,
        status: { $ne: "已驳回" },
      });

      result.push({ type, total, approved, welfare });
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getByFormat = async (req, res) => {
  try {
    const formats = ["线上", "线下", "线上线下结合"];
    const result = [];

    for (const format of formats) {
      const total = await Activity.countDocuments({
        format,
        status: { $ne: "已驳回" },
      });
      const approved = await Activity.countDocuments({
        format,
        status: "已通过",
        currentStage: "国家备案",
      });

      result.push({ format, total, approved });
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAuditEfficiency = async (req, res) => {
  try {
    const auditRecords = await AuditRecord.find({}).sort({ auditedAt: 1 });
    const activitiesMap = {};

    const abnormalKeywords = [
      "工程故障",
      "系统故障",
      "技术故障",
      "服务器故障",
      "网络故障",
    ];

    for (const record of auditRecords) {
      const activityId = record.activityId.toString();
      if (!activitiesMap[activityId]) {
        activitiesMap[activityId] = [];
      }
      activitiesMap[activityId].push(record);
    }

    const stageDurations = {
      单位自审: [],
      省级复审: [],
      国家备案: [],
    };

    for (const activityId of Object.keys(activitiesMap)) {
      const records = activitiesMap[activityId];
      records.sort((a, b) => new Date(a.auditedAt) - new Date(b.auditedAt));

      const activity =
        await Activity.findById(activityId).select("submittedAt");
      if (!activity) continue;

      let lastTime = new Date(activity.submittedAt);

      for (const record of records) {
        const hasAbnormalReason =
          record.reason &&
          abnormalKeywords.some((keyword) => record.reason.includes(keyword));
        if (hasAbnormalReason) {
          lastTime = new Date(record.auditedAt);
          continue;
        }

        const duration =
          (new Date(record.auditedAt) - lastTime) / (1000 * 60 * 60 * 24);
        if (duration > 0 && duration < 30) {
          stageDurations[record.stage].push(duration);
        }
        lastTime = new Date(record.auditedAt);
      }
    }

    const result = {};
    for (const stage of Object.keys(stageDurations)) {
      const durations = stageDurations[stage];
      if (durations.length > 0) {
        const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
        result[stage] = {
          avgDays: avg.toFixed(1),
          count: durations.length,
        };
      } else {
        result[stage] = {
          avgDays: 0,
          count: 0,
        };
      }
    }

    const allDurations = [
      ...stageDurations["单位自审"],
      ...stageDurations["省级复审"],
      ...stageDurations["国家备案"],
    ];
    const totalAvg =
      allDurations.length > 0
        ? allDurations.reduce((a, b) => a + b, 0) / allDurations.length
        : 0;

    res.json({
      success: true,
      data: {
        stageAvg: result,
        totalAvgDays: totalAvg.toFixed(1),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getSupervisionOverview = async (req, res) => {
  try {
    const totalSupervisions = await Supervision.countDocuments();
    const pendingSupervisions = await Supervision.countDocuments({
      status: { $in: ["待督办", "督办中"] },
    });
    const completedSupervisions = await Supervision.countDocuments({
      status: "已完成",
    });
    const urgentSupervisions = await Supervision.countDocuments({
      urgencyLevel: { $in: ["特急", "紧急"] },
      status: { $in: ["待督办", "督办中"] },
    });
    const totalRecords = await SupervisionRecord.countDocuments();
    const totalExpected = await Supervision.aggregate([
      { $group: { _id: null, total: { $sum: "$expectedCount" } } },
    ]);
    const totalSubmitted = await Supervision.aggregate([
      { $group: { _id: null, total: { $sum: "$submittedCount" } } },
    ]);
    const totalRemaining = await Supervision.aggregate([
      { $group: { _id: null, total: { $sum: "$remainingCount" } } },
    ]);
    const totalSupervisionCount = await Supervision.aggregate([
      { $group: { _id: null, total: { $sum: "$supervisionCount" } } },
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRecords = await SupervisionRecord.countDocuments({
      supervisedAt: { $gte: today },
    });

    res.json({
      success: true,
      data: {
        totalSupervisions,
        pendingSupervisions,
        completedSupervisions,
        urgentSupervisions,
        totalRecords,
        todayRecords,
        totalExpected: totalExpected[0]?.total || 0,
        totalSubmitted: totalSubmitted[0]?.total || 0,
        totalRemaining: totalRemaining[0]?.total || 0,
        totalSupervisionCount: totalSupervisionCount[0]?.total || 0,
        completionRate:
          totalExpected[0]?.total > 0
            ? (
                ((totalSubmitted[0]?.total || 0) / totalExpected[0].total) *
                100
              ).toFixed(1)
            : 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getByProvinceWithSupervision = async (req, res) => {
  try {
    const orgs = await Organization.find({}, "province");
    const provinceOrgMap = {};
    orgs.forEach((org) => {
      if (!provinceOrgMap[org.province]) {
        provinceOrgMap[org.province] = [];
      }
      provinceOrgMap[org.province].push(org._id);
    });

    const result = [];
    for (const province of Object.keys(provinceOrgMap)) {
      const orgIds = provinceOrgMap[province];
      const total = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: { $ne: "已驳回" },
      });
      const approved = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: "已通过",
        currentStage: "国家备案",
      });
      const welfare = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        isWelfare: true,
        status: { $ne: "已驳回" },
      });
      const pending = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: "待审核",
      });

      const supervision = await Supervision.findOne({
        province,
        status: { $in: ["待督办", "督办中", "已完成"] },
      }).sort({ createdAt: -1 });

      const supervisionRecords = supervision
        ? await SupervisionRecord.countDocuments({
            supervisionId: supervision._id,
          })
        : 0;

      result.push({
        province,
        total,
        approved,
        welfare,
        pending,
        orgCount: orgIds.length,
        supervision: supervision
          ? {
              id: supervision._id,
              expectedCount: supervision.expectedCount,
              submittedCount: supervision.submittedCount,
              remainingCount: supervision.remainingCount,
              approvedCount: supervision.approvedCount,
              pendingCount: supervision.pendingCount,
              deadline: supervision.deadline,
              urgencyLevel: supervision.urgencyLevel,
              status: supervision.status,
              supervisionCount: supervision.supervisionCount,
              lastSupervisedAt: supervision.lastSupervisedAt,
              recordCount: supervisionRecords,
              primaryContact: supervision.primaryContact,
              completionRate:
                supervision.expectedCount > 0
                  ? (
                      (supervision.submittedCount / supervision.expectedCount) *
                      100
                    ).toFixed(1)
                  : 0,
            }
          : null,
      });
    }

    result.sort((a, b) => {
      if (a.supervision && b.supervision) {
        const urgencyOrder = { 特急: 0, 紧急: 1, 一般: 2 };
        if (
          urgencyOrder[a.supervision.urgencyLevel] !==
          urgencyOrder[b.supervision.urgencyLevel]
        ) {
          return (
            urgencyOrder[a.supervision.urgencyLevel] -
            urgencyOrder[b.supervision.urgencyLevel]
          );
        }
        return b.supervision.remainingCount - a.supervision.remainingCount;
      }
      if (a.supervision && !b.supervision) return -1;
      if (!a.supervision && b.supervision) return 1;
      return b.total - a.total;
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getSupervisionTrend = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const result = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dayRecords = await SupervisionRecord.countDocuments({
        supervisedAt: { $gte: date, $lt: nextDate },
      });

      const dayCompleted = await Supervision.countDocuments({
        completedAt: { $gte: date, $lt: nextDate },
      });

      const dayGenerated = await Supervision.countDocuments({
        createdAt: { $gte: date, $lt: nextDate },
      });

      result.push({
        date: date.toISOString().split("T")[0],
        records: dayRecords,
        completed: dayCompleted,
        generated: dayGenerated,
      });
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
