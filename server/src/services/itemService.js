import crypto from 'crypto';
import { Item } from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';

export const ITEM_TRANSITIONS = {
  unclaimed: ['claim_pending'],
  claim_pending: ['claimed', 'unclaimed'],
  claimed: ['closed'],
  closed: []
};

export function assertTransition(item, to) {
  if (!ITEM_TRANSITIONS[item.status].includes(to)) {
    throw new ApiError(409, 'ILLEGAL_TRANSITION', `Cannot move item from ${item.status} to ${to}`);
  }
}

export const generateTokens = () => {
  return {
    publicToken: crypto.randomBytes(16).toString('base64url'),
    code: ''
  };
};

export const generateCode = () => {
  const year = new Date().getFullYear();
  const num = crypto.randomInt(1, 10000);
  return `FB-${year}-${num.toString().padStart(4, '0')}`;
};

export const createItem = async (data, user) => {
  const { publicToken, code } = generateTokens();

  const item = new Item({
    ...data,
    publicToken,
    code,
    createdBy: user?._id
  });

  return item.save();
};

export const searchItems = async (query) => {
  const { q = '', kind, category, page = 1, limit = 20 } = query;
  const filter = {};

  if (kind) filter.kind = kind;
  if (category) filter.category = category;
  filter.status = { $ne: 'closed' };

  const searchFilter = q
    ? { $or: [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ] }
    : {};

  const items = await Item.find({ ...filter, ...searchFilter })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const total = await Item.countDocuments({ ...filter, ...searchFilter });

  return { items, total, page, pages: Math.ceil(total / limit) };
};

export const getItemByToken = async (token) => {
  return Item.findOne({ publicToken: token });
};

export const updateItemStatus = async (itemId, newStatus, userId, note = null) => {
  const item = await Item.findById(itemId);

  if (!item) {
    throw new ApiError(404, 'ITEM_NOT_FOUND', 'Item not found');
  }

  assertTransition(item, newStatus);

  item.status = newStatus;
  if (newStatus === 'claimed') {
    item.claimedAt = new Date();
  }
  if (newStatus === 'closed') {
    item.closedAt = new Date();
  }

  return item.save();
};

export const regenerateQRToken = async (itemId) => {
  const item = await Item.findById(itemId);

  if (!item) {
    throw new ApiError(404, 'ITEM_NOT_FOUND', 'Item not found');
  }

  item.publicToken = crypto.randomBytes(16).toString('base64url');
  return item.save();
};