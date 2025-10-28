const mongoose = require('mongoose');

const ElementSchema = new mongoose.Schema({
  flowId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Flow',
    required: true,
  },
  instanceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Instance',
  },
  type: { type: String, required: true },
  position: new mongoose.Schema({
    x: { type: Number, required: true },
    y: { type: Number, required: true },
  }, { _id: false }),
  dimensions: new mongoose.Schema({
    width: { type: Number },
    height: { type: Number },
  }, { _id: false }),
  data: { type: Object },
  // Для вложенных узлов
  parentNode: { type: String },
  extent: { type: String },
  // Для связей (ребер)
  source: { type: String },
  target: { type: String },
  testCases: { type: [String], default: [] },
});

// Ensure virtuals are included when converting to JSON
ElementSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id; // Explicitly map _id to id
    delete ret._id; // Remove _id
    delete ret.__v; // Remove __v
  }
});

// Create a compound index for querying by flowId and a 2d index for spatial queries
ElementSchema.index({ flowId: 1, position: '2d' });

// Create an index for finding children of a parent
ElementSchema.index({ parentNode: 1 });

module.exports = mongoose.model('Element', ElementSchema);