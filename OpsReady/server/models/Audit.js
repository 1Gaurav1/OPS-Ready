const mongoose = require('mongoose');

const checkResultSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    passed: { type: Boolean, required: true },
    pointsEarned: { type: Number, required: true, min: 0 },
    maxPoints: { type: Number, required: true, min: 0 },
    reason: { type: String, default: '' },
  },
  { _id: false }
);

const auditSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Service reference is required.'],
      index: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required.'],
      index: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    classification: {
      type: String,
      enum: ['Excellent', 'Good', 'Needs Attention', 'Critical'],
      required: true,
    },
    passedChecks: {
      type: Number,
      required: true,
      min: 0,
    },
    totalChecks: {
      type: Number,
      required: true,
      min: 1,
    },
    checkResults: {
      type: [checkResultSchema],
      default: [],
    },
    findings: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Finding',
      },
    ],
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

auditSchema.index({ organization: 1, createdAt: -1 });
auditSchema.index({ service: 1, createdAt: -1 });

module.exports = mongoose.model('Audit', auditSchema);
