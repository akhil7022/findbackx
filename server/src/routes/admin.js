import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { upload, processImage, saveToGridFS, getFromGridFS } from '../middleware/upload.js';
import { Item, Claim, AuditLog } from '../models/index.js';

export const adminRouter = express.Router();

// Apply auth to all admin routes
adminRouter.use(requireAuth);
adminRouter.use(requireAdmin);

const findClaimByRef = async (rawRef = '') => {
  const ref = decodeURIComponent(String(rawRef)).trim();
  if (!ref) return null;
  return Claim.findOne({
    $or: [
      { referenceNumber: ref.toUpperCase() },
      { claimToken: ref }
    ]
  });
};

// Admin-only QR / reference lookup: scanning an approved claim reveals what is being collected.
adminRouter.get('/claims/scan/:claimToken', async (req, res, next) => {
  try {
    const matched = await findClaimByRef(req.params.claimToken);
    if (!matched) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Claim not found' } });

    const claim = await Claim.findById(matched._id).populate('item');
    if (!claim || !claim.item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Claim or item not found' } });

    if (claim.status === 'returned' || claim.item.status === 'closed') {
      return res.status(409).json({
        error: { code: 'ALREADY_RETURNED', message: 'This item has already been returned to its owner.' },
        claim: {
          id: claim._id,
          referenceNumber: claim.referenceNumber || claim.claimToken,
          status: 'returned',
          returnedAt: claim.returnedAt || claim.item.closedAt,
          claimant: claim.claimant,
          item: { id: claim.item._id, title: claim.item.title, code: claim.item.code }
        }
      });
    }

    if (claim.status !== 'approved') {
      return res.status(409).json({ error: { code: 'NOT_APPROVED', message: `This claim is currently ${claim.status} and not approved for collection.` } });
    }

    res.json({
      claim: {
        id: claim._id,
        referenceNumber: claim.referenceNumber || claim.claimToken,
        claimToken: claim.claimToken,
        status: claim.status,
        approvedAt: claim.decidedAt,
        claimant: claim.claimant,
        item: {
          id: claim.item._id,
          title: claim.item.title,
          code: claim.item.code,
          category: claim.item.category,
          color: claim.item.color,
          location: claim.item.location,
          storageLocation: claim.item.storageLocation,
          photos: claim.item.photos
        }
      }
    });
  } catch (error) { next(error); }
});

// GET/POST /api/admin/items - list + create
adminRouter.route('/items')
  .get(async (req, res, next) => {
    try {
      const items = await Item.find()
        .sort({ createdAt: -1 })
        .populate('createdBy', 'name email');
      res.json({ items });
    } catch (error) {
      next(error);
    }
  })
  .post(async (req, res, next) => {
    try {
      const item = new Item({
        ...req.body,
        publicToken: crypto.randomBytes(16).toString('base64url'),
        code: `FB-${new Date().getFullYear()}-${crypto.randomInt(1, 10000).toString().padStart(4, '0')}`,
        createdBy: req.user._id
      });
      await item.save();
      await AuditLog.create({
        actorType: 'admin',
        actor: req.user._id,
        action: 'item_created',
        entityType: 'Item',
        entityId: item._id
      });
      res.status(201).json({ item });
    } catch (error) {
      next(error);
    }
  });

// GET/PATCH/DELETE /api/admin/items/:id
adminRouter.route('/items/:id')
  .get(async (req, res, next) => {
    try {
      const item = await Item.findById(req.params.id);
      if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });
      res.json({ item });
    } catch (error) {
      next(error);
    }
  })
  .patch(async (req, res, next) => {
    try {
      const editableFields = new Set([
        'title', 'description', 'category', 'color', 'brand', 'location',
        'eventDate', 'storageLocation', 'kind', 'verificationQuestions'
      ]);
      const updates = Object.fromEntries(
        Object.entries(req.body).filter(([key]) => editableFields.has(key))
      );
      if (updates.eventDate === '') updates.eventDate = null;
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'No editable item fields provided' } });
      }
      const item = await Item.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
      if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });
      await AuditLog.create({
        actorType: 'admin',
        actor: req.user._id,
        action: 'item_updated',
        entityType: 'Item',
        entityId: item._id
      });
      res.json({ item });
    } catch (error) {
      next(error);
    }
  })
  .delete(async (req, res, next) => {
    try {
      const item = await Item.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });
      await AuditLog.create({
        actorType: 'admin',
        actor: req.user._id,
        action: 'item_deleted',
        entityType: 'Item',
        entityId: item._id
      });
      res.json({ message: 'Item deleted' });
    } catch (error) {
      next(error);
    }
  });

// POST /api/admin/items/:id/qr/regenerate
adminRouter.post('/items/:id/qr/regenerate', async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });
    item.publicToken = crypto.randomBytes(16).toString('base64url');
    await item.save();
    await AuditLog.create({
      actorType: 'admin',
      actor: req.user._id,
      action: 'qr_regenerated',
      entityType: 'Item',
      entityId: item._id
    });
    res.json({ item });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/claims?status=pending&item=
adminRouter.get('/claims', async (req, res, next) => {
  try {
    const { status = 'pending', item } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (item) filter.item = item;
    const claims = await Claim.find(filter)
      .sort({ createdAt: -1 })
      .populate('item')
      .populate('decidedBy', 'name email');
    res.json({ claims });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/claims/:id/approve {note}
adminRouter.post('/claims/:id/approve', async (req, res, next) => {
  try {
    const { note } = req.body;
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Claim not found' } });

    const session = await Item.startSession();
    session.startTransaction();

    try {
      claim.status = 'approved';
      claim.decidedBy = req.user._id;
      claim.decisionNote = note;
      claim.decidedAt = new Date();
      await claim.save({ session });

      const item = await Item.findById(claim.item).session(session);
      if (item) {
        item.status = 'claimed';
        item.claimedAt = new Date();
        await item.save({ session });
      }

      // Supersede other pending claims
      await Claim.updateMany(
        { item: claim.item, status: 'pending', _id: { $ne: claim._id } },
        { $set: { status: 'superseded' } },
        { session }
      );

      await AuditLog.create([{
        actorType: 'admin',
        actor: req.user._id,
        action: 'claim_approved',
        entityType: 'Claim',
        entityId: claim._id,
        meta: { note }
      }], { session });

      await session.commitTransaction();
      res.json({ claim });
    } catch (txError) {
      await session.abortTransaction();
      throw txError;
    } finally {
      session.endSession();
    }
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/claims/:id/reject {note}
adminRouter.post('/claims/:id/reject', async (req, res, next) => {
  try {
    const { note } = req.body;
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Claim not found' } });

    claim.status = 'rejected';
    claim.decidedBy = req.user._id;
    claim.decisionNote = note;
    claim.decidedAt = new Date();
    await claim.save();

    // If no more pending/approved claims remain on the item, move it back to unclaimed
    const remaining = await Claim.countDocuments({ item: claim.item, status: { $in: ['pending', 'approved'] } });
    if (remaining === 0) {
      await Item.updateOne({ _id: claim.item, status: 'claim_pending' }, { $set: { status: 'unclaimed' } });
    }

    await AuditLog.create({
      actorType: 'admin',
      actor: req.user._id,
      action: 'claim_rejected',
      entityType: 'Claim',
      entityId: claim._id,
      meta: { note }
    });

    res.json({ claim });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/items/:id/close {note, returnedTo} - marks item closed & approved claim returned
adminRouter.post('/items/:id/close', async (req, res, next) => {
  try {
    const { note, returnedTo } = req.body;
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });

    const now = new Date();
    item.status = 'closed';
    item.closedAt = now;
    await item.save();

    await Claim.updateMany(
      { item: item._id, status: 'approved' },
      { $set: { status: 'returned', returnedAt: now } }
    );

    await AuditLog.create({
      actorType: 'admin',
      actor: req.user._id,
      action: 'item_closed',
      entityType: 'Item',
      entityId: item._id,
      meta: { note, returnedTo }
    });

    res.json({ item });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/stats?range=30d
adminRouter.get('/stats', async (req, res, next) => {
  try {
    const range = parseInt(req.query.range) || 30;
    const since = new Date(Date.now() - range * 24 * 60 * 60 * 1000);

    const [totalItems, unclaimedItems, returnedCount, openClaims, avgHours] = await Promise.all([
      Item.countDocuments({}),
      Item.countDocuments({ status: 'unclaimed' }),
      Item.countDocuments({ status: { $in: ['claimed', 'closed'] } }),
      Claim.countDocuments({ status: 'pending' }),
      Item.aggregate([
        { $match: { createdAt: { $gte: since }, claimedAt: { $exists: true } } },
        { $project: { hours: { $divide: [{ $subtract: ['$claimedAt', '$createdAt'] }, 1000 * 60 * 60] } } },
        { $group: { _id: null, avgHours: { $avg: '$hours' } } }
      ]).then(r => r[0]?.avgHours || 0)
    ]);

    res.json({
      totalItems,
      unclaimedItems,
      claimedItems: returnedCount,
      returnedCount,
      openClaims,
      pendingClaims: openClaims,
      avgHours
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/audit?entityType=&entityId=
adminRouter.get('/audit', async (req, res, next) => {
  try {
    const { entityType, entityId } = req.query;
    const filter = {};
    if (entityType) filter.entityType = entityType;
    if (entityId) filter.entityId = entityId;

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .populate('actor', 'name email');

    res.json({ logs });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/tags?ids=
adminRouter.get('/tags', async (req, res, next) => {
  try {
    const ids = (req.query.ids?.split(',') || []).filter((id) => mongoose.Types.ObjectId.isValid(id));
    const items = await Item.find({ _id: { $in: ids.map(id => new mongoose.Types.ObjectId(id)) } });
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/items/:id/photos - upload up to 4 photos with GridFS
adminRouter.post('/items/:id/photos', upload.array('photo', 4), async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Item not found' } });

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'No file uploaded' } });
    }

    for (const file of files.slice(0, 4)) {
      const { buffer, filename, width, height, sha256, bytes } = await processImage(
        file.buffer,
        file.originalname
      );
      const gridFsId = await saveToGridFS(buffer, filename, 'image/jpeg');
      item.photos.push({
        gridFsId,
        filename,
        contentType: 'image/jpeg',
        width,
        height,
        bytes,
        sha256
      });
    }

    await item.save();
    res.json({ item });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/photo/:id - serve photo from GridFS
adminRouter.get('/photo/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Photo not found' } });
    }
    const id = new mongoose.Types.ObjectId(req.params.id);
    const item = await Item.findOne({ 'photos.gridFsId': id });

    if (!item) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Photo not found' } });
    }

    const photo = item.photos.find(p => p.gridFsId.equals(id));
    await getFromGridFS(id, res, photo?.filename || 'photo.jpg');
  } catch (error) {
    next(error);
  }
});
