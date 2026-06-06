const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['展览', '讲座', '研学', '普法', '文创展示', '互动体验', '其他']
  },
  format: {
    type: String,
    required: true,
    enum: ['线上', '线下', '线上线下结合']
  },
  isWelfare: {
    type: Boolean,
    default: false
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  location: {
    type: String,
    trim: true
  },
  capacity: {
    type: Number,
    min: 0
  },
  description: {
    type: String,
    trim: true
  },
  currentStage: {
    type: String,
    enum: ['单位自审', '省级复审', '国家备案'],
    default: '单位自审'
  },
  status: {
    type: String,
    enum: ['待审核', '已通过', '退回补充', '已驳回'],
    default: '待审核'
  },
  auditRecords: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AuditRecord'
  }],
  submittedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

activitySchema.index({ organizationId: 1 });
activitySchema.index({ status: 1 });
activitySchema.index({ type: 1 });
activitySchema.index({ format: 1 });
activitySchema.index({ isWelfare: 1 });

module.exports = mongoose.model('Activity', activitySchema);
