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
  Favorite,
  SavedScholarship,
  Scholarship,
  StudentProfile,
  University,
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

describe('Scholarships, Events, Saved Universities & Saved Scholarships APIs', () => {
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

  const createdScholarshipIds = [];
  const createdEventIds = [];

  before(async () => {
    await sequelize.authenticate();

    const passwordHash = await bcrypt.hash('TestPassword123!', 10);

    adminUser = await User.create({
      name: `Admin ${suffix}`,
      email: `admin_test_${suffix}@example.com`,
      phone: '010100100',
      password_hash: passwordHash,
      role: 'admin',
      isEmailVerified: true,
    });

    facultyUser = await User.create({
      name: `Faculty ${suffix}`,
      email: `faculty_test_${suffix}@example.com`,
      phone: '010100101',
      password_hash: passwordHash,
      role: 'faculty',
      isEmailVerified: true,
    });

    student1User = await User.create({
      name: `Student One ${suffix}`,
      email: `student1_test_${suffix}@example.com`,
      phone: '010100102',
      password_hash: passwordHash,
      role: 'student',
      isEmailVerified: true,
    });
    student1Profile = await StudentProfile.create({ user_id: student1User.id });

    student2User = await User.create({
      name: `Student Two ${suffix}`,
      email: `student2_test_${suffix}@example.com`,
      phone: '010100103',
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
      name: `Test Alpha University ${suffix}`,
      slug: `test-alpha-uni-${suffix}`,
      shortName: 'TAU',
      type: 'public',
      province: 'Phnom Penh',
      imageUrl: 'https://example.com/tau.jpg',
      logoUrl: 'https://example.com/tau-logo.png',
    });

    uni2 = await University.create({
      name: `Test Beta Institute ${suffix}`,
      slug: `test-beta-inst-${suffix}`,
      shortName: 'TBI',
      type: 'private',
      province: 'Siem Reap',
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
        await SavedScholarship.destroy({ where: { student_id: { [Op.in]: profileIds } } });
        await Favorite.destroy({ where: { student_id: { [Op.in]: profileIds } } });
      }
      if (createdEventIds.length > 0) {
        await Event.destroy({ where: { id: { [Op.in]: createdEventIds } } });
      }
      if (createdScholarshipIds.length > 0) {
        await Scholarship.destroy({ where: { id: { [Op.in]: createdScholarshipIds } } });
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
  // 1. SCHOLARSHIP APIs
  // =========================================================================
  describe('Scholarship APIs (/api/scholarships)', () => {
    let scholarship1Id;
    let scholarship2Id;
    let scholarship3Id;

    test('rejects unauthenticated and non-admin create/update/delete requests', async () => {
      const payload = { title: `Unauthorized Scholarship ${suffix}` };

      assert.equal(
        (await request('/api/scholarships', { method: 'POST', body: payload })).status,
        401
      );
      assert.equal(
        (
          await request('/api/scholarships', {
            method: 'POST',
            token: student1Token,
            body: payload,
          })
        ).status,
        403
      );
      assert.equal(
        (
          await request('/api/scholarships', {
            method: 'POST',
            token: facultyToken,
            body: payload,
          })
        ).status,
        403
      );
      assert.equal(
        (await request('/api/scholarships/1', { method: 'PUT', body: payload })).status,
        401
      );
      assert.equal(
        (
          await request('/api/scholarships/1', {
            method: 'PUT',
            token: student1Token,
            body: payload,
          })
        ).status,
        403
      );
      assert.equal(
        (await request('/api/scholarships/1', { method: 'DELETE' })).status,
        401
      );
      assert.equal(
        (
          await request('/api/scholarships/1', {
            method: 'DELETE',
            token: student1Token,
          })
        ).status,
        403
      );
    });

    test('validates scholarship request body and foreign keys', async () => {
      // Missing title
      const missingTitle = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: { provider: 'MoEYS' },
      });
      assert.equal(missingTitle.status, 400);

      // Empty title
      const emptyTitle = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: { title: '   ' },
      });
      assert.equal(emptyTitle.status, 400);

      // Invalid funding_type
      const badFunding = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: { title: 'Bad Funding', funding_type: 'free_money' },
      });
      assert.equal(badFunding.status, 400);

      // Invalid deadline calendar date
      const badDate = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: { title: 'Bad Deadline', deadline: '2026-02-30' },
      });
      assert.equal(badDate.status, 400);

      // Invalid URL
      const badUrl = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: { title: 'Bad URL', application_link: 'ftp://invalid.example.com' },
      });
      assert.equal(badUrl.status, 400);

      // Nonexistent university foreign key
      const missingUni = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: { title: 'Bad Uni FK', university_id: 99999999 },
      });
      assert.equal(missingUni.status, 404);
    });

    test('admin creates scholarships and public retrieves details with university info', async () => {
      const res1 = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni1.id,
          title: `STEM Merit 100% ${suffix}`,
          provider: 'Ministry of Education',
          country: 'Cambodia',
          description: 'Full tuition coverage for STEM students.',
          eligibility: 'Cambodian citizen with BacII Grade A',
          funding_type: 'full',
          degree_level: 'bachelor',
          deadline: '2027-06-30',
          application_link: 'https://example.com/stem',
          status: 'active',
        },
      });
      assert.equal(res1.status, 201);
      assert.ok(res1.data.data.id);
      assert.equal(res1.data.data.university.id, uni1.id);
      assert.equal(res1.data.data.university.name, uni1.name);
      scholarship1Id = res1.data.data.id;
      createdScholarshipIds.push(scholarship1Id);

      const res2 = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni2.id,
          title: `Tech Partial Grant ${suffix}`,
          provider: 'Tech Foundation',
          country: 'Cambodia',
          eligibility: 'GPA 3.0 or higher in Science',
          funding_type: 'partial',
          degree_level: 'bachelor',
          deadline: '2027-03-15',
          status: 'active',
        },
      });
      assert.equal(res2.status, 201);
      scholarship2Id = res2.data.data.id;
      createdScholarshipIds.push(scholarship2Id);

      const res3 = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: null,
          title: `Global Master Stipend ${suffix}`,
          provider: 'International Aid',
          country: 'Japan',
          eligibility: 'Bachelor degree holder',
          funding_type: 'stipend',
          degree_level: 'master',
          deadline: '2026-01-10',
          status: 'expired',
        },
      });
      assert.equal(res3.status, 201);
      assert.equal(res3.data.data.university, null);
      scholarship3Id = res3.data.data.id;
      createdScholarshipIds.push(scholarship3Id);

      // Detail endpoint
      const detailRes = await request(`/api/scholarships/${scholarship1Id}`);
      assert.equal(detailRes.status, 200);
      assert.equal(detailRes.data.data.id, scholarship1Id);
      assert.equal(detailRes.data.data.university.shortName, 'TAU');

      // Invalid & missing IDs
      assert.equal((await request('/api/scholarships/not-an-id')).status, 400);
      assert.equal((await request('/api/scholarships/99999999')).status, 404);
    });

    test('supports pagination, search, filters, and sorting on GET /api/scholarships', async () => {
      // Search by title with LIKE wildcard character '%'
      const searchRes = await request(`/api/scholarships?search=${encodeURIComponent(`100% ${suffix}`)}`);
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.data.data.length, 1);
      assert.equal(searchRes.data.data[0].id, scholarship1Id);

      // Filter by university
      const uniFilterRes = await request(`/api/scholarships?universityId=${uni2.id}&search=${encodeURIComponent(suffix)}`);
      assert.equal(uniFilterRes.status, 200);
      assert.equal(uniFilterRes.data.data.length, 1);
      assert.equal(uniFilterRes.data.data[0].id, scholarship2Id);

      // Filter by funding_type
      const typeFilterRes = await request(`/api/scholarships?funding_type=stipend&search=${encodeURIComponent(suffix)}`);
      assert.equal(typeFilterRes.status, 200);
      assert.equal(typeFilterRes.data.data.length, 1);
      assert.equal(typeFilterRes.data.data[0].id, scholarship3Id);

      // Filter by eligibility and degree_level
      const eligRes = await request(`/api/scholarships?eligibility=BacII&degree_level=bachelor&search=${encodeURIComponent(suffix)}`);
      assert.equal(eligRes.status, 200);
      assert.equal(eligRes.data.data.length, 1);
      assert.equal(eligRes.data.data[0].id, scholarship1Id);

      // Pagination & sorting
      const page1 = await request(`/api/scholarships?search=${encodeURIComponent(suffix)}&sort=deadline_asc&page=1&limit=2`);
      assert.equal(page1.status, 200);
      assert.equal(page1.data.data.length, 2);
      assert.equal(page1.data.pagination.page, 1);
      assert.equal(page1.data.pagination.limit, 2);
      assert.equal(page1.data.pagination.total, 3);
      assert.equal(page1.data.pagination.totalPages, 2);
      assert.equal(page1.data.data[0].id, scholarship3Id);
      assert.equal(page1.data.data[1].id, scholarship2Id);

      const page2 = await request(`/api/scholarships?search=${encodeURIComponent(suffix)}&sort=deadline_asc&page=2&limit=2`);
      assert.equal(page2.status, 200);
      assert.equal(page2.data.data.length, 1);
      assert.equal(page2.data.data[0].id, scholarship1Id);

      // Malformed query params
      for (const q of ['page=0', 'limit=101', 'universityId=abc', 'funding_type=unknown', 'sort=drop', 'search=']) {
        const bad = await request(`/api/scholarships?${q}`);
        assert.equal(bad.status, 400, `Query "${q}" should return 400`);
      }
    });

    test('admin updates and deletes a scholarship', async () => {
      // Empty PUT body -> 400
      assert.equal(
        (await request(`/api/scholarships/${scholarship2Id}`, { method: 'PUT', token: adminToken, body: {} })).status,
        400
      );

      const updateRes = await request(`/api/scholarships/${scholarship2Id}`, {
        method: 'PUT',
        token: adminToken,
        body: {
          title: `Tech Tuition Grant Updated ${suffix}`,
          funding_type: 'tuition_only',
          university_id: uni1.id,
        },
      });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.data.data.title, `Tech Tuition Grant Updated ${suffix}`);
      assert.equal(updateRes.data.data.funding_type, 'tuition_only');
      assert.equal(updateRes.data.data.university.id, uni1.id);

      const deleteRes = await request(`/api/scholarships/${scholarship3Id}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.equal(deleteRes.status, 200);
      assert.equal((await request(`/api/scholarships/${scholarship3Id}`)).status, 404);
    });
  });

  // =========================================================================
  // 2. EVENT APIs
  // =========================================================================
  describe('Event APIs (/api/events)', () => {
    let upcomingEventId;
    let expiredEventId;
    let cancelledEventId;

    test('rejects unauthenticated and non-admin create/update/delete requests', async () => {
      const payload = {
        university_id: uni1.id,
        title: `Event ${suffix}`,
        start_datetime: '2027-05-01T09:00:00Z',
      };

      assert.equal(
        (await request('/api/events', { method: 'POST', body: payload })).status,
        401
      );
      assert.equal(
        (await request('/api/events', { method: 'POST', token: student1Token, body: payload })).status,
        403
      );
      assert.equal(
        (await request('/api/events', { method: 'POST', token: facultyToken, body: payload })).status,
        403
      );
      assert.equal(
        (await request('/api/events/1', { method: 'PUT', token: student1Token, body: payload })).status,
        403
      );
      assert.equal(
        (await request('/api/events/1', { method: 'DELETE', token: student1Token })).status,
        403
      );
    });

    test('validates event payload and university FK', async () => {
      // Missing required fields
      assert.equal(
        (await request('/api/events', { method: 'POST', token: adminToken, body: { title: 'No Uni' } })).status,
        400
      );
      assert.equal(
        (
          await request('/api/events', {
            method: 'POST',
            token: adminToken,
            body: { university_id: uni1.id, title: 'No Start Date' },
          })
        ).status,
        400
      );

      // end_datetime before start_datetime
      assert.equal(
        (
          await request('/api/events', {
            method: 'POST',
            token: adminToken,
            body: {
              university_id: uni1.id,
              title: 'Invalid Range',
              start_datetime: '2027-05-10T10:00:00Z',
              end_datetime: '2027-05-10T08:00:00Z',
            },
          })
        ).status,
        400
      );

      // Invalid datetime
      assert.equal(
        (
          await request('/api/events', {
            method: 'POST',
            token: adminToken,
            body: {
              university_id: uni1.id,
              title: 'Bad Date',
              start_datetime: '2026-02-30T10:00:00Z',
            },
          })
        ).status,
        400
      );

      // Nonexistent university FK
      assert.equal(
        (
          await request('/api/events', {
            method: 'POST',
            token: adminToken,
            body: {
              university_id: 99999999,
              title: 'Missing Uni',
              start_datetime: '2027-05-10T10:00:00Z',
            },
          })
        ).status,
        404
      );
    });

    test('admin creates upcoming, expired, and cancelled events and handles lifecycle flags', async () => {
      const futureRes = await request('/api/events', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni1.id,
          title: `Open House Upcoming ${suffix}`,
          description: 'Explore campus and meet professors.',
          event_type: 'open_house',
          start_datetime: '2027-05-20T08:30:00Z',
          end_datetime: '2027-05-20T16:00:00Z',
          location: 'Main Campus Hall A',
          registration_enabled: true,
          status: 'active',
        },
      });
      assert.equal(futureRes.status, 201);
      assert.equal(futureRes.data.data.is_expired, false);
      assert.equal(futureRes.data.data.is_upcoming, true);
      assert.equal(futureRes.data.data.can_register, true);
      assert.equal(futureRes.data.data.university.imageUrl, 'https://example.com/tau.jpg');
      upcomingEventId = futureRes.data.data.id;
      createdEventIds.push(upcomingEventId);

      const pastRes = await request('/api/events', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni2.id,
          title: `Past Workshop ${suffix}`,
          description: 'Career prep workshop.',
          event_type: 'workshop',
          start_datetime: '2024-03-10T09:00:00Z',
          end_datetime: '2024-03-10T12:00:00Z',
          location: 'Siem Reap Hall',
          registration_enabled: true,
          status: 'active',
        },
      });
      assert.equal(pastRes.status, 201);
      assert.equal(pastRes.data.data.is_expired, true);
      assert.equal(pastRes.data.data.is_upcoming, false);
      assert.equal(pastRes.data.data.can_register, false);
      expiredEventId = pastRes.data.data.id;
      createdEventIds.push(expiredEventId);

      const cancelledRes = await request('/api/events', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni1.id,
          title: `Cancelled Webinar ${suffix}`,
          event_type: 'webinar',
          start_datetime: '2027-08-01T14:00:00Z',
          registration_enabled: true,
          status: 'cancelled',
        },
      });
      assert.equal(cancelledRes.status, 201);
      assert.equal(cancelledRes.data.data.is_expired, false);
      assert.equal(cancelledRes.data.data.is_upcoming, false);
      assert.equal(cancelledRes.data.data.can_register, false);
      cancelledEventId = cancelledRes.data.data.id;
      createdEventIds.push(cancelledEventId);

      // Detail endpoint
      const detail = await request(`/api/events/${upcomingEventId}`);
      assert.equal(detail.status, 200);
      assert.equal(detail.data.data.location, 'Main Campus Hall A');

      assert.equal((await request('/api/events/abc')).status, 400);
      assert.equal((await request('/api/events/99999999')).status, 404);
    });

    test('supports pagination, search, type/date/upcoming/expired filters, and sorting on GET /api/events', async () => {
      // Search by name
      const searchRes = await request(`/api/events?search=${encodeURIComponent(`Open House Upcoming ${suffix}`)}`);
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.data.data.length, 1);
      assert.equal(searchRes.data.data[0].id, upcomingEventId);

      // Filter by event_type
      const typeRes = await request(`/api/events?event_type=workshop&search=${encodeURIComponent(suffix)}`);
      assert.equal(typeRes.status, 200);
      assert.equal(typeRes.data.data.length, 1);
      assert.equal(typeRes.data.data[0].id, expiredEventId);

      // Filter by exact date
      const dateRes = await request(`/api/events?date=2027-05-20&search=${encodeURIComponent(suffix)}`);
      assert.equal(dateRes.status, 200);
      assert.equal(dateRes.data.data.length, 1);
      assert.equal(dateRes.data.data[0].id, upcomingEventId);

      // Filter upcoming=true excludes expired & cancelled
      const upcomingRes = await request(`/api/events?upcoming=true&search=${encodeURIComponent(suffix)}`);
      assert.equal(upcomingRes.status, 200);
      assert.equal(upcomingRes.data.data.length, 1);
      assert.equal(upcomingRes.data.data[0].id, upcomingEventId);

      // Filter expired=true returns only past event
      const expiredRes = await request(`/api/events?expired=true&search=${encodeURIComponent(suffix)}`);
      assert.equal(expiredRes.status, 200);
      assert.equal(expiredRes.data.data.length, 1);
      assert.equal(expiredRes.data.data[0].id, expiredEventId);

      // Pagination & sorting
      const sorted = await request(`/api/events?search=${encodeURIComponent(suffix)}&sort=start_desc&page=1&limit=2`);
      assert.equal(sorted.status, 200);
      assert.equal(sorted.data.data.length, 2);
      assert.equal(sorted.data.pagination.total, 3);
      assert.equal(sorted.data.pagination.totalPages, 2);
      assert.equal(sorted.data.data[0].id, cancelledEventId);
      assert.equal(sorted.data.data[1].id, upcomingEventId);

      // Malformed query params
      for (const q of [
        'upcoming=maybe',
        'upcoming=true&expired=true',
        'date=2026-02-30',
        'startDate=2027-06-01&endDate=2027-05-01',
        'event_type=party',
      ]) {
        assert.equal((await request(`/api/events?${q}`)).status, 400, `Query "${q}" should return 400`);
      }
    });

    test('admin updates and deletes an event', async () => {
      // end_datetime before existing start_datetime -> 400
      assert.equal(
        (
          await request(`/api/events/${upcomingEventId}`, {
            method: 'PUT',
            token: adminToken,
            body: { end_datetime: '2027-05-19T08:00:00Z' },
          })
        ).status,
        400
      );

      const updateRes = await request(`/api/events/${upcomingEventId}`, {
        method: 'PUT',
        token: adminToken,
        body: { location: 'Updated Hall B', event_type: 'fair' },
      });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.data.data.location, 'Updated Hall B');
      assert.equal(updateRes.data.data.event_type, 'fair');

      const delRes = await request(`/api/events/${cancelledEventId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.equal(delRes.status, 200);
      assert.equal((await request(`/api/events/${cancelledEventId}`)).status, 404);
    });
  });

  // =========================================================================
  // 3. SAVED UNIVERSITIES APIs
  // =========================================================================
  describe('Saved Universities APIs (/api/saved-universities)', () => {
    test('enforces authentication and student-only role authorization', async () => {
      assert.equal((await request('/api/saved-universities')).status, 401);
      assert.equal(
        (await request('/api/saved-universities', { method: 'POST', body: { university_id: uni1.id } })).status,
        401
      );
      assert.equal((await request('/api/saved-universities', { token: adminToken })).status, 403);
      assert.equal((await request('/api/saved-universities', { token: facultyToken })).status, 403);
      assert.equal(
        (
          await request('/api/saved-universities', {
            method: 'POST',
            token: adminToken,
            body: { university_id: uni1.id },
          })
        ).status,
        403
      );
    });

    test('validates university_id and existence', async () => {
      assert.equal(
        (await request('/api/saved-universities', { method: 'POST', token: student1Token, body: {} })).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-universities', {
            method: 'POST',
            token: student1Token,
            body: { university_id: 'abc' },
          })
        ).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-universities', {
            method: 'POST',
            token: student1Token,
            body: { university_id: 99999999 },
          })
        ).status,
        404
      );
      assert.equal((await request('/api/saved-universities/abc', { token: student1Token })).status, 400);
      assert.equal((await request('/api/saved-universities/99999999', { token: student1Token })).status, 404);
      assert.equal(
        (await request('/api/saved-universities/99999999', { method: 'DELETE', token: student1Token })).status,
        404
      );
    });

    test('saves, prevents duplicates, checks, isolates per student, and removes saved universities', async () => {
      // Save with spoofed student_id in body — must still bind to authenticated student1Profile.id
      const saveRes = await request('/api/saved-universities', {
        method: 'POST',
        token: student1Token,
        body: { university_id: uni1.id, student_id: student2Profile.id },
      });
      assert.equal(saveRes.status, 201);
      assert.equal(saveRes.data.data.student_id, student1Profile.id);
      assert.equal(saveRes.data.data.university.id, uni1.id);

      // Duplicate save -> 409
      const dupRes = await request('/api/saved-universities', {
        method: 'POST',
        token: student1Token,
        body: { university_id: uni1.id },
      });
      assert.equal(dupRes.status, 409);

      // Check status for student1 vs student2
      const check1 = await request(`/api/saved-universities/${uni1.id}`, { token: student1Token });
      assert.equal(check1.status, 200);
      assert.equal(check1.data.data.is_saved, true);

      const check2 = await request(`/api/saved-universities/${uni1.id}`, { token: student2Token });
      assert.equal(check2.status, 200);
      assert.equal(check2.data.data.is_saved, false);

      // List for student1 vs student2
      const list1 = await request('/api/saved-universities', { token: student1Token });
      assert.equal(list1.status, 200);
      assert.equal(list1.data.data.length, 1);
      assert.equal(list1.data.data[0].university.name, uni1.name);

      const list2 = await request('/api/saved-universities', { token: student2Token });
      assert.equal(list2.status, 200);
      assert.equal(list2.data.data.length, 0);

      // Student2 cannot delete student1's saved university
      const delOther = await request(`/api/saved-universities/${uni1.id}`, {
        method: 'DELETE',
        token: student2Token,
      });
      assert.equal(delOther.status, 404);

      // Student1 deletes saved university
      const delOwn = await request(`/api/saved-universities/${uni1.id}`, {
        method: 'DELETE',
        token: student1Token,
      });
      assert.equal(delOwn.status, 200);

      const checkAfter = await request(`/api/saved-universities/${uni1.id}`, { token: student1Token });
      assert.equal(checkAfter.status, 200);
      assert.equal(checkAfter.data.data.is_saved, false);
    });
  });

  // =========================================================================
  // 4. SAVED SCHOLARSHIPS APIs
  // =========================================================================
  describe('Saved Scholarships APIs (/api/saved-scholarships)', () => {
    let targetScholarshipId;

    before(async () => {
      const res = await request('/api/scholarships', {
        method: 'POST',
        token: adminToken,
        body: {
          university_id: uni1.id,
          title: `Saved Test Scholarship ${suffix}`,
          funding_type: 'full',
          degree_level: 'bachelor',
          deadline: '2027-09-01',
        },
      });
      targetScholarshipId = res.data.data.id;
      createdScholarshipIds.push(targetScholarshipId);
    });

    test('enforces authentication and student-only role authorization', async () => {
      assert.equal((await request('/api/saved-scholarships')).status, 401);
      assert.equal(
        (
          await request('/api/saved-scholarships', {
            method: 'POST',
            body: { scholarship_id: targetScholarshipId },
          })
        ).status,
        401
      );
      assert.equal((await request('/api/saved-scholarships', { token: adminToken })).status, 403);
      assert.equal((await request('/api/saved-scholarships', { token: facultyToken })).status, 403);
    });

    test('validates scholarship_id and existence', async () => {
      assert.equal(
        (await request('/api/saved-scholarships', { method: 'POST', token: student1Token, body: {} })).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-scholarships', {
            method: 'POST',
            token: student1Token,
            body: { scholarship_id: -1 },
          })
        ).status,
        400
      );
      assert.equal(
        (
          await request('/api/saved-scholarships', {
            method: 'POST',
            token: student1Token,
            body: { scholarship_id: 99999999 },
          })
        ).status,
        404
      );
      assert.equal((await request('/api/saved-scholarships/abc', { token: student1Token })).status, 400);
      assert.equal((await request('/api/saved-scholarships/99999999', { token: student1Token })).status, 404);
    });

    test('saves, prevents duplicates, checks, isolates per student, cascades on delete, and removes', async () => {
      // Save with spoofed student_id -> must bind to student1Profile.id
      const saveRes = await request('/api/saved-scholarships', {
        method: 'POST',
        token: student1Token,
        body: { scholarship_id: targetScholarshipId, student_id: student2Profile.id },
      });
      assert.equal(saveRes.status, 201);
      assert.equal(saveRes.data.data.student_id, student1Profile.id);
      assert.equal(saveRes.data.data.scholarship.id, targetScholarshipId);
      assert.equal(saveRes.data.data.scholarship.university.id, uni1.id);

      // Duplicate -> 409
      const dupRes = await request('/api/saved-scholarships', {
        method: 'POST',
        token: student1Token,
        body: { scholarship_id: targetScholarshipId },
      });
      assert.equal(dupRes.status, 409);

      // Check status isolation
      const check1 = await request(`/api/saved-scholarships/${targetScholarshipId}`, {
        token: student1Token,
      });
      assert.equal(check1.status, 200);
      assert.equal(check1.data.data.is_saved, true);

      const check2 = await request(`/api/saved-scholarships/${targetScholarshipId}`, {
        token: student2Token,
      });
      assert.equal(check2.status, 200);
      assert.equal(check2.data.data.is_saved, false);

      // List isolation
      const list1 = await request('/api/saved-scholarships', { token: student1Token });
      assert.equal(list1.status, 200);
      assert.equal(list1.data.data.length, 1);
      assert.equal(list1.data.data[0].scholarship.title, `Saved Test Scholarship ${suffix}`);

      const list2 = await request('/api/saved-scholarships', { token: student2Token });
      assert.equal(list2.status, 200);
      assert.equal(list2.data.data.length, 0);

      // Student2 cannot remove student1's saved scholarship
      assert.equal(
        (
          await request(`/api/saved-scholarships/${targetScholarshipId}`, {
            method: 'DELETE',
            token: student2Token,
          })
        ).status,
        404
      );

      // Student1 removes saved scholarship
      const delRes = await request(`/api/saved-scholarships/${targetScholarshipId}`, {
        method: 'DELETE',
        token: student1Token,
      });
      assert.equal(delRes.status, 200);

      // Re-save and verify FK CASCADE when admin deletes scholarship
      assert.equal(
        (
          await request('/api/saved-scholarships', {
            method: 'POST',
            token: student1Token,
            body: { scholarship_id: targetScholarshipId },
          })
        ).status,
        201
      );
      assert.equal(
        (
          await request(`/api/scholarships/${targetScholarshipId}`, {
            method: 'DELETE',
            token: adminToken,
          })
        ).status,
        200
      );
      const listAfterCascade = await request('/api/saved-scholarships', { token: student1Token });
      assert.equal(listAfterCascade.status, 200);
      assert.equal(listAfterCascade.data.data.length, 0);
    });
  });

  // =========================================================================
  // 5. SWAGGER DOCUMENTATION COVERAGE
  // =========================================================================
  describe('Swagger Documentation', () => {
    test('registers all new API endpoints in OpenAPI spec and serves Swagger UI', async () => {
      const paths = swaggerSpec.paths || {};
      assert.ok(paths['/api/scholarships']?.get);
      assert.ok(paths['/api/scholarships']?.post);
      assert.ok(paths['/api/scholarships/{id}']?.get);
      assert.ok(paths['/api/scholarships/{id}']?.put);
      assert.ok(paths['/api/scholarships/{id}']?.delete);

      assert.ok(paths['/api/events']?.get);
      assert.ok(paths['/api/events']?.post);
      assert.ok(paths['/api/events/{id}']?.get);
      assert.ok(paths['/api/events/{id}']?.put);
      assert.ok(paths['/api/events/{id}']?.delete);

      assert.ok(paths['/api/saved-universities']?.get);
      assert.ok(paths['/api/saved-universities']?.post);
      assert.ok(paths['/api/saved-universities/{universityId}']?.get);
      assert.ok(paths['/api/saved-universities/{universityId}']?.delete);

      assert.ok(paths['/api/saved-scholarships']?.get);
      assert.ok(paths['/api/saved-scholarships']?.post);
      assert.ok(paths['/api/saved-scholarships/{scholarshipId}']?.get);
      assert.ok(paths['/api/saved-scholarships/{scholarshipId}']?.delete);

      const docsRes = await fetch(`${baseUrl}/api-docs/`);
      assert.equal(docsRes.status, 200);
      assert.match(await docsRes.text(), /Swagger UI/);
    });
  });
});
