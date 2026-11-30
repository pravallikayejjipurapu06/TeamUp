const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

const app = require('../app');
const { seedDatabase } = require('../config/seedData');
const { validateEnv } = require('../config/env');

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('teamup_test'));
  await seedDatabase({ reset: true });
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('TeamUp Full-Stack REST API Integration Tests', () => {
  let leaderToken;
  let memberToken;
  let adminToken;
  let newMemberId;
  let newProjectId;
  let createdTaskId;
  let joinReqId;
  let messageId;

  it('GET /api/health returns ok status, db connected, and Helmet security headers', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'connected');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
  });

  it('POST /api/auth/register creates a new student and hashes password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Nadia Patel',
      email: 'nadia@teamup.edu',
      password: 'Password123!',
      role: 'member',
      department: 'Computer Engineering',
      skills: ['React', 'Bootstrap', 'Git'],
      interests: ['EdTech'],
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'member');
    assert.equal(res.body.user.password, undefined);
    newMemberId = res.body.user._id;
    memberToken = res.body.token;
  });

  it('POST /api/auth/login authenticates seeded leader and admin', async () => {
    const leaderRes = await request(app).post('/api/auth/login').send({
      email: 'arjun@teamup.edu',
      password: 'Student@123',
    });
    assert.equal(leaderRes.status, 200);
    leaderToken = leaderRes.body.token;

    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@teamup.edu',
      password: 'Admin@123',
    });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.user.role, 'admin');
    adminToken = adminRes.body.token;
  });

  it('PUT /api/users/profile updates skills and availability', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        skills: ['React', 'Bootstrap', 'Node.js'],
        availability: 'Available',
        bio: 'Updated bio for collaboration.',
      });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.user.skills, ['React', 'Bootstrap', 'Node.js']);
  });

  it('POST /api/projects enforces role authorization (member blocked, leader succeeds)', async () => {
    const forbidden = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'Blocked Project', description: 'Should fail' });
    assert.equal(forbidden.status, 403);

    const created = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        title: 'AI Study Planner',
        description: 'Collaborative semester scheduler for university students.',
        category: 'Web Development',
        requiredSkills: ['React', 'Node.js', 'MongoDB'],
        maxTeamSize: 4,
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.project.team.members.length, 1);
    newProjectId = created.body.project._id;
  });

  it('Join request submission and leader approval adds member to team', async () => {
    const reqRes = await request(app)
      .post('/api/join-requests')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        projectId: newProjectId,
        message: 'I know React and Node.js!',
      });
    assert.equal(reqRes.status, 201);
    joinReqId = reqRes.body.joinRequest._id;

    const approveRes = await request(app)
      .patch(`/api/join-requests/${joinReqId}/review`)
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({ status: 'Approved', roleInTeam: 'Frontend Engineer' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.joinRequest.status, 'Approved');

    const projRes = await request(app)
      .get(`/api/projects/${newProjectId}`)
      .set('Authorization', `Bearer ${memberToken}`);
    assert.equal(projRes.status, 200);
    assert.equal(projRes.body.project.team.members.length, 2);
    assert.equal(projRes.body.membership.isMember, true);
  });

  it('Tasks creation and status update recalculates project progress', async () => {
    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        projectId: newProjectId,
        title: 'Build Calendar Grid',
        assignedTo: newMemberId,
        priority: 'High',
      });
    assert.equal(taskRes.status, 201);
    createdTaskId = taskRes.body.task._id;
    assert.equal(taskRes.body.projectProgress, 0);

    const updateRes = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'Done' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.task.status, 'Done');
    assert.equal(updateRes.body.projectProgress, 100);
  });

  it('Team members can exchange messages and file reports for admin moderation', async () => {
    const msgRes = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ projectId: newProjectId, content: 'Calendar grid task is Done!' });
    assert.equal(msgRes.status, 201);
    messageId = msgRes.body.message._id;

    const chatRes = await request(app)
      .get(`/api/messages/project/${newProjectId}`)
      .set('Authorization', `Bearer ${leaderToken}`);
    assert.equal(chatRes.status, 200);
    assert.equal(chatRes.body.messages.length, 1);

    const reportRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        targetType: 'Message',
        targetId: messageId,
        reason: 'Spam',
        details: 'Test moderation report',
      });
    assert.equal(reportRes.status, 201);

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.body.stats.openReports >= 1);
  });

  it('Invitations flow allows leader to invite and student to accept', async () => {
    const usersRes = await request(app)
      .get('/api/users?search=Sophia')
      .set('Authorization', `Bearer ${leaderToken}`);
    assert.equal(usersRes.status, 200);
    const sophia = usersRes.body.users.find((u) => u.name === 'Sophia Chen');
    assert.ok(sophia);

    const inviteRes = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${leaderToken}`)
      .send({
        projectId: newProjectId,
        recipientId: sophia._id,
        roleOffered: 'Security Lead',
        message: 'Join AI Study Planner!',
      });
    assert.equal(inviteRes.status, 201);
    const inviteId = inviteRes.body.invitation._id;

    const sophiaLogin = await request(app).post('/api/auth/login').send({
      email: 'sophia@teamup.edu',
      password: 'Student@123',
    });
    const sophiaToken = sophiaLogin.body.token;

    const acceptRes = await request(app)
      .patch(`/api/invitations/${inviteId}/respond`)
      .set('Authorization', `Bearer ${sophiaToken}`)
      .send({ status: 'Accepted' });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.invitation.status, 'Accepted');
  });

  it('Admin can resolve reports and suspend/reactivate users', async () => {
    const repRes = await request(app)
      .get('/api/admin/reports?status=Open')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(repRes.status, 200);
    assert.ok(repRes.body.reports.length >= 1);

    const resolveRes = await request(app)
      .patch(`/api/admin/reports/${repRes.body.reports[0]._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Resolved', adminNotes: 'Verified in test' });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.report.status, 'Resolved');

    const suspendRes = await request(app)
      .patch(`/api/admin/users/${newMemberId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'suspended' });
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.body.user.status, 'suspended');

    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: 'nadia@teamup.edu',
      password: 'Password123!',
    });
    assert.equal(blockedLogin.status, 403);
  });

  it('Production environment validation rejects weak/missing JWT_SECRET, MONGO_URI, and CLIENT_URL', () => {
    const prevEnv = { ...process.env };
    try {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'teamup_dev_secret_jwt_key_2026';
      process.env.MONGO_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/teamup';
      process.env.CLIENT_URL = 'https://teamup.vercel.app';
      assert.throws(() => validateEnv(), /JWT_SECRET must be at least 32 characters/);

      process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
      delete process.env.MONGO_URI;
      assert.throws(() => validateEnv(), /MONGO_URI/);

      process.env.MONGO_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/teamup';
      delete process.env.CLIENT_URL;
      assert.throws(() => validateEnv(), /CLIENT_URL/);

      process.env.CLIENT_URL = 'https://teamup.vercel.app';
      assert.doesNotThrow(() => validateEnv());
    } finally {
      process.env = prevEnv;
    }
  });

  it('CORS rejects disallowed browser origins in production', async () => {
    const prevEnv = { ...process.env };
    try {
      process.env.NODE_ENV = 'production';
      process.env.CLIENT_URL = 'https://teamup.vercel.app';

      const blocked = await request(app)
        .get('/api/health')
        .set('Origin', 'https://evil-site.example');
      assert.equal(blocked.status, 403);

      const allowed = await request(app)
        .get('/api/health')
        .set('Origin', 'https://teamup.vercel.app');
      assert.equal(allowed.status, 200);
    } finally {
      process.env = prevEnv;
    }
  });

  it('Privacy & Authorization: hides student emails in directory/projects and guards private team details', async () => {
    const dirRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${leaderToken}`);
    assert.equal(dirRes.status, 200);
    assert.ok(dirRes.body.users.length > 0);
    dirRes.body.users.forEach((u) => {
      assert.equal(u.email, undefined);
      assert.equal(u.password, undefined);
    });

    const projListRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${leaderToken}`);
    assert.equal(projListRes.status, 200);
    projListRes.body.projects.forEach((p) => {
      assert.equal(p.leader?.email, undefined);
    });

    // Lucas is not in newProjectId; he must be blocked from private team details
    const lucasLogin = await request(app).post('/api/auth/login').send({
      email: 'lucas@teamup.edu',
      password: 'Student@123',
    });
    const blockedTeamRes = await request(app)
      .get(`/api/teams/project/${newProjectId}`)
      .set('Authorization', `Bearer ${lucasLogin.body.token}`);
    assert.equal(blockedTeamRes.status, 403);
  });

  it('Search endpoints safely escape regex metacharacters without 500 errors', async () => {
    const res = await request(app)
      .get('/api/projects?search=%5Binvalid(regex*')
      .set('Authorization', `Bearer ${leaderToken}`);
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.projects));

    const userRes = await request(app)
      .get('/api/users?search=%5B%2B%3F')
      .set('Authorization', `Bearer ${leaderToken}`);
    assert.equal(userRes.status, 200);
    assert.ok(Array.isArray(userRes.body.users));
  });

  it('Deleting a project leader cleans up their led projects safely without orphan crashes', async () => {
    const tempLeaderReg = await request(app).post('/api/auth/register').send({
      name: 'Temp Leader',
      email: 'templeader@teamup.edu',
      password: 'Password123!',
      role: 'leader',
    });
    assert.equal(tempLeaderReg.status, 201);
    const tempId = tempLeaderReg.body.user._id;

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tempLeaderReg.body.token}`)
      .send({
        title: 'Temporary Led Project',
        description: 'Should cascade delete when leader is removed by admin',
      });
    assert.equal(projRes.status, 201);
    const tempProjId = projRes.body.project._id;

    const delRes = await request(app)
      .delete(`/api/admin/users/${tempId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.status, 200);

    const fetchDeletedProj = await request(app)
      .get(`/api/projects/${tempProjId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(fetchDeletedProj.status, 404);
  });

  it('Auth rate limiter returns 429 when max attempts are exceeded', async () => {
    const prevMax = process.env.AUTH_RATE_LIMIT_MAX;
    try {
      process.env.AUTH_RATE_LIMIT_MAX = '2';
      await request(app).post('/api/auth/login').send({ email: 'a@b.com', password: 'wrong' });
      await request(app).post('/api/auth/login').send({ email: 'a@b.com', password: 'wrong' });
      const limited = await request(app)
        .post('/api/auth/login')
        .send({ email: 'a@b.com', password: 'wrong' });
      assert.equal(limited.status, 429);
    } finally {
      if (prevMax === undefined) delete process.env.AUTH_RATE_LIMIT_MAX;
      else process.env.AUTH_RATE_LIMIT_MAX = prevMax;
    }
  });
});
