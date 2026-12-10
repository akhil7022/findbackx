import mongoose from 'mongoose';

const claimSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
  claimToken: { type: String, required: true, unique: true, index: true },
  referenceNumber: { type: String, unique: true, sparse: true, index: true },
  idempotencyKey: { type: String, unique: true, sparse: true },
  claimant: {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: String,
    studentId: String
  },
  answers: [{ question: String, answer: String, _id: false }],
  message: String,
  evidenceGridFsId: { type: mongoose.Schema.Types.ObjectId },
  status: { type: String, enum: ['pending','approved','rejected','withdrawn','superseded','returned'], default: 'pending', index: true },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  decisionNote: String,
  decidedAt: Date,
  returnedAt: Date
}, { timestamps: true });

claimSchema.index({ item: 1, status: 1 });
claimSchema.index({ 'claimant.email': 1, item: 1 });

export const Claim = mongoose.model('Claim', claimSchema);
