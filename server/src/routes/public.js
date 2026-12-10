import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { searchItems, getItemByToken, assertTransition } from '../services/itemService.js';
import { apiResponse } from '../utils/apiResponse.js';
import QRCode from 'qrcode';
import { Item, Claim, AuditLog } from '../models/index.js';
import { hashIp } from '../middleware/rateLimit.js';
import { upload, processImage, saveToGridFS, getFromGridFS } from '../middleware/upload.js';

export const publicRouter = express.Router();

const reportCategory = (value = '') => ({
  Bag: 'Bags', Backpack: 'Bags', Jewelry: 'Jewellery', Documents: 'ID & Cards', Wallet: 'ID & Cards',
  Shoes: 'Other', Accessories: 'Other'
}[value] || value);

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const generateReferenceNumber = async () => {
  for (let i = 0; i < 6; i++) {
    const candidate = `CLM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const exists = await Claim.exists({ referenceNumber: candidate });
    if (!exists) return candidate;
  }
  return `CLM-${Date.now().toString(36).toUpperCase().slice(-6)}`;
};

// POST /api/public/items - submit a lost-item report without staff authentication
publicRouter.post('/', upload.any(), async (req, res, next) => {
  try {
    const required = ['title', 'description', 'category', 'location', 'contactName', 'contactEmail'];
    const missing = required.find((field) => !String(req.body?.[field] || '').trim());
    if (missing) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: `${missing} is required` } });

    const title = req.body.title.trim();
    const description = req.body.description.trim();
    const location = req.body.location.trim();
    const contactName = req.body.contactName.trim();
    const contactEmail = req.body.contactEmail.trim().toLowerCase();
    const contactPhone = req.body.contactPhone?.trim();
    const idempotencyKey = req.body.idempotencyKey ? String(req.body.idempotencyKey).trim() : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Please provide a valid contact email' } });
    }

    const category = reportCategory(req.body.category);
    const allowed = ['Electronics', 'ID & Cards', 'Bags', 'Keys', 'Clothing', 'Books & Stationery', 'Jewellery', 'Sports', 'Other'];
    if (!allowed.includes(category)) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Choose a valid item category' } });

    // Idempotency guard against rapid double-submits / retries
    if (idempotencyKey) {
      const existingByKey = await Item.findOne({ idempotencyKey });
      if (existingByKey) {
        return res.status(200).json(apiResponse({
          publicToken: existingByKey.publicToken,
          code: existingByKey.code,
          itemId: existingByKey._id,
          alreadySubmitted: true
        }));
      }
    }

    // Content-based duplicate guard for active missing reports
    const duplicate = await Item.findOne({
      kind: 'lost',
      status: { $ne: 'closed' },
      category,
      'reporter.email': contactEmail,
      title: new RegExp(`^${escapeRegex(title)}$`, 'i'),
      location: new RegExp(`^${escapeRegex(location)}$`, 'i')
    });

    if (duplicate) {
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_REPORT',
          message: `A missing report for "${duplicate.title}" at this location has already been submitted (Code: ${duplicate.code}).`,
          publicToken: duplicate.publicToken,
          existingCode: duplicate.code
        }
      });
    }

    const photos = [];
    for (const file of (req.files || []).slice(0, 4)) {
      if (!file.buffer?.length) continue;
      const processed = await processImage(file.buffer, file.originalname);
      const gridFsId = await saveToGridFS(processed.buffer, processed.filename, 'image/jpeg');
      photos.push({ gridFsId, filename: processed.filename, contentType: 'image/jpeg', width: processed.width, height: processed.height, bytes: processed.bytes, sha256: processed.sha256 });
    }

    let item;
    try {
      item = await Item.create({
        publicToken: crypto.randomBytes(18).toString('base64url'),
        code: `LST-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        kind: 'lost',
        title,
        description,
        category,
        color: req.body.color?.trim(),
        location,
        photos,
        reporter: { name: contactName, email: contactEmail, phone: contactPhone },
        ...(idempotencyKey ? { idempotencyKey } : {})
      });
    } catch (createErr) {
      if (createErr.name === 'MongoServerError' && createErr.code === 11000 && idempotencyKey) {
        const existingByKey = await Item.findOne({ idempotencyKey });
        if (existingByKey) {
          return res.status(200).json(apiResponse({
            publicToken: existingByKey.publicToken,
            code: existingByKey.code,
            itemId: existingByKey._id,
            alreadySubmitted: true
          }));
        }
      }
      throw createErr;
    }

    await AuditLog.create({ actorType: 'public', action: 'lost_item_reported', entityType: 'Item', entityId: item._id, ipHash: hashIp(req.ip), meta: { kind: 'lost' } });
    return res.status(201).json(apiResponse({ publicToken: item.publicToken, code: item.code, itemId: item._id }));
  } catch (error) {
    next(error);
  }
});

// GET /api/public/items - searchable register
publicRouter.get('/', async (req, res, next) => {
  try {
    const result = await searchItems(req.query);
    const { items, total, page, pages } = result;
    return res.json(apiResponse({ items, total, page, pages }));
  } catch (error) {
    next(error);
  }
});

// GET /api/public/items/stats - public stats for hero section
// NOTE: This MUST come before /:token or it will be caught by the param route
publicRouter.get('/stats', async (req, res, next) => {
  try {
    const [listed, active, returned, openClaims] = await Promise.all([
      Item.countDocuments({}),
      Item.countDocuments({ status: 'unclaimed' }),
      Item.countDocuments({ status: 'closed' }),
      Claim.countDocuments({ status: 'pending' })
    ]);

    res.json(apiResponse({ listed, active, returned, openClaims }));
  } catch (error) {
    next(error);
  }
});

// GET /api/public/items/photo/:id - serve item photo publicly for catalog & detail pages
publicRouter.get('/photo/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json(apiResponse(null, 404, 'Photo not found'));
    }
    const id = new mongoose.Types.ObjectId(req.params.id);
    const item = await Item.findOne({ 'photos.gridFsId': id }).select('photos');
    if (!item) {
      return res.status(404).json(apiResponse(null, 404, 'Photo not found'));
    }
    const photo = item.photos.find((p) => p.gridFsId.equals(id));
    await getFromGridFS(id, res, photo?.filename || 'photo.jpg');
  } catch (error) {
    next(error);
  }
});

// GET /api/public/items/:token/qr.png - QR PNG with immutable caching
publicRouter.get('/:token/qr.png', async (req, res, next) => {
  try {
    const item = await getItemByToken(req.params.token);
    if (!item) {
      return res.status(404).json(apiResponse(null, 404, 'Item not found'));
    }

    const baseUrl = process.env.PUBLIC_BASE_URL || process.env.CLIENT_URL;
    const url = `${baseUrl}/t/${item.publicToken}`;
    const pngBuffer = await QRCode.toBuffer(url, {
      errorCorrectionLevel: 'Q',
      margin: 4,
      width: 600,
      color: { dark: '#000000', light: '#FFFFFF' }
    });

    res.set({
      'Content-Type': 'image/png',
      'Cache-Control': 'immutable, max-age=31536000',
      'Content-Length': pngBuffer.length
    });
    res.send(pngBuffer);
  } catch (error) {
    next(error);
  }
});

// GET /api/public/items/:token - detail + claimsOpen
// NOTE: This MUST come after /stats, /photo/:id, and /:token/qr.png
publicRouter.get('/:token', async (req, res, next) => {
  try {
    const item = await getItemByToken(req.params.token);
    if (!item) {
      return res.status(404).json(apiResponse(null, 404, 'Item not found'));
    }
    res.json(apiResponse(item));
  } catch (error) {
    next(error);
  }
});

// POST /api/public/items/:token/claims - submit claim (issues reference number, NO QR until approved)
publicRouter.post('/:token/claims', async (req, res, next) => {
  try {
    const token = req.params.token;
    const ip = req.ip;
    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim();
    const idempotencyKey = req.body.idempotencyKey ? String(req.body.idempotencyKey).trim() : '';

    if (!name || !email) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Name and email are required' }
      });
    }

    const baseUrl = process.env.PUBLIC_BASE_URL || process.env.CLIENT_URL;

    // Idempotency guard for double-clicks
    if (idempotencyKey) {
      const existingByKey = await Claim.findOne({ idempotencyKey });
      if (existingByKey) {
        const ref = existingByKey.referenceNumber || existingByKey.claimToken;
        return res.status(200).json(apiResponse({
          referenceNumber: ref,
          claimToken: existingByKey.claimToken,
          status: existingByKey.status,
          trackUrl: `${baseUrl}/track/${ref}`,
          alreadySubmitted: true
        }));
      }
    }

    // Check rate limit (5 claims per hour per email)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentClaims = await Claim.countDocuments({
      createdAt: { $gte: oneHourAgo },
      'claimant.email': email
    });

    if (recentClaims >= 5) {
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many claims from this email. Please try again later.'
        }
      });
    }

    const item = await getItemByToken(token);
    if (!item) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Item not found' }
      });
    }

    if (item.status === 'claimed' || item.status === 'closed') {
      return res.status(409).json({
        error: { code: 'ITEM_RETURNED', message: 'This item has already been claimed or returned.' }
      });
    }

    // Prevent duplicate active claim from the same email on the same item
    const existingActiveClaim = await Claim.findOne({
      item: item._id,
      'claimant.email': email,
      status: { $in: ['pending', 'approved'] }
    });

    if (existingActiveClaim) {
      const ref = existingActiveClaim.referenceNumber || existingActiveClaim.claimToken;
      return res.status(409).json({
        error: {
          code: 'DUPLICATE_CLAIM',
          message: `You already have an active claim for this item (Reference: ${ref}). Use Track Claim Status to check progress.`,
          referenceNumber: ref
        }
      });
    }

    // Check for honeypot field (must be empty)
    if (req.body.honeyPot) {
      return res.status(400).json({
        error: { code: 'SPAM_REJECTED', message: 'Submission rejected.' }
      });
    }

    // Check fill time (minimum 2 seconds)
    const openedAt = req.body.formOpenedAt ? new Date(req.body.formOpenedAt) : new Date();
    const now = new Date();
    const elapsed = (now - openedAt) / 1000;

    if (elapsed < 2) {
      return res.status(400).json({
        error: { code: 'SPAM_REJECTED', message: 'Please take a moment to review the form before submitting.' }
      });
    }

    // Check max pending claims per item
    const ipHash = hashIp(ip);
    const pendingCount = await Claim.countDocuments({
      item: item._id,
      status: 'pending'
    });

    if (pendingCount >= 3) {
      return res.status(409).json({
        error: {
          code: 'MAX_CLAIMS',
          message: 'Maximum pending claims reached for this item.'
        }
      });
    }

    const claimToken = crypto.randomBytes(16).toString('base64url');
    const referenceNumber = await generateReferenceNumber();

    const rawAnswers = req.body.answers;
    const mappedAnswers = (item.verificationQuestions || []).map((q) => {
      if (Array.isArray(rawAnswers)) {
        const match = rawAnswers.find((entry) => entry?.question === q);
        return { question: q, answer: String(match?.answer || '') };
      }
      return { question: q, answer: String(rawAnswers?.[q] || '') };
    });

    const claim = new Claim({
      item: item._id,
      claimToken,
      referenceNumber,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      claimant: {
        name,
        email,
        phone: req.body.phone?.trim(),
        studentId: req.body.studentId?.trim()
      },
      answers: mappedAnswers,
      message: req.body.message?.trim(),
      status: 'pending'
    });

    await claim.save();

    if (item.status === 'unclaimed') {
      assertTransition(item, 'claim_pending');
      item.status = 'claim_pending';
      await item.save();
    }

    await AuditLog.create({
      actorType: 'public',
      action: 'claim_submitted',
      entityType: 'Claim',
      entityId: claim._id,
      ipHash,
      meta: { itemId: item._id, referenceNumber }
    });

    res.status(201).json(apiResponse({
      referenceNumber,
      claimToken,
      status: 'pending',
      trackUrl: `${baseUrl}/track/${referenceNumber}`
    }));
  } catch (error) {
    if (error.name === 'ApiError' && error.code === 'ILLEGAL_TRANSITION') {
      return res.status(409).json({
        error: { code: 'ILLEGAL_TRANSITION', message: error.message }
      });
    }
    next(error);
  }
});
