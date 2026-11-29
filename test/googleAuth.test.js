import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { Op } from 'sequelize';
import { createApp } from '../src/app.js';
import sequelize from '../src/config/database.js';
import swaggerSpec from '../src/config/swagger.js';
import { RefreshToken, StudentProfile, User } from '../src/model/index.js';

let server;
let baseUrl;

const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
const createdUserIds = [];

async function apiRequest(path, { method = 'POST', body, headers = {}, cookie } = {}) {
  const reqHeaders = { ...headers };
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';
  if (cookie) reqHeaders.Cookie = cookie;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return {
    status: response.status,
    data,
    setCookie: response.headers.get('set-cookie'),
  };
}

function withMockedGoogleVerify(mockFn, fn) {
  const original = OAuth2Client.prototype.verifyIdToken;
  OAuth2Client.prototype.verifyIdToken = mockFn;
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      OAuth2Client.prototype.verifyIdToken = original;
    });
}

describe('Google OAuth Authentication (/api/auth/google)', () => {
  before(async () => {
    if (!process.env.GOOGLE_CLIENT_ID) {
      process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
    }
    await sequelize.authenticate();
    const app = createApp();
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    try {
      if (createdUserIds.length > 0) {
        await RefreshToken.destroy({ where: { userId: { [Op.in]: createdUserIds } } });
        await StudentProfile.destroy({ where: { user_id: { [Op.in]: createdUserIds } } });
        await User.destroy({ where: { id: { [Op.in]: createdUserIds } } });
      }
    } finally {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      await sequelize.close();
    }
  });

  test('rejects missing, blank, and non-string credential with 400', async () => {
    for (const body of [{}, { credential: '' }, { credential: '   ' }, { credential: 12345 }]) {
      const res = await apiRequest('/api/auth/google', { body });
      assert.equal(res.status, 400);
      assert.match(res.data.message, /required/i);
    }
  });

  test('rejects malformed and invalid Google ID tokens with 401', async () => {
    // Non-JWT credential
    const malformed = await apiRequest('/api/auth/google', {
      body: { credential: 'not-a-valid-jwt' },
    });
    assert.equal(malformed.status, 401);
    assert.match(malformed.data.message, /invalid/i);

    // Three-segment token rejected by OAuth2Client.verifyIdToken
    await withMockedGoogleVerify(
      async () => {
        throw new Error('Wrong recipient or invalid token signature');
      },
      async () => {
        const res = await apiRequest('/api/auth/google', {
          body: { credential: 'aaa.bbb.ccc' },
        });
        assert.equal(res.status, 401);
        assert.match(res.data.message, /invalid/i);
      }
    );
  });

  test('rejects Google accounts whose email is not verified with 403 and creates no user', async () => {
    const unverifiedEmail = `unverified_google_${suffix}@gmail.com`;

    await withMockedGoogleVerify(
      async () => ({
        getPayload: () => ({
          sub: `sub_unverified_${suffix}`,
          email: unverifiedEmail,
          email_verified: false,
          name: 'Unverified User',
        }),
      }),
      async () => {
        const res = await apiRequest('/api/auth/google', {
          body: { credential: 'header.payload.signature' },
        });
        assert.equal(res.status, 403);
        assert.match(res.data.message, /not verified/i);

        const created = await User.findOne({ where: { email: unverifiedEmail } });
        assert.equal(created, null);
      }
    );
  });

  test('creates a new student user, student profile, JWT accessToken, and refresh cookie', async () => {
    const googleEmail = `new_google_${suffix}@gmail.com`;
    const googleSub = `sub_new_${suffix}`;
    let issuedAccessToken;
    let issuedCookie;

    await withMockedGoogleVerify(
      async ({ idToken, audience }) => {
        assert.equal(idToken, 'valid.google.idtoken');
        assert.equal(audience, process.env.GOOGLE_CLIENT_ID);
        return {
          getPayload: () => ({
            sub: googleSub,
            email: googleEmail,
            email_verified: true,
            name: 'Google New Student',
            picture: 'https://lh3.googleusercontent.com/test-avatar',
          }),
        };
      },
      async () => {
        const res = await apiRequest('/api/auth/google', {
          body: {
            credential: 'valid.google.idtoken',
            // Attempt spoofing — backend must ignore these
            email: `spoofed_${suffix}@evil.com`,
            role: 'admin',
            name: 'Spoofed Name',
          },
        });

        assert.equal(res.status, 200);
        assert.equal(res.data.message, 'Login successful');
        assert.ok(res.data.accessToken);
        assert.ok(res.setCookie);
        assert.match(res.setCookie, /refreshToken=/);
        assert.match(res.setCookie, /HttpOnly/i);

        assert.equal(res.data.user.email, googleEmail);
        assert.equal(res.data.user.name, 'Google New Student');
        assert.equal(res.data.user.role, 'student');
        assert.equal(res.data.user.password_hash, undefined);

        issuedAccessToken = res.data.accessToken;
        issuedCookie = res.setCookie.split(';')[0];
        createdUserIds.push(res.data.user.id);

        const dbUser = await User.findByPk(res.data.user.id);
        assert.equal(dbUser.google_id, googleSub);
        assert.equal(dbUser.password_hash, null);
        assert.equal(dbUser.isEmailVerified, true);
        assert.equal(dbUser.role, 'student');

        const dbProfile = await StudentProfile.findOne({ where: { user_id: dbUser.id } });
        assert.ok(dbProfile, 'StudentProfile should be created for Google student');

        const refreshCount = await RefreshToken.count({ where: { userId: dbUser.id } });
        assert.equal(refreshCount, 1);
      }
    );

    // Verify accessToken works on protected student endpoints
    const profileRes = await apiRequest('/api/students/profile', {
      method: 'GET',
      headers: { Authorization: `Bearer ${issuedAccessToken}` },
    });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.data.profile.user.email, googleEmail);

    // Verify password login safely returns 401 (no bcrypt null crash)
    const passwordLoginRes = await apiRequest('/api/auth/login', {
      body: { email: googleEmail, password: 'AnyPassword123!' },
    });
    assert.equal(passwordLoginRes.status, 401);

    // Verify refresh cookie works with existing /api/auth/refresh and /api/auth/logout
    const refreshRes = await apiRequest('/api/auth/refresh', {
      cookie: issuedCookie,
    });
    assert.equal(refreshRes.status, 200);
    assert.ok(refreshRes.data.accessToken);
    const rotatedCookie = refreshRes.setCookie.split(';')[0];

    const logoutRes = await apiRequest('/api/auth/logout', {
      cookie: rotatedCookie,
    });
    assert.equal(logoutRes.status, 200);

    // Subsequent login with same Google sub reuses existing user (no duplicate)
    await withMockedGoogleVerify(
      async () => ({
        getPayload: () => ({
          sub: googleSub,
          email: googleEmail,
          email_verified: true,
          name: 'Google New Student',
        }),
      }),
      async () => {
        const repeatRes = await apiRequest('/api/auth/google', {
          body: { credential: 'repeat.google.idtoken' },
        });
        assert.equal(repeatRes.status, 200);
        assert.equal(repeatRes.data.user.id, createdUserIds[0]);

        const matchingUsers = await User.count({ where: { email: googleEmail } });
        assert.equal(matchingUsers, 1);
      }
    );
  });

  test('safely links existing verified email/password account without changing role', async () => {
    const existingEmail = `existing_faculty_${suffix}@gmail.com`;
    const passwordHash = await bcrypt.hash('FacultyPass123!', 10);
    const facultyUser = await User.create({
      name: 'Existing Faculty',
      email: existingEmail,
      phone: '012999888',
      password_hash: passwordHash,
      role: 'faculty',
      isEmailVerified: true,
    });
    createdUserIds.push(facultyUser.id);

    const linkedSub = `sub_faculty_${suffix}`;

    await withMockedGoogleVerify(
      async () => ({
        getPayload: () => ({
          sub: linkedSub,
          email: existingEmail,
          email_verified: true,
          name: 'Existing Faculty Google',
          picture: 'https://lh3.googleusercontent.com/faculty',
        }),
      }),
      async () => {
        const res = await apiRequest('/api/auth/google', {
          body: { credential: 'faculty.google.idtoken' },
        });
        assert.equal(res.status, 200);
        assert.equal(res.data.user.id, facultyUser.id);
        assert.equal(res.data.user.role, 'faculty', 'Existing user role must not be changed');

        const updated = await User.findByPk(facultyUser.id);
        assert.equal(updated.google_id, linkedSub);
        assert.equal(updated.role, 'faculty');
      }
    );

    // Normal email/password login still works after linking
    const normalLogin = await apiRequest('/api/auth/login', {
      body: { email: existingEmail, password: 'FacultyPass123!' },
    });
    assert.equal(normalLogin.status, 200);
    assert.equal(normalLogin.data.user.id, facultyUser.id);

    // Different Google sub for already-linked email is rejected with 409
    await withMockedGoogleVerify(
      async () => ({
        getPayload: () => ({
          sub: `different_sub_${suffix}`,
          email: existingEmail,
          email_verified: true,
          name: 'Different Sub',
        }),
      }),
      async () => {
        const conflictRes = await apiRequest('/api/auth/google', {
          body: { credential: 'conflict.google.idtoken' },
        });
        assert.equal(conflictRes.status, 409);
      }
    );
  });

  test('never auto-links an unverified existing local email/password account', async () => {
    const unverifiedLocalEmail = `unverified_local_${suffix}@gmail.com`;
    const passwordHash = await bcrypt.hash('LocalPass123!', 10);
    const localUser = await User.create({
      name: 'Unverified Local',
      email: unverifiedLocalEmail,
      phone: '012777666',
      password_hash: passwordHash,
      role: 'student',
      isEmailVerified: false,
    });
    createdUserIds.push(localUser.id);

    await withMockedGoogleVerify(
      async () => ({
        getPayload: () => ({
          sub: `sub_unverified_local_${suffix}`,
          email: unverifiedLocalEmail,
          email_verified: true,
          name: 'Google Attempt',
        }),
      }),
      async () => {
        const res = await apiRequest('/api/auth/google', {
          body: { credential: 'attempt.google.idtoken' },
        });
        assert.equal(res.status, 403);

        const reloaded = await User.findByPk(localUser.id);
        assert.equal(reloaded.google_id, null);
        assert.equal(reloaded.isEmailVerified, false);
      }
    );
  });

  test('registers POST /api/auth/google in Swagger OpenAPI documentation', () => {
    assert.ok(swaggerSpec.paths?.['/api/auth/google']?.post);
  });
});
