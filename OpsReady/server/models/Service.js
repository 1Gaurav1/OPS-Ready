const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required.'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters.'],
      maxlength: [120, 'Service name cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters.'],
      default: '',
    },
    owner: {
      type: String,
      trim: true,
      maxlength: [120, 'Owner cannot exceed 120 characters.'],
      default: '',
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required.'],
      index: true,
    },
    environment: {
      type: String,
      enum: ['production', 'staging', 'development'],
      default: 'production',
      index: true,
    },
    repositoryUrl: {
      type: String,
      trim: true,
      default: '',
    },
    technology: {
      type: String,
      trim: true,
      maxlength: [120, 'Technology stack cannot exceed 120 characters.'],
      default: '',
    },
    healthCheckUrl: {
      type: String,
      trim: true,
      default: '',
    },
    runbookUrl: {
      type: String,
      trim: true,
      default: '',
    },
    rollbackInstructions: {
      type: String,
      trim: true,
      maxlength: [2000, 'Rollback instructions cannot exceed 2000 characters.'],
      default: '',
    },
    monitoringConfigured: {
      type: Boolean,
      default: false,
    },
    deploymentPipelineConfigured: {
      type: Boolean,
      default: false,
    },
    alertContact: {
      type: String,
      trim: true,
      maxlength: [160, 'Alert contact cannot exceed 160 characters.'],
      default: '',
    },
    dependencies: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ organization: 1, name: 1, environment: 1 }, { unique: true });

module.exports = mongoose.model('Service', serviceSchema);
