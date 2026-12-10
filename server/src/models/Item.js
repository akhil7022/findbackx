import mongoose from 'mongoose';

const photoSub = new mongoose.Schema({
  gridFsId: { type: mongoose.Schema.Types.ObjectId, required: true },
  thumbGridFsId: { type: mongoose.Schema.Types.ObjectId },
  filename: { type: String, required: true },
  contentType: { type: String, required: true },
  width: { type: Number, required: true },
  height: { type: Number, required: true },
  bytes: { type: Number, required: true },
  sha256: { type: String, required: true }
}, { _id: false });

const itemSchema = new mongoose.Schema({
  publicToken: { type: String, required: true, unique: true, index: true },
  code: { type: String, required: true, unique: true },
  kind: { type: String, enum: ['lost', 'found'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 2000 },
  category: { type: String, enum: ['Electronics','ID & Cards','Bags','Keys','Clothing','Books & Stationery','Jewellery','Sports','Other'], required: true },
  color: String,
  brand: String,
  location: String,
  eventDate: Date,
  storageLocation: String,
  status: { type: String, enum: ['unclaimed','claim_pending','claimed','closed'], default: 'unclaimed', index: true },
  photos: [photoSub],
  verificationQuestions: { type: [String], default: [] },
  reporter: { name: String, email: String, phone: String },
  idempotencyKey: { type: String, unique: true, sparse: true },
  claimedAt: Date,
  closedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

itemSchema.index({ status: 1, category: 1, createdAt: -1 });
itemSchema.index({ kind: 1, createdAt: -1 });
itemSchema.index({ title: 'text', description: 'text' });

export const Item = mongoose.model('Item', itemSchema);
