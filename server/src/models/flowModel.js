const mongoose = require('mongoose');

const FlowSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name for the flow.'],
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Flow', FlowSchema);
