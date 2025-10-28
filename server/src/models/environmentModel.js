const mongoose = require('mongoose');

const valueSchema = new mongoose.Schema({
  key: { type: String, required: true },
  value: { type: String, required: true },
  type: { type: String, default: 'default' },
  enabled: { type: Boolean, required: false, default: true },
  secret: { type: Boolean, default: false },
}, { _id: false });

const environmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'An environment must have a name'],
    unique: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['env', 'globals'],
    default: 'env',
  },
  values: [valueSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Environment = mongoose.model('Environment', environmentSchema);

module.exports = Environment;
