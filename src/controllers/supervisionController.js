const Supervision = require('../models/Supervision');
const SupervisionRecord = require('../models/SupervisionRecord');
const Activity = require('../models/Activity');
const Organization = require('../models/Organization');
const Reminder = require('../models/Reminder');

exports.getProvinceProgress = async (req, res) => {
  try {
    const { deadline, expectedBase = 5 } = req.query;
    
    const defaultDeadline = new Date();
    defaultDeadline.setDate(defaultDeadline.getDate() + 7);
    const targetDeadline = deadline ? new Date(deadline) : defaultDeadline;
    
    const provinces = await Organization.distinct('province');
    const result = [];
    
    for (const province of provinces) {
      const orgs = await Organization.find({ province }).select('_id contactPerson contactPhone contactEmail name');
      const orgIds = orgs.map(o => o._id);
      
      const primaryOrg = orgs.find(o => o.type === '文物部门') || orgs[0];
      
      const submittedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds }
      });
      
      const approvedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '已通过',
        currentStage: '国家备案'
      });
      
      const pendingCount = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '待审核'
      });
      
      const expectedCount = Math.max(expectedBase, orgs.length * 2);
      const remainingCount = Math.max(0, expectedCount - submittedCount);
      
      const urgencyLevel = Supervision.calculateUrgency(targetDeadline, remainingCount);
      
      const lastActivity = await Activity.findOne({
        organizationId: { $in: orgIds }
      }).sort({ submittedAt: -1 });
      
      result.push({
        province,
        orgCount: orgs.length,
        expectedCount,
        submittedCount,
        approvedCount,
        pendingCount,
        remainingCount,
        deadline: targetDeadline,
        urgencyLevel,
        lastSubmitDate: lastActivity ? lastActivity.submittedAt : null,
        primaryContact: primaryOrg ? {
          name: primaryOrg.contactPerson,
          phone: primaryOrg.contactPhone,
          email: primaryOrg.contactEmail,
          organization: primaryOrg.name
        } : null
      });
    }
    
    result.sort((a, b) => {
      const urgencyOrder = { '特急': 0, '紧急': 1, '一般': 2 };
      if (urgencyOrder[a.urgencyLevel] !== urgencyOrder[b.urgencyLevel]) {
        return urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel];
      }
      return b.remainingCount - a.remainingCount;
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

exports.generateSupervisionList = async (req, res) => {
  try {
    const { deadline, expectedBase = 5, onlyPending = true } = req.body;
    
    const defaultDeadline = new Date();
    defaultDeadline.setDate(defaultDeadline.getDate() + 7);
    const targetDeadline = deadline ? new Date(deadline) : defaultDeadline;
    
    const provinces = await Organization.distinct('province');
    const createdSupervisions = [];
    const skipped = [];
    
    for (const province of provinces) {
      const orgs = await Organization.find({ province }).select('_id contactPerson contactPhone contactEmail name type');
      const orgIds = orgs.map(o => o._id);
      
      const primaryOrg = orgs.find(o => o.type === '文物部门') || orgs[0];
      
      const submittedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds }
      });
      
      const approvedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '已通过',
        currentStage: '国家备案'
      });
      
      const pendingCount = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '待审核'
      });
      
      const expectedCount = Math.max(expectedBase, orgs.length * 2);
      const remainingCount = Math.max(0, expectedCount - submittedCount);
      
      if (onlyPending && remainingCount === 0) {
        skipped.push({ province, reason: '已完成报送' });
        continue;
      }
      
      let supervision = await Supervision.findOne({
        province,
        status: { $in: ['待督办', '督办中'] }
      });
      
      if (supervision) {
        supervision.expectedCount = expectedCount;
        supervision.submittedCount = submittedCount;
        supervision.approvedCount = approvedCount;
        supervision.pendingCount = pendingCount;
        supervision.deadline = targetDeadline;
        supervision.primaryContact = primaryOrg ? {
          name: primaryOrg.contactPerson,
          phone: primaryOrg.contactPhone,
          email: primaryOrg.contactEmail,
          organization: primaryOrg.name
        } : null;
      } else {
        supervision = new Supervision({
          province,
          expectedCount,
          submittedCount,
          approvedCount,
          pendingCount,
          deadline: targetDeadline,
          autoGenerated: true,
          primaryContact: primaryOrg ? {
            name: primaryOrg.contactPerson,
            phone: primaryOrg.contactPhone,
            email: primaryOrg.contactEmail,
            organization: primaryOrg.name
          } : null
        });
      }
      
      await supervision.save();
      await supervision.populate('recordIds reminderIds');
      createdSupervisions.push(supervision);
    }
    
    createdSupervisions.sort((a, b) => {
      const urgencyOrder = { '特急': 0, '紧急': 1, '一般': 2 };
      if (urgencyOrder[a.urgencyLevel] !== urgencyOrder[b.urgencyLevel]) {
        return urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel];
      }
      return b.remainingCount - a.remainingCount;
    });
    
    res.json({
      success: true,
      data: {
        generated: createdSupervisions,
        skipped,
        total: createdSupervisions.length
      },
      message: `已生成 ${createdSupervisions.length} 条督办记录，跳过 ${skipped.length} 条`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getSupervisionList = async (req, res) => {
  try {
    const {
      province,
      urgencyLevel,
      status,
      page = 1,
      limit = 20,
      sortBy = 'urgency',
      sortOrder = 'desc'
    } = req.query;
    
    const filter = {};
    if (province) filter.province = province;
    if (urgencyLevel) filter.urgencyLevel = urgencyLevel;
    if (status) filter.status = status;
    
    let sort = {};
    if (sortBy === 'urgency') {
      sort = { urgencyLevel: sortOrder === 'desc' ? 1 : -1, remainingCount: -1 };
    } else if (sortBy === 'deadline') {
      sort = { deadline: sortOrder === 'desc' ? -1 : 1 };
    } else if (sortBy === 'supervisionCount') {
      sort = { supervisionCount: sortOrder === 'desc' ? -1 : 1, lastSupervisedAt: -1 };
    } else {
      sort = { createdAt: -1 };
    }
    
    const supervisions = await Supervision.find(filter)
      .populate('recordIds')
      .populate('reminderIds')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await Supervision.countDocuments(filter);
    
    res.json({
      success: true,
      data: supervisions,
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

exports.getSupervisionById = async (req, res) => {
  try {
    const supervision = await Supervision.findById(req.params.id)
      .populate('recordIds')
      .populate('reminderIds');
    
    if (!supervision) {
      return res.status(404).json({
        success: false,
        message: '督办记录不存在'
      });
    }
    
    const orgs = await Organization.find({ province: supervision.province });
    const orgIds = orgs.map(o => o._id);
    
    const recentActivities = await Activity.find({
      organizationId: { $in: orgIds }
    })
      .populate('organizationId', 'name')
      .sort({ submittedAt: -1 })
      .limit(10);
    
    res.json({
      success: true,
      data: {
        ...supervision.toObject(),
        recentActivities,
        organizations: orgs
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.addSupervisionRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      supervisor,
      contactPerson,
      contactPhone,
      contactEmail,
      organization,
      supervisedAt,
      method,
      content,
      response,
      followUpDate,
      followUpStatus,
      resultStatus,
      createdBy,
      sendReminder = false,
      reminderMessage
    } = req.body;
    
    const supervision = await Supervision.findById(id);
    if (!supervision) {
      return res.status(404).json({
        success: false,
        message: '督办记录不存在'
      });
    }
    
    const record = new SupervisionRecord({
      supervisionId: id,
      province: supervision.province,
      supervisor,
      contactPerson,
      contactPhone,
      contactEmail,
      organization,
      supervisedAt: supervisedAt || new Date(),
      method,
      content,
      response,
      followUpDate,
      followUpStatus,
      resultStatus,
      createdBy
    });
    
    await record.save();
    
    supervision.supervisionCount += 1;
    supervision.lastSupervisedAt = record.supervisedAt;
    supervision.recordIds.push(record._id);
    if (supervision.status === '待督办') {
      supervision.status = '督办中';
    }
    await supervision.save();
    
    if (sendReminder) {
      const reminder = new Reminder({
        province: supervision.province,
        type: '活动催报',
        message: reminderMessage || `【督办提醒】请加快活动申报进度，确保在 ${supervision.deadline.toLocaleDateString()} 前完成 ${supervision.expectedCount} 个活动的报送工作。目前还差 ${supervision.remainingCount} 个。`
      });
      await reminder.save();
      supervision.reminderIds.push(reminder._id);
      await supervision.save();
    }
    
    await supervision.populate('recordIds reminderIds');
    
    res.json({
      success: true,
      data: supervision,
      message: '督办记录已添加'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

exports.updateSupervision = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, deadline, expectedCount } = req.body;
    
    const supervision = await Supervision.findById(id);
    if (!supervision) {
      return res.status(404).json({
        success: false,
        message: '督办记录不存在'
      });
    }
    
    if (status !== undefined) supervision.status = status;
    if (notes !== undefined) supervision.notes = notes;
    if (deadline !== undefined) supervision.deadline = new Date(deadline);
    if (expectedCount !== undefined) supervision.expectedCount = expectedCount;
    
    if (status === '已完成' && !supervision.completedAt) {
      supervision.completedAt = new Date();
    }
    
    await supervision.save();
    await supervision.populate('recordIds reminderIds');
    
    res.json({
      success: true,
      data: supervision,
      message: '督办信息已更新'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

exports.refreshSupervisionProgress = async (req, res) => {
  try {
    const { id } = req.params;
    
    const supervision = await Supervision.findById(id);
    if (!supervision) {
      return res.status(404).json({
        success: false,
        message: '督办记录不存在'
      });
    }
    
    const orgs = await Organization.find({ province: supervision.province }).select('_id');
    const orgIds = orgs.map(o => o._id);
    
    const submittedCount = await Activity.countDocuments({
      organizationId: { $in: orgIds }
    });
    
    const approvedCount = await Activity.countDocuments({
      organizationId: { $in: orgIds },
      status: '已通过',
      currentStage: '国家备案'
    });
    
    const pendingCount = await Activity.countDocuments({
      organizationId: { $in: orgIds },
      status: '待审核'
    });
    
    supervision.submittedCount = submittedCount;
    supervision.approvedCount = approvedCount;
    supervision.pendingCount = pendingCount;
    
    await supervision.save();
    await supervision.populate('recordIds reminderIds');
    
    res.json({
      success: true,
      data: supervision,
      message: '督办进度已刷新'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.refreshAllSupervisions = async (req, res) => {
  try {
    const supervisions = await Supervision.find({
      status: { $in: ['待督办', '督办中'] }
    });
    
    const updated = [];
    for (const supervision of supervisions) {
      const orgs = await Organization.find({ province: supervision.province }).select('_id');
      const orgIds = orgs.map(o => o._id);
      
      const submittedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds }
      });
      
      const approvedCount = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '已通过',
        currentStage: '国家备案'
      });
      
      const pendingCount = await Activity.countDocuments({
        organizationId: { $in: orgIds },
        status: '待审核'
      });
      
      supervision.submittedCount = submittedCount;
      supervision.approvedCount = approvedCount;
      supervision.pendingCount = pendingCount;
      
      await supervision.save();
      updated.push(supervision);
    }
    
    res.json({
      success: true,
      data: {
        updated,
        count: updated.length
      },
      message: `已刷新 ${updated.length} 条督办记录`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

exports.getSupervisionRecords = async (req, res) => {
  try {
    const {
      supervisionId,
      province,
      supervisor,
      resultStatus,
      followUpStatus,
      page = 1,
      limit = 20
    } = req.query;
    
    const filter = {};
    if (supervisionId) filter.supervisionId = supervisionId;
    if (province) filter.province = province;
    if (supervisor) filter.supervisor = supervisor;
    if (resultStatus) filter.resultStatus = resultStatus;
    if (followUpStatus) filter.followUpStatus = followUpStatus;
    
    const records = await SupervisionRecord.find(filter)
      .populate('supervisionId', 'province status urgencyLevel')
      .sort({ supervisedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await SupervisionRecord.countDocuments(filter);
    
    res.json({
      success: true,
      data: records,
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

exports.updateFollowUpStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { followUpStatus, followUpNotes } = req.body;
    
    const record = await SupervisionRecord.findByIdAndUpdate(
      id,
      { followUpStatus },
      { new: true, runValidators: true }
    );
    
    if (!record) {
      return res.status(404).json({
        success: false,
        message: '督办记录不存在'
      });
    }
    
    res.json({
      success: true,
      data: record,
      message: '跟进状态已更新'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

exports.deleteSupervision = async (req, res) => {
  try {
    const { id } = req.params;
    
    const supervision = await Supervision.findById(id);
    if (!supervision) {
      return res.status(404).json({
        success: false,
        message: '督办记录不存在'
      });
    }
    
    await SupervisionRecord.deleteMany({ supervisionId: id });
    
    await Supervision.findByIdAndDelete(id);
    
    res.json({
      success: true,
      message: '督办记录已删除'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
