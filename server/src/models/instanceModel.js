const mongoose = require('mongoose');

const InstanceSchema = new mongoose.Schema({
  type: { type: String, required: true },
  name: { type: String, required: true },
  data: { type: Object },
    children: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Instance'
    }],
    order: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
});

InstanceSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
  }
});

module.exports = mongoose.model('Instance', InstanceSchema);
