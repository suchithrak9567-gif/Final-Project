import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { ensureSeedData } from '../src/config/seed.js';
import { runAiTriageWithFallback } from '../src/services/aiTriageService.js';

let mongod;
let app;
let citizenToken;
let secondCitizenToken;
let adminToken;
let pwdOfficerToken;
let sanitationOfficerToken;
let pwdOfficerId;
let createdReportCode;

// Minimal valid 1x1 PNG buffer
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

before(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());
  await ensureSeedData();
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('CivicSense API Integration Tests', () => {
  it('GET /api/health responds ok with connected DB', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.dbConnected, true);
  });

  it('registers citizens, hashes passwords, and logs in Admin and Officers', async () => {
    const reg1 = await request(app).post('/api/auth/register').send({
      name: 'Asha Citizen',
      email: 'asha@example.com',
      password: 'Password123',
      area: 'MG Road',
    });
    assert.equal(reg1.status, 201);
    assert.equal(reg1.body.user.role, 'citizen');
    assert.equal(reg1.body.user.passwordHash, undefined);
    citizenToken = reg1.body.token;

    const reg2 = await request(app).post('/api/auth/register').send({
      name: 'Rohan Citizen',
      email: 'rohan@example.com',
      password: 'Password123',
    });
    assert.equal(reg2.status, 201);
    secondCitizenToken = reg2.body.token;

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: env.seedAdminEmail,
      password: env.seedAdminPassword,
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.user.role, 'admin');
    adminToken = adminLogin.body.token;

    const pwdLogin = await request(app).post('/api/auth/login').send({
      email: 'officer.pwd@civicsense.gov',
      password: env.seedOfficerPassword,
    });
    assert.equal(pwdLogin.status, 200);
    assert.equal(pwdLogin.body.user.role, 'officer');
    pwdOfficerToken = pwdLogin.body.token;
    pwdOfficerId = pwdLogin.body.user.id;

    const sanLogin = await request(app).post('/api/auth/login').send({
      email: 'officer.sanitation@civicsense.gov',
      password: env.seedOfficerPassword,
    });
    assert.equal(sanLogin.status, 200);
    sanitationOfficerToken = sanLogin.body.token;
  });

  it('validates uploaded image MIME/extension and magic bytes', async () => {
    const spoofedRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${citizenToken}`)
      .field('title', 'Spoofed file test')
      .field('description', 'Testing rejection of spoofed image signatures.')
      .field('category', 'road_damage')
      .field('severity', 'high')
      .field('area', 'MG Road')
      .field('address', 'Near Pillar 10')
      .attach('image', Buffer.from('not-a-real-png-content'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });

    assert.equal(spoofedRes.status, 400);
    assert.match(spoofedRes.body.message, /Invalid image file signature/i);

    const validRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${citizenToken}`)
      .field('title', 'Deep pothole near metro station')
      .field('description', 'Large asphalt crater causing traffic disruption and safety risk.')
      .field('category', 'road_damage')
      .field('severity', 'high')
      .field('area', 'MG Road')
      .field('address', 'Opposite Metro Pillar 42')
      .attach('image', VALID_PNG_BUFFER, {
        filename: 'pothole.png',
        contentType: 'image/png',
      });

    assert.equal(validRes.status, 201);
    assert.equal(validRes.body.report.status, 'Under Review');
    assert.equal(validRes.body.report.aiRecommendation.isAiSuggestion, true);
    assert.ok(validRes.body.report.mediaUrl);
    createdReportCode = validRes.body.report.id;
  });

  it('falls back safely when external AI fails or times out without losing report data', async () => {
    const rec = await runAiTriageWithFallback(
      {
        title: 'Water pipe burst on main road',
        description: 'Heavy water flooding street and blocking footpath',
        category: 'water_leakage',
        severity: 'high',
        area: 'Indiranagar',
      },
      [],
      async () => {
        throw new Error('Simulated AI provider outage');
      }
    );
    assert.equal(rec.mode, 'rule-fallback');
    assert.equal(rec.suggestedCategory, 'water_leakage');
    assert.equal(rec.suggestedPriority, 'High');
    assert.equal(rec.isAiSuggestion, true);
  });

  it('enforces role permissions and citizen privacy on reports and attachments', async () => {
    // Second citizen cannot view or edit first citizen report
    const otherGet = await request(app)
      .get(`/api/reports/${createdReportCode}`)
      .set('Authorization', `Bearer ${secondCitizenToken}`);
    assert.equal(otherGet.status, 403);

    const otherMedia = await request(app)
      .get(`/api/reports/${createdReportCode}/media`)
      .set('Authorization', `Bearer ${secondCitizenToken}`);
    assert.equal(otherMedia.status, 403);

    // Citizen cannot access admin review or summary
    const citizenAdmin = await request(app)
      .get('/api/admin/summary')
      .set('Authorization', `Bearer ${citizenToken}`);
    assert.equal(citizenAdmin.status, 403);

    // Citizen cannot bypass human review gate via officer endpoint
    const citizenOfficer = await request(app)
      .patch(`/api/officer/reports/${createdReportCode}/status`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ nextStatus: 'In Progress', note: 'Trying to bypass' });
    assert.equal(citizenOfficer.status, 403);

    // Officer cannot update a report before Admin human review & assignment
    const preReviewOfficer = await request(app)
      .patch(`/api/officer/reports/${createdReportCode}/status`)
      .set('Authorization', `Bearer ${pwdOfficerToken}`)
      .send({ nextStatus: 'In Progress', note: 'Before review' });
    assert.equal(preReviewOfficer.status, 403);
  });

  it('supports citizen edit while pending, Admin review/assign, and Officer valid status transitions', async () => {
    // Citizen edits their pending report
    const editRes = await request(app)
      .patch(`/api/reports/${createdReportCode}`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        title: 'Deep pothole near MG Road Metro Gate 2',
        editSummary: 'Added exact gate number',
      });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.report.isEdited, true);

    // Admin reviews, edits priority, and assigns to PWD Officer
    const reviewRes = await request(app)
      .post(`/api/admin/reports/${createdReportCode}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        decision: 'Approved',
        finalCategory: 'road_damage',
        finalPriority: 'High',
        assignedDepartmentId: 'dept_pwd',
        assignedOfficerId: pwdOfficerId,
        note: 'Verified road hazard; assigned to PWD crew.',
      });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.report.status, 'Assigned');
    assert.equal(reviewRes.body.report.assignedOfficerName, 'Arjun Menon');

    // Citizen can no longer edit once assigned
    const postAssignCitizenEdit = await request(app)
      .patch(`/api/reports/${createdReportCode}`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ title: 'Should fail now' });
    assert.equal(postAssignCitizenEdit.status, 400);

    // Wrong department officer cannot update PWD report
    const wrongDept = await request(app)
      .patch(`/api/officer/reports/${createdReportCode}/status`)
      .set('Authorization', `Bearer ${sanitationOfficerToken}`)
      .send({ nextStatus: 'In Progress', note: 'Wrong dept' });
    assert.equal(wrongDept.status, 403);

    // Assigned officer advances Assigned -> In Progress -> Resolved
    const inProgRes = await request(app)
      .patch(`/api/officer/reports/${createdReportCode}/status`)
      .set('Authorization', `Bearer ${pwdOfficerToken}`)
      .send({ nextStatus: 'In Progress', note: 'Crew dispatched with asphalt mix.' });
    assert.equal(inProgRes.status, 200);
    assert.equal(inProgRes.body.report.status, 'In Progress');

    const resolvedRes = await request(app)
      .patch(`/api/officer/reports/${createdReportCode}/status`)
      .set('Authorization', `Bearer ${pwdOfficerToken}`)
      .send({ nextStatus: 'Resolved', note: 'Pothole filled and road reopened.' });
    assert.equal(resolvedRes.status, 200);
    assert.equal(resolvedRes.body.report.status, 'Resolved');

    // Cannot transition backward from Resolved -> In Progress
    const invalidBack = await request(app)
      .patch(`/api/officer/reports/${createdReportCode}/status`)
      .set('Authorization', `Bearer ${pwdOfficerToken}`)
      .send({ nextStatus: 'In Progress', note: 'Invalid transition' });
    assert.equal(invalidBack.status, 400);
  });

  it('allows Admin to delete a report and keeps an audit trail', async () => {
    const delRes = await request(app)
      .delete(`/api/reports/${createdReportCode}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Test cleanup' });
    assert.equal(delRes.status, 200);

    const logsRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(logsRes.status, 200);
    assert.ok(logsRes.body.auditLogs.some((l) => l.action === 'REPORT_DELETED'));
  });
});
