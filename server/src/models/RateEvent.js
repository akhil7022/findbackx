import mongoose from 'mongoose';

const rateEventSchema = new mongoose.Schema({
  bucket: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 86400 }
});

rateEventSchema.index({ bucket: 1, createdAt: 1 });

export const RateEvent = mongoose.model('RateEvent', rateEventSchema);
