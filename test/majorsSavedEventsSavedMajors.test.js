import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { createApp } from '../src/app.js';
import sequelize from '../src/config/database.js';
import swaggerSpec from '../src/config/swagger.js';
import {
  Event,
  Major,
  SavedEvent,
  SavedMajor,
  StudentProfile,
  University,
  UniversityMajor,
  User,
} from '../src/model/index.js';

let server;
let baseUrl;

const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET || 'my_super_secret_key';

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, ACCESS_SECRET, {
    expiresIn: '15m',
  });
}

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { status: res.status, data };
}

describe('Majors, Saved Events & Saved Majors APIs', () => {
  let adminUser;
  let facultyUser;
  let student1User;
  let student2User;
  let student1Profile;
  let student2Profile;

  let adminToken;
  let facultyToken;
  let student1Token;
  let student2Token;

  let uni1;
  let uni2;

  const createdMajorIds = [];
  const createdEventIds = [];

  before(async () => {
    await sequelize.authenticate();

    const passwordHash = await bcrypt.hash('TestPassword123!', 10);

    adminUser = await User.create({
      name: `Admin Major ${suffix}`,
      email: `admin_major_${suffix}@example.com`,
      phone: '010200100',
      password_hash: passwordHash,
      role: 'admin',
      isEmailVerified: true,
    });

    facultyUser = await User.create({
      name: `Faculty Major ${suffix}`,
      email: `faculty_major_${suffix}@example.com`,
      phone: '010200101',
      password_hash: passwordHash,
      role: 'faculty',
      isEmailVerified: true,
    });

    student1User = await User.create({
      name: `Student1 Major ${suffix}`,
      email: `student1_major_${suffix}@example.com`,
      phone: '010200102',
      password_hash: passwordHash,
      role: 'student',
      isEmailVerified: true,
    });
    student1Profile = await StudentProfile.create({ user_id: student1User.id });

    student2User = await User.create({
      name: `Student2 Major ${suffix}`,
      email: `student2_major_${suffix}@example.com`,
      phone: '010200103',
      password_hash: passwordHash,
      role: 'student',
      isEmailVerified: true,
    });
    student2Profile = await StudentProfile.create({ user_id: student2User.id });

    adminToken = signToken(adminUser);
    facultyToken = signToken(facultyUser);
    student1Token = signToken(student1User);
    student2Token = signToken(student2User);

    uni1 = await University.create({
      name: `Major Test Uni One ${suffix}`,
      slug: `major-test-uni-one-${suffix}`,
      shortName: 'MTU1',
      type: 'public',
      province: 'Phnom Penh',
    });

    uni2 = await University.create({
      name: `Major Test Uni Two ${suffix}`,
      slug: `major-test-uni-two-${suffix}`,
      shortName: 'MTU2',
      type: 'private',
      province: 'Battambang',
    });

    const app = createApp();
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    try {
      const profileIds = [student1Profile?.id, student2Profile?.id].filter(Boolean);
      if (profileIds.length > 0) {
        await SavedMajor.destroy({ where: { student_id: { [Op.in]: profileIds } } });
        await SavedEvent.destroy({ where: { student_id: { [Op.in]: profileIds } } });
      }
      if (createdEventIds.length > 0) {
        await Event.destroy({ where: { id: { [Op.in]: createdEventIds } } });
      }
      if (createdMajorIds.length > 0) {
        await UniversityMajor.destroy({ where: { majorId: { [Op.in]: createdMajorIds } } });
        await Major.destroy({ where: { id: { [Op.in]: createdMajorIds } } });
      }
      const uniIds = [uni1?.id, uni2?.id].filter(Boolean);
      if (uniIds.length > 0) {
        await University.destroy({ where: { id: { [Op.in]: uniIds } } });
      }
      if (profileIds.length > 0) {
        await StudentProfile.destroy({ where: { id: { [Op.in]: profileIds } } });
      }
      const userIds = [adminUser?.id, facultyUser?.id, student1User?.id, student2User?.id].filter(
        Boolean
      );
      if (userIds.length > 0) {
        await User.destroy({ where: { id: { [Op.in]: userIds } } });
      }
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      await sequelize.close();
    }
  });

  // =========================================================================
  // 1. MAJOR APIs
  // =========================================================================
  describe('Major APIs (/api/majors)', () => {
    let major1Id;
    let major2Id;
    let major3Id;

    test('rejects unauthenticated and non-admin create/update/delete requests', async () => {
      const payload = { name: `Unauth Major ${suffix}` };

      assert.equal((await request('/api/majors', { method: 'POST', body: payload })).status, 401);
      assert.equal(
        (await request('/api/majors', { method: 'POST', token: student1Token, body: payload })).status,
        403
      );
      assert.equal(
        (await request('/api/majors', { method: 'POST', token: facultyToken, body: payload })).status,
        403
      );
      assert.equal((await request('/api/majors/1', { method: 'PUT', body: payload })).status, 401);
      assert.equal(
        (await request('/api/majors/1', { method: 'PUT', token: student1Token, body: payload })).status,
        403
      );
      assert.equal((await request('/api/majors/1', { method: 'DELETE' })).status, 401);
      assert.equal(
        (await request('/api/majors/1', { method: 'DELETE', token: student1Token })).status,
        403
      );
    });

    test('validates major payload and universityIds foreign keys', async () => {
      assert.equal(
        (await request('/api/majors', { method: 'POST', token: adminToken, body: {} })).status,
        400
      );
      assert.equal(
        (
          await request('/api/majors', {
            method: 'POST',
            token: adminToken,
            body: { name: '   ' },
          })
        ).status,
        400
      );
      assert.equal(
        (
          await request('/api/majors', {
            method: 'POST',
            token: adminToken,
            body: { name: `Bad Array ${suffix}`, universityIds: 'not-array' },
          })
        ).status,
        400
      );
      assert.equal(
        (
          await request('/api/majors', {
            method: 'POST',
            token: adminToken,
            body: { name: `Missing Uni ${suffix}`, universityIds: [99999999] },
          })
        ).status,
        404
      );
    });

    test('admin creates majors, rejects duplicate names, and public retrieves details', async () => {
      const res1 = await request('/api/majors', {
        method: 'POST',
        token: adminToken,
        body: {
          name: `AI Engineering ${suffix}`,
          description: 'Machine learning and intelligent systems.',
          degreeLevel: 'Bachelor',
          universityIds: [uni1.id, uni2.id],
        },
      });
      assert.equal(res1.status, 201);
      assert.equal(res1.data.data.name, `AI Engineering ${suffix}`);
      assert.equal(res1.data.data.universities.length, 2);
      major1Id = res1.data.data.id;
      createdMajorIds.push(major1Id);

      // Duplicate major name -> 409
      const dup = await request('/api/majors', {
        method: 'POST',
        token: adminToken,
        body: { name: `AI Engineering ${suffix}` },
      });
      assert.equal(dup.status, 409);

      const res2 = await request('/api/majors', {
        method: 'POST',
        token: adminToken,
        body: {
          name: `Biotech Research ${suffix}`,
          description: 'Applied biological engineering.',
          degreeLevel: 'Master',
          universityIds: [uni2.id],
        },
      });
      assert.equal(res2.status, 201);
      major2Id = res2.data.data.id;
      createdMajorIds.push(major2Id);

      const res3 = await request('/api/majors', {
        method: 'POST',
        token: adminToken,
        body: {
          name: `Cybersecurity ${suffix}`,
          degreeLevel: 'Bachelor',
        },
      });
      assert.equal(res3.status, 201);
      assert.equal(res3.data.data.universities.length, 0);
      major3Id = res3.data.data.id;
      createdMajorIds.push(major3Id);

      // Detail endpoint
      const detail = await request(`/api/majors/${major1Id}`);
      assert.equal(detail.status, 200);
      assert.equal(detail.data.data.id, major1Id);
      assert.equal(detail.data.data.universities.length, 2);

      assert.equal((await request('/api/majors/abc')).status, 400);
      assert.equal((await request('/api/majors/99999999')).status, 404);
    });

    test('supports pagination, search, filters, and sorting on GET /api/majors', async () => {
      // Search by name
      const searchRes = await request(`/api/majors?search=${encodeURIComponent(`Biotech Research ${suffix}`)}`);
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.data.data.length, 1);
      assert.equal(searchRes.data.data[0].id, major2Id);

      // Filter by degreeLevel
      const degreeRes = await request(`/api/majors?degreeLevel=Bachelor&search=${encodeURIComponent(suffix)}`);
      assert.equal(degreeRes.status, 200);
      assert.equal(degreeRes.data.data.length, 2);

      // Filter by universityId
      const uniRes = await request(`/api/majors?universityId=${uni1.id}&search=${encodeURIComponent(suffix)}`);
      assert.equal(uniRes.status, 200);
      assert.equal(uniRes.data.data.length, 1);
      assert.equal(uniRes.data.data[0].id, major1Id);

      // Pagination & sorting
      const page1 = await request(`/api/majors?search=${encodeURIComponent(suffix)}&sort=name_desc&page=1&limit=2`);
      assert.equal(page1.status, 200);
      assert.equal(page1.data.data.length, 2);
      assert.equal(page1.data.pagination.total, 3);
      assert.equal(page1.data.pagination.totalPages, 2);
      assert.equal(page1.data.data[0].id, major3Id);
      assert.equal(page1.data.data[1].id, major2Id);

      // Malformed queries -> 400
      for (const q of ['page=0', 'limit=101', 'universityId=abc', 'sort=invalid', 'search=']) {
        assert.equal((await request(`/api/majors?${q}`)).status, 400);
      }
    });

    test('admin updates and deletes a major', async () => {
      // Empty body -> 400
      assert.equal(
        (await request(`/api/majors/${major2Id}`, { method: 'PUT', token: adminToken, body: {} })).status,
        400
      );

      // Duplicate name conflict -> 409
      assert.equal(
        (
          await request(`/api/majors/${major2Id}`, {
            method: 'PUT',
            token: adminToken,
            body: { name: `AI Engineering ${suffix}` },
          })
        ).status,
        409
      );

      const updateRes = await request(`/api/majors/${major2Id}`, {
        method: 'PUT',
        token: adminToken,
        body: {
          name: `Biotech Updated ${suffix}`,
          degreeLevel: 'PhD',
          universityIds: [uni1.id],
        },
      });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.data.data.name, `Biotech Updated ${suffix}`);
      assert.equal(updateRes.data.data.degreeLevel, 'PhD');
      assert.equal(updateRes.data.data.universities.length, 1);
      assert.equal(updateRes.data.data.universities[0].id, uni1.id);

      const delRes = await request(`/api/majors/${major3Id}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.equal(delRes.status, 200);
      assert.equal((await request(`/api/majors/${major3Id}`)).status, 404);
    });
  });

  // =========================================================================
  // 2. SAVED EVENTS APIs
  // =========================================================================
  describe('Saved Events APIs (/api/saved-events)', () => {
    let targetEventId;

    before(async () => {
      const res = await request('/api/events', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni1.id,
          title: `Saved Event Target ${suffix}`,
          description: 'Event for bookmarking test.',
          event_type: 'seminar',
          start_datetime: '2027-07-01T09:00:00Z',
          end_datetime: '2027-07-01T12:00:00Z',
          location: 'RUPP Auditorium',
        },
      });
      targetEventId = res.data.data.id;
      createdEventIds.push(targetEventId);
    });

    test('enforces authentication and student-only role authorization', async () => {
      assert.equal((await request('/api/saved-events')).status, 401);
      assert.equal(
        (await request('/api/saved-events', { method: 'POST', body: { event_id: targetEventId } })).status,
        401
      );
      assert.equal((await request('/api/saved-events', { token: adminToken })).status, 403);
      assert.equal((await request('/api/saved-events', { token: facultyToken })).status, 403);
    });

    test('validates event_id and existence', async () => {
      assert.equal(
        (await request('/api/saved-events', { method: 'POST', token: student1Token, body: {} })).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-events', {
            method: 'POST',
            token: student1Token,
            body: { event_id: 'bad' },
          })
        ).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-events', {
            method: 'POST',
            token: student1Token,
            body: { event_id: 99999999 },
          })
        ).status,
        404
      );
      assert.equal((await request('/api/saved-events/abc', { token: student1Token })).status, 400);
      assert.equal((await request('/api/saved-events/99999999', { token: student1Token })).status, 404);
    });

    test('saves, prevents duplicates, checks, isolates per student, cascades on delete, and removes', async () => {
      const saveRes = await request('/api/saved-events', {
        method: 'POST',
        token: student1Token,
        body: { event_id: targetEventId, student_id: student2Profile.id },
      });
      assert.equal(saveRes.status, 201);
      assert.equal(saveRes.data.data.student_id, student1Profile.id);
      assert.equal(saveRes.data.data.event.id, targetEventId);
      assert.equal(saveRes.data.data.event.is_upcoming, true);
      assert.equal(saveRes.data.data.event.university.id, uni1.id);

      // Duplicate -> 409
      const dupRes = await request('/api/saved-events', {
        method: 'POST',
        token: student1Token,
        body: { event_id: targetEventId },
      });
      assert.equal(dupRes.status, 409);

      // Check isolation
      const check1 = await request(`/api/saved-events/${targetEventId}`, { token: student1Token });
      assert.equal(check1.status, 200);
      assert.equal(check1.data.data.is_saved, true);

      const check2 = await request(`/api/saved-events/${targetEventId}`, { token: student2Token });
      assert.equal(check2.status, 200);
      assert.equal(check2.data.data.is_saved, false);

      // List isolation
      const list1 = await request('/api/saved-events', { token: student1Token });
      assert.equal(list1.status, 200);
      assert.equal(list1.data.data.length, 1);

      const list2 = await request('/api/saved-events', { token: student2Token });
      assert.equal(list2.status, 200);
      assert.equal(list2.data.data.length, 0);

      // Student2 cannot remove student1's saved event
      assert.equal(
        (await request(`/api/saved-events/${targetEventId}`, { method: 'DELETE', token: student2Token })).status,
        404
      );

      // Student1 removes saved event
      assert.equal(
        (await request(`/api/saved-events/${targetEventId}`, { method: 'DELETE', token: student1Token })).status,
        200
      );

      // Re-save and verify FK ON DELETE CASCADE when event is deleted
      assert.equal(
        (
          await request('/api/saved-events', {
            method: 'POST',
            token: student1Token,
            body: { event_id: targetEventId },
          })
        ).status,
        201
      );
      assert.equal(
        (await request(`/api/events/${targetEventId}`, { method: 'DELETE', token: adminToken })).status,
        200
      );
      const afterCascade = await request('/api/saved-events', { token: student1Token });
      assert.equal(afterCascade.status, 200);
      assert.equal(afterCascade.data.data.length, 0);
    });
  });

  // =========================================================================
  // 3. SAVED MAJORS APIs
  // =========================================================================
  describe('Saved Majors APIs (/api/saved-majors)', () => {
    let targetMajorId;

    before(async () => {
      const res = await request('/api/majors', {
        method: 'POST',
        token: adminToken,
        body: {
          name: `Saved Major Target ${suffix}`,
          description: 'Major for bookmarking test.',
          degreeLevel: 'Bachelor',
        },
      });
      targetMajorId = res.data.data.id;
      createdMajorIds.push(targetMajorId);
    });

    test('enforces authentication and student-only role authorization', async () => {
      assert.equal((await request('/api/saved-majors')).status, 401);
      assert.equal(
        (await request('/api/saved-majors', { method: 'POST', body: { major_id: targetMajorId } })).status,
        401
      );
      assert.equal((await request('/api/saved-majors', { token: adminToken })).status, 403);
      assert.equal((await request('/api/saved-majors', { token: facultyToken })).status, 403);
    });

    test('validates major_id and existence', async () => {
      assert.equal(
        (await request('/api/saved-majors', { method: 'POST', token: student1Token, body: {} })).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-majors', {
            method: 'POST',
            token: student1Token,
            body: { major_id: 0 },
          })
        ).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-majors', {
            method: 'POST',
            token: student1Token,
            body: { major_id: 99999999 },
          })
        ).status,
        404
      );
      assert.equal((await request('/api/saved-majors/abc', { token: student1Token })).status, 400);
      assert.equal((await request('/api/saved-majors/99999999', { token: student1Token })).status, 404);
    });

    test('saves, prevents duplicates, checks, isolates per student, cascades on delete, and removes', async () => {
      const saveRes = await request('/api/saved-majors', {
        method: 'POST',
        token: student1Token,
        body: { major_id: targetMajorId, student_id: student2Profile.id },
      });
      assert.equal(saveRes.status, 201);
      assert.equal(saveRes.data.data.student_id, student1Profile.id);
      assert.equal(saveRes.data.data.major.id, targetMajorId);

      // Duplicate -> 409
      assert.equal(
        (
          await request('/api/saved-majors', {
            method: 'POST',
            token: student1Token,
            body: { major_id: targetMajorId },
          })
        ).status,
        409
      );

      // Check isolation
      const check1 = await request(`/api/saved-majors/${targetMajorId}`, { token: student1Token });
      assert.equal(check1.status, 200);
      assert.equal(check1.data.data.is_saved, true);

      const check2 = await request(`/api/saved-majors/${targetMajorId}`, { token: student2Token });
      assert.equal(check2.status, 200);
      assert.equal(check2.data.data.is_saved, false);

      // List isolation
      const list1 = await request('/api/saved-majors', { token: student1Token });
      assert.equal(list1.status, 200);
      assert.equal(list1.data.data.length, 1);

      const list2 = await request('/api/saved-majors', { token: student2Token });
      assert.equal(list2.status, 200);
      assert.equal(list2.data.data.length, 0);

      // Student2 cannot remove student1's saved major
      assert.equal(
        (await request(`/api/saved-majors/${targetMajorId}`, { method: 'DELETE', token: student2Token })).status,
        404
      );

      // Student1 removes saved major
      assert.equal(
        (await request(`/api/saved-majors/${targetMajorId}`, { method: 'DELETE', token: student1Token })).status,
        200
      );

      // Re-save and verify FK ON DELETE CASCADE when major is deleted
      assert.equal(
        (
          await request('/api/saved-majors', {
            method: 'POST',
            token: student1Token,
            body: { major_id: targetMajorId },
          })
        ).status,
        201
      );
      assert.equal(
        (await request(`/api/majors/${targetMajorId}`, { method: 'DELETE', token: adminToken })).status,
        200
      );
      const afterCascade = await request('/api/saved-majors', { token: student1Token });
      assert.equal(afterCascade.status, 200);
      assert.equal(afterCascade.data.data.length, 0);
    });
  });

  // =========================================================================
  // 4. SWAGGER COVERAGE
  // =========================================================================
  describe('Swagger Documentation', () => {
    test('registers Major, Saved Events, and Saved Majors endpoints in OpenAPI spec', () => {
      const paths = swaggerSpec.paths || {};
      assert.ok(paths['/api/majors']?.get);
      assert.ok(paths['/api/majors']?.post);
      assert.ok(paths['/api/majors/{id}']?.get);
      assert.ok(paths['/api/majors/{id}']?.put);
      assert.ok(paths['/api/majors/{id}']?.delete);

      assert.ok(paths['/api/saved-events']?.get);
      assert.ok(paths['/api/saved-events']?.post);
      assert.ok(paths['/api/saved-events/{eventId}']?.get);
      assert.ok(paths['/api/saved-events/{eventId}']?.delete);

      assert.ok(paths['/api/saved-majors']?.get);
      assert.ok(paths['/api/saved-majors']?.post);
      assert.ok(paths['/api/saved-majors/{majorId}']?.get);
      assert.ok(paths['/api/saved-majors/{majorId}']?.delete);
    });
  });
});
