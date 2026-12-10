import mongoose from 'mongoose';

const scanEventSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
  ipHash: { type: String },
  userAgent: String,
  createdAt: { type: Date, default: Date.now }
});

scanEventSchema.index({ item: 1, createdAt: -1 });

export const ScanEvent = mongoose.model('ScanEvent', scanEventSchema);
