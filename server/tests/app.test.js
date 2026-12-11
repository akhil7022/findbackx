import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import vercelApp, { createApp } from '../src/app.js';
import mongoose from 'mongoose';

const app = createApp();

after(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

describe('App', () => {
  it('exports an Express app for Vercel', () => {
    assert.equal(typeof vercelApp, 'function');
    assert.equal(typeof vercelApp.listen, 'function');
  });

  it('returns a healthy API status', async () => {
    const response = await request(app).get('/api/health');

    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
  });
});
