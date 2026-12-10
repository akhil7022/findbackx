import express from 'express';
import QRCode from 'qrcode';
import { Item, Claim, ScanEvent } from '../models/index.js';
import { hashIp } from '../middleware/rateLimit.js';
import { apiResponse } from '../utils/apiResponse.js';

export const claimRouter = express.Router();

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

const resolveClaimStatus = (claim) => {
  if (!claim) return 'pending';
  if (claim.status === 'returned') return 'returned';
  if (claim.item?.status === 'closed' && claim.status === 'approved') return 'returned';
  return claim.status;
};

// GET /t/:token - QR scan tracking endpoint (mounted at /t/:token in app.js)
claimRouter.get('/:token', async (req, res, next) => {
  try {
    const token = req.params.token;
    const ip = req.ip;
    const item = await Item.findOne({ publicToken: token });

    const scanEvent = new ScanEvent({
      item: item?._id,
      ipHash: hashIp(ip),
      userAgent: req.get('User-Agent')
    });

    await scanEvent.save();

    if (!item) {
      return res.redirect(302, `${process.env.CLIENT_URL}/not-found`);
    }

    res.redirect(302, `${process.env.CLIENT_URL}/t/${token}`);
  } catch (error) {
    next(error);
  }
});

// Approved claim QR: encodes an admin-only scan route; NO QR is issued before approval or after return.
claimRouter.get('/status/:claimToken/qr.png', async (req, res, next) => {
  try {
    const claim = await findClaimByRef(req.params.claimToken);
    if (!claim) return res.status(404).json(apiResponse(null, 404, 'Claim not found'));

    const currentItem = await Item.findById(claim.item).select('status');
    if (claim.status === 'returned' || currentItem?.status === 'closed') {
      return res.status(410).json(apiResponse(null, 410, 'This item has already been returned'));
    }
    if (claim.status !== 'approved') {
      return res.status(409).json(apiResponse(null, 409, 'QR code is available only after your claim is approved'));
    }

    const ref = claim.referenceNumber || claim.claimToken;
    const target = `${process.env.CLIENT_URL}/admin/scan/${encodeURIComponent(ref)}`;
    const png = await QRCode.toBuffer(target, { errorCorrectionLevel: 'H', margin: 3, width: 440 });
    res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'no-store', 'Content-Length': png.length });
    res.send(png);
  } catch (error) {
    next(error);
  }
});

// GET /api/public/claims/status/:claimToken - claim status lookup by referenceNumber or claimToken
claimRouter.get('/status/:claimToken', async (req, res, next) => {
  try {
    const baseClaim = await findClaimByRef(req.params.claimToken);
    if (!baseClaim) {
      return res.status(404).json(apiResponse(null, 404, 'Claim not found'));
    }

    const claim = await Claim.findById(baseClaim._id).populate('item');
    if (!claim || !claim.item) {
      return res.status(404).json(apiResponse(null, 404, 'Claim or associated item not found'));
    }

    const effectiveStatus = resolveClaimStatus(claim);
    const ref = claim.referenceNumber || claim.claimToken;
    const baseUrl = process.env.PUBLIC_BASE_URL || process.env.CLIENT_URL;
    const qrAvailable = effectiveStatus === 'approved' && claim.item.status !== 'closed';

    res.json(apiResponse({
      referenceNumber: ref,
      claimToken: claim.claimToken,
      status: effectiveStatus,
      item: {
        title: claim.item.title,
        code: claim.item.code,
        location: claim.item.location,
        storageLocation: qrAvailable ? claim.item.storageLocation : undefined,
        photos: claim.item.photos,
        status: claim.item.status
      },
      createdAt: claim.createdAt,
      decidedAt: claim.decidedAt,
      returnedAt: claim.returnedAt || (effectiveStatus === 'returned' ? claim.item.closedAt : null),
      decisionNote: claim.decisionNote,
      qrUrl: qrAvailable ? `${baseUrl}/api/public/claims/status/${encodeURIComponent(ref)}/qr.png` : null
    }));
  } catch (error) {
    next(error);
  }
});