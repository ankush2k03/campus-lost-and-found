import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');
const { serializeItem } = await import('../src/controllers/item.controller.js');
const { scoreCandidateMatch } = await import('../src/services/matching.service.js');
const {
  generateSignedEvidenceUrl,
  verifySignedEvidenceParams
} = await import('../src/services/storage.service.js');
const { getSerialLast4, hashSerialOrImei } = await import('../src/utils/crypto.js');
const { createItemSchema } = await import('../src/validators/item.validator.js');

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('Campus Lost & Found Express API scaffolding', () => {
  it('GET /health responds with ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });

  it('GET /api/v1/items requires authentication', async () => {
    const res = await fetch(`${baseUrl}/api/v1/items`);
    assert.equal(res.status, 401);
  });

  it('GET /api/v1/admin/custody-items enforces security_staff/admin role', async () => {
    const studentToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', email: 'alex@college.edu', role: 'student' },
      env.jwtAccessSecret
    );
    const res = await fetch(`${baseUrl}/api/v1/admin/custody-items`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(res.status, 403);
  });

  it('createItemSchema rejects non-campus details or leaked full ID numbers and requires verificationPrompt on found items', () => {
    const leakedIdResult = createItemSchema.safeParse({
      body: {
        type: 'lost',
        title: 'Lost Student ID Card',
        description: 'Lost my card with ID 202612345678 near library',
        category: 'id_cards',
        campusLocation: { building: 'Main Library' },
        dateTimeLostOrFound: '2026-12-01T10:00:00Z'
      }
    });
    assert.equal(leakedIdResult.success, false);

    const missingPromptResult = createItemSchema.safeParse({
      body: {
        type: 'found',
        title: 'Found MacBook Charger',
        description: 'Found a 67W USB-C charger in lecture hall',
        category: 'electronics',
        campusLocation: { building: 'Engineering Block' },
        dateTimeLostOrFound: '2026-12-01T10:00:00Z'
      }
    });
    assert.equal(missingPromptResult.success, false);

    const validLostWithEvidence = createItemSchema.safeParse({
      body: {
        type: 'lost',
        title: 'Lost Dell XPS 13',
        description: 'Silver laptop in grey sleeve lost after afternoon lab',
        category: 'electronics',
        brandModel: 'Dell XPS 13 9315',
        campusLocation: JSON.stringify({ building: 'Science Block', areaDetail: 'Room 204' }),
        dateTimeLostOrFound: '2026-12-01T10:00:00Z',
        ownerEvidence: JSON.stringify({
          identificationMarks: ['Tiny dent on top-right corner', 'Linux penguin sticker'],
          serialOrImei: 'AB-1234-9988'
        })
      }
    });
    assert.equal(validLostWithEvidence.success, true);
  });

  it('serializeItem strips ownerEvidence and finderVerification when includePrivate is false', () => {
    const doc = {
      _id: 'item123',
      type: 'lost',
      title: 'Lost Laptop',
      description: 'Silver laptop',
      category: 'electronics',
      campusLocation: { building: 'Main Library' },
      dateTimeLostOrFound: new Date('2026-12-01T10:00:00Z'),
      status: 'open',
      postedBy: 'user1',
      ownerEvidence: {
        identificationMarks: ['Scratch on hinge'],
        serialLast4: '9988',
        invoiceDocs: [{ storageKey: 'private/invoices/bill.pdf' }]
      },
      finderVerification: {
        hiddenIdentificationNotes: 'Has sticker inside'
      }
    };

    const publicView = serializeItem(doc, { includePrivate: false });
    assert.equal(publicView.ownerEvidence, undefined);
    assert.equal(publicView.finderVerification, undefined);

    const privateView = serializeItem(doc, { includePrivate: true });
    assert.deepEqual(privateView.ownerEvidence.identificationMarks, ['Scratch on hinge']);
    assert.equal(privateView.ownerEvidence.serialLast4, '9988');
  });

  it('hashes serial/IMEI consistently regardless of dashes/case and boosts match score', () => {
    const h1 = hashSerialOrImei('ab-1234 9988');
    const h2 = hashSerialOrImei('AB12349988');
    assert.equal(h1, h2);
    assert.equal(getSerialLast4('ab-1234 9988'), '9988');

    const lostItem = {
      type: 'lost',
      title: 'Lost Sony Headphones',
      description: 'Black WH-1000XM5 in case',
      category: 'electronics',
      brandModel: 'Sony WH-1000XM5',
      campusLocation: { building: 'Main Library' },
      dateTimeLostOrFound: '2026-12-01T10:00:00Z',
      ownerEvidence: { serialOrImeiHash: h1 }
    };
    const foundItem = {
      type: 'found',
      title: 'Found Black Sony Headphones',
      description: 'WH-1000XM5 left on second floor desk',
      category: 'electronics',
      brandModel: 'Sony WH-1000XM5',
      campusLocation: { building: 'Main Library' },
      dateTimeLostOrFound: '2026-12-01T15:00:00Z',
      finderVerification: { observedSerialHash: h2 }
    };

    const match = scoreCandidateMatch(lostItem, foundItem);
    assert.ok(match.reasons.includes('serial_exact_match'));
    assert.ok(match.score >= 170);
  });

  it('generates and verifies HMAC-signed private evidence URLs', () => {
    const signedUrl = generateSignedEvidenceUrl('private/invoices/sample.pdf', 300);
    const parsed = new URL(signedUrl, 'http://localhost');
    const valid = verifySignedEvidenceParams({
      key: parsed.searchParams.get('key'),
      expires: parsed.searchParams.get('expires'),
      sig: parsed.searchParams.get('sig')
    });
    assert.equal(valid, true);

    const tampered = verifySignedEvidenceParams({
      key: 'private/invoices/other.pdf',
      expires: parsed.searchParams.get('expires'),
      sig: parsed.searchParams.get('sig')
    });
    assert.equal(tampered, false);
  });
});
