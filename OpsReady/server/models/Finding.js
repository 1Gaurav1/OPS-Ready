const mongoose = require('mongoose');

const findingSchema = new mongoose.Schema(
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
    checkKey: {
      type: String,
      trim: true,
      required: [true, 'Check key is required.'],
    },
    title: {
      type: String,
      required: [true, 'Finding title is required.'],
      trim: true,
      maxlength: [180, 'Finding title cannot exceed 180 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Finding description is required.'],
      trim: true,
      maxlength: [1000, 'Finding description cannot exceed 1000 characters.'],
    },
    category: {
      type: String,
      enum: [
        'ownership',
        'monitoring',
        'health_check',
        'runbook',
        'rollback',
        'deployment',
        'alerting',
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
      index: true,
    },
    recommendedAction: {
      type: String,
      required: [true, 'Recommended action is required.'],
      trim: true,
      maxlength: [1000, 'Recommended action cannot exceed 1000 characters.'],
    },
  },
  {
    timestamps: true,
  }
);

findingSchema.index({ organization: 1, status: 1, severity: 1 });
findingSchema.index({ service: 1, checkKey: 1, status: 1 });

module.exports = mongoose.model('Finding', findingSchema);
