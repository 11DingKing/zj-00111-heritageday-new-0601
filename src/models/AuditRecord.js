const mongoose = require("mongoose");

const auditRecordSchema = new mongoose.Schema(
  {
    activityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Activity",
      required: true,
    },
    stage: {
      type: String,
      required: true,
      enum: ["单位自审", "省级复审", "国家备案"],
    },
    action: {
      type: String,
      required: true,
      enum: ["通过", "退回补充", "驳回", "重新提交"],
    },
    reason: {
      type: String,
      trim: true,
    },
    auditor: {
      type: String,
      required: true,
    },
    auditedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

auditRecordSchema.index({ activityId: 1 });
auditRecordSchema.index({ stage: 1 });

module.exports = mongoose.model("AuditRecord", auditRecordSchema);
