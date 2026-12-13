const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required.'],
      trim: true,
      minlength: [2, 'Organization name must be at least 2 characters.'],
      maxlength: [100, 'Organization name cannot exceed 100 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters.'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

organizationSchema.index({ name: 1 });

module.exports = mongoose.model('Organization', organizationSchema);
