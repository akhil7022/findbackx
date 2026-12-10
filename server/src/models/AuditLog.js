import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  actorType: { type: String, enum: ['admin', 'public', 'system'], required: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  entityType: { type: String, required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  meta: { type: mongoose.Schema.Types.Mixed },
  ipHash: { type: String },
  createdAt: { type: Date, default: Date.now }
});

auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
