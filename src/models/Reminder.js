const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  province: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['活动催报', '审核提醒'],
    default: '活动催报'
  },
  message: {
    type: String,
    required: true
  },
  remindedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['已发送', '已确认'],
    default: '已发送'
  }
}, {
  timestamps: true
});

reminderSchema.index({ province: 1 });
reminderSchema.index({ remindedAt: -1 });

module.exports = mongoose.model('Reminder', reminderSchema);
