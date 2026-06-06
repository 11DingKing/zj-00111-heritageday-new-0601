const Reminder = require('../models/Reminder');
const Activity = require('../models/Activity');
const Organization = require('../models/Organization');

exports.createReminder = async (req, res) => {
  try {
    const reminder = new Reminder(req.body);
    await reminder.save();
    res.status(201).json({
      success: true,
      data: reminder,
      message: '提醒创建成功'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

exports.getReminders = async (req, res) => {
  try {
    const { province, type, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    
    if (province) filter.province = province;
    if (type) filter.type = type;
    if (status) filter.status = status;

    const reminders = await Reminder.find(filter)
      .sort({ remindedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Reminder.countDocuments(filter);

    res.json({
      success: true,
      data: reminders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.confirmReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findByIdAndUpdate(
      req.params.id,
      { status: '已确认' },
      { new: true }
    );
    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: '提醒不存在'
      });
    }
    res.json({
      success: true,
      data: reminder,
      message: '已确认收到提醒'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.checkPendingProvinces = async (req, res) => {
  try {
    const { daysThreshold = 7 } = req.query;
    
    const provinces = await Organization.distinct('province');
    const result = [];
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);

    for (const province of provinces) {
      const orgs = await Organization.find({ province }).select('_id');
      const orgIds = orgs.map(o => o._id);

      const totalOrgs = orgIds.length;
      const submittedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds }
      });
      
      const pendingActivities = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '待审核'
      });

      const lastActivity = await Activity.findOne({
        organizationId: { $in: orgIds }
      }).sort({ submittedAt: -1 });

      const daysSinceLastSubmit = lastActivity 
        ? Math.floor((new Date() - new Date(lastActivity.submittedAt)) / (1000 * 60 * 60 * 24))
        : null;

      const needsReminder = !lastActivity || daysSinceLastSubmit > daysThreshold;

      result.push({
        province,
        totalOrgs,
        submittedCount,
        pendingActivities,
        lastSubmitDate: lastActivity ? lastActivity.submittedAt : null,
        daysSinceLastSubmit,
        needsReminder,
        suggestion: needsReminder 
          ? `该省已有 ${daysSinceLastSubmit || '超过'} 天未报送活动，建议催报`
          : '报送正常'
      });
    }

    result.sort((a, b) => {
      if (a.needsReminder && !b.needsReminder) return -1;
      if (!a.needsReminder && b.needsReminder) return 1;
      return (b.daysSinceLastSubmit || 999) - (a.daysSinceLastSubmit || 999);
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.batchSendReminders = async (req, res) => {
  try {
    const { provinces, message } = req.body;
    const reminders = [];

    for (const province of provinces) {
      const reminder = new Reminder({
        province,
        type: '活动催报',
        message: message || `请加快活动申报进度，确保文化和自然遗产日活动顺利开展。`
      });
      await reminder.save();
      reminders.push(reminder);
    }

    res.json({
      success: true,
      data: reminders,
      message: `已向 ${provinces.length} 个省份发送催报提醒`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
