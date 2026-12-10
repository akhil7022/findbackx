import 'dotenv/config';
import { User } from '../models/User.js';
import { Item } from '../models/Item.js';
import { Claim } from '../models/Claim.js';
import { AuditLog } from '../models/AuditLog.js';
import crypto from 'crypto';

const generateTokens = () => {
  return {
    publicToken: crypto.randomBytes(16).toString('base64url'),
  };
};

const generateCode = (index) => {
  const year = new Date().getFullYear();
  return `FB-${year}-${(index + 1).toString().padStart(4, '0')}`;
};

export const seedDatabase = async () => {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 8) {
    throw new Error('Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 8 characters before seeding.');
  }
  const adminName = process.env.SEED_ADMIN_NAME || 'Admin User';

  const passwordHash = await User.hashPassword(adminPassword);

  const admin = await User.findOneAndUpdate(
    { email: adminEmail },
    {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'superadmin'
    },
    { upsert: true, new: true }
  );

  // Create sample items (24 across all categories)
  const categories = ['Electronics', 'ID & Cards', 'Bags', 'Keys', 'Clothing', 'Books & Stationery', 'Jewellery', 'Sports', 'Other'];
  const kinds = ['lost', 'found'];

  const items = [];
  for (let i = 0; i < 24; i++) {
    const token = generateTokens().publicToken;
    const code = generateCode(i);

    const item = new Item({
      publicToken: token,
      code,
      kind: kinds[i % 2],
      title: `Sample Item ${i + 1}`,
      description: `Description for item ${i + 1}`,
      category: categories[i % categories.length],
      color: ['Black', 'Blue', 'Red', 'Green', 'Brown'][i % 5],
      location: `Building ${i % 5 + 1}, Floor ${Math.floor(i / 5) + 1}`,
      eventDate: new Date(Date.now() - (i * 2 + 1) * 24 * 60 * 60 * 1000),
      storageLocation: `Drawer ${String.fromCharCode(65 + i % 5)}, Slot ${(i % 10) + 1}`,
      status: i < 20 ? 'unclaimed' : 'claim_pending',
      verificationQuestions: ['What color is it?', 'Where did you find it?', 'Any unique marks?'].slice(0, (i % 3) + 2),
      reporter: {
        name: `Reporter ${i + 1}`,
        email: `reporter${i + 1}@college.edu`,
        phone: `98765${10000 + i}`
      },
      createdBy: admin._id
    });

    items.push(item);
  }

  await Item.insertMany(items);

  // Create sample claims (6 in various states)
  const createdItems = await Item.find();
  const claims = [];

  for (let i = 0; i < 6; i++) {
    const claimToken = crypto.randomBytes(16).toString('base64url');
    const item = createdItems[i * 4];

    const claim = new Claim({
      item: item._id,
      claimToken,
      claimant: {
        name: `Claimant ${i + 1}`,
        email: `claimant${i + 1}@college.edu`,
        phone: `98765${20000 + i}`,
        studentId: `Roll${1000 + i}`
      },
      answers: [
        { question: 'What color is it?', answer: item.color },
        { question: 'Where did you find it?', answer: item.location }
      ],
      message: 'Found this item and returning it.',
      status: ['pending', 'approved', 'rejected', 'pending', 'approved', 'superseded'][i],
      decidedAt: i >= 1 ? new Date(Date.now() - i * 2 * 24 * 60 * 60 * 1000) : null,
      decidedBy: i >= 1 ? admin._id : null,
      decisionNote: i >= 1 ? `Decision note ${i + 1}` : null
    });

    claims.push(claim);
  }

  await Claim.insertMany(claims);

  // Create audit logs
  for (let i = 0; i < 10; i++) {
    await AuditLog.create({
      actorType: 'admin',
      actor: admin._id,
      action: 'item_created',
      entityType: 'Item',
      entityId: createdItems[i]?._id || createdItems[0]._id,
      createdAt: new Date(Date.now() - i * 6 * 24 * 60 * 60 * 1000)
    });
  }

  console.log('Database seeded successfully');
  process.exit(0);
};

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase().catch(err => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}