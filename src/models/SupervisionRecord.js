const mongoose = require('mongoose');

const supervisionRecordSchema = new mongoose.Schema({
  supervisionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supervision',
    required: true,
    index: true
  },
  province: {
    type: String,
    required: true,
    index: true
  },
  supervisor: {
    type: String,
    required: true,
    trim: true
  },
  contactPerson: {
    type: String,
    required: true,
    trim: true
  },
  contactPhone: {
    type: String,
    required: true,
    trim: true
  },
  contactEmail: {
    type: String,
    trim: true
  },
  organization: {
    type: String,
    trim: true
  },
  supervisedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  method: {
    type: String,
    enum: ['电话', '邮件', '现场', '视频会议', '其他'],
    default: '电话'
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  response: {
    type: String,
    trim: true
  },
  followUpDate: {
    type: Date
  },
  followUpStatus: {
    type: String,
    enum: ['待跟进', '已跟进', '无需跟进'],
    default: '待跟进'
  },
  resultStatus: {
    type: String,
    enum: ['承诺补报', '已补报', '无法补报', '需协调', '其他'],
    default: '其他'
  },
  createdBy: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

supervisionRecordSchema.index({ supervisionId: 1, supervisedAt: -1 });
supervisionRecordSchema.index({ province: 1, supervisedAt: -1 });
supervisionRecordSchema.index({ followUpStatus: 1, followUpDate: 1 });

module.exports = mongoose.model('SupervisionRecord', supervisionRecordSchema);
