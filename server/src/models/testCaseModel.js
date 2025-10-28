const mongoose = require('mongoose');

// Define a schema for the elements that can be nested
const elementSchema = new mongoose.Schema({
  nodeId: {
    type: String,
    required: true,
  },
  sequenceNumber: {
    type: Number,
    required: true,
  },
});

// Add the recursive field. This allows elements to contain other elements.
elementSchema.add({
  elements: {
    folderElements: [elementSchema],
    testcaseElements: [elementSchema],
  },
});

const testCaseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Test case must have a name'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  elements: {
    folderElements: [elementSchema],
    testcaseElements: [elementSchema],
  },
  steps: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Element',
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const TestCase = mongoose.model('TestCase', testCaseSchema);

module.exports = TestCase;
