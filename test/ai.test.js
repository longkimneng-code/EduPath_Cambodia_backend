import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp as createBackendApp } from '../src/app.js';
import { createApp as createAiServiceApp } from '../Ai_Service/src/app.js';

let backendServer;
let aiServer;
let base;
let authenticatedJson;

before(async () => {
  const fixtureKey = 'isolated-ai-route-test-fixture';
  process.env.ACCESS_TOKEN_SECRET = fixtureKey;
  authenticatedJson = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${jwt.sign({ id: 1, role: 'student' }, fixtureKey)}`,
  };
  // Start the Ai_Service microservice on an ephemeral port
  const aiApp = createAiServiceApp();
  aiServer = aiApp.listen(0, '127.0.0.1');
  await new Promise((resolve) => aiServer.once('listening', resolve));
  const aiPort = aiServer.address().port;
  process.env.AI_SERVICE_URL = `http://127.0.0.1:${aiPort}`;

  // Start the main Edu_backend server
  backendServer = createBackendApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => backendServer.once('listening', resolve));
  base = `http://127.0.0.1:${backendServer.address().port}/api/ai`;
});

after(async () => {
  if (backendServer) {
    await new Promise((resolve) => backendServer.close(resolve));
  }
  if (aiServer) {
    await new Promise((resolve) => aiServer.close(resolve));
  }
});

test('GET /api/ai/health returns microservice online status and model', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.equal(data.status, 'ok');
  assert.equal(typeof data.data.chatModel, 'string');
});

test('POST /api/ai/chat rejects empty or invalid message with 400', async () => {
  const resEmpty = await fetch(`${base}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(resEmpty.status, 400);

  const resBlank = await fetch(`${base}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: '   ' }),
  });
  assert.equal(resBlank.status, 400);
});

test('POST /api/ai/recommend-major rejects empty body with 400', async () => {
  const res = await fetch(`${base}/recommend-major`, {
    method: 'POST',
    headers: authenticatedJson,
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test('POST /api/ai/generate rejects missing prompt with 400', async () => {
  const res = await fetch(`${base}/generate`, {
    method: 'POST',
    headers: authenticatedJson,
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});

test('POST /api/ai/chat generates educational guidance response via Ai_Service', async (t) => {
  if (!process.env.GEMINI_API_KEY) {
    t.skip('Skipping live Gemini test because GEMINI_API_KEY is not set');
    return;
  }

  const res = await fetch(`${base}/chat`, {
    method: 'POST',
    headers: authenticatedJson,
    body: JSON.stringify({
      message: 'Briefly tell me what RUPP and CADT specialize in in 2 sentences.',
      history: [],
      studentProfile: {
        province: 'Phnom Penh',
        interests: 'Technology and Science',
      },
    }),
  });

  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.ok(json.data.reply && json.data.reply.length > 10);
  assert.equal(json.data.language, 'en');
});

test('POST /api/ai/chat responds in Khmer when question is in Khmer', async (t) => {
  if (!process.env.GEMINI_API_KEY) {
    t.skip('Skipping live Gemini test because GEMINI_API_KEY is not set');
    return;
  }

  const res = await fetch(`${base}/chat`, {
    method: 'POST',
    headers: authenticatedJson,
    body: JSON.stringify({
      message: 'តើខ្ញុំគួររៀបចំខ្លួនយ៉ាងណាដើម្បីប្រឡងបាក់ឌុប?',
    }),
  });

  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.equal(json.data.language, 'km');
  assert.ok(json.data.reply && json.data.reply.length > 10);
});

test('POST /api/ai/recommend-major returns structured major recommendations', async (t) => {
  if (!process.env.GEMINI_API_KEY) {
    t.skip('Skipping live Gemini test because GEMINI_API_KEY is not set');
    return;
  }

  const res = await fetch(`${base}/recommend-major`, {
    method: 'POST',
    headers: authenticatedJson,
    body: JSON.stringify({
      interests: 'Programming, artificial intelligence, robotics',
      strengths: 'Mathematics, logical thinking',
      favoriteSubjects: 'Math and Physics',
      careerGoals: 'Software Engineer in Phnom Penh',
    }),
  });

  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.ok(json.data.recommendedMajors || json.data.summary);
});

test('GET /api/ai/major-assessment/questions returns questionnaire bank via Edu_backend gateway', async () => {
  const res = await fetch(`${base}/major-assessment/questions`);
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.equal(json.data.totalSections, 3);
  assert.equal(json.data.totalQuestions, 9);
  assert.equal(json.data.sections.length, 3);
  assert.equal(json.data.sections[0].questions[0].allowCustom, true);
});

test('POST /api/ai/major-assessment/analyze rejects empty answers with 400', async () => {
  const res = await fetch(`${base}/major-assessment/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers: [] }),
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.equal(json.success, false);
});

test('POST /api/ai/major-assessment/analyze produces diagnostic major recommendation', async (t) => {
  if (!process.env.GEMINI_API_KEY) {
    t.skip('Skipping live Gemini test because GEMINI_API_KEY is not set');
    return;
  }

  const res = await fetch(`${base}/major-assessment/analyze`, {
    method: 'POST',
    headers: authenticatedJson,
    body: JSON.stringify({
      answers: [
        {
          questionId: 'q1_free_time',
          selectedOptionId: 'opt1',
          customText: 'Love building web apps and Python scripts',
        },
        {
          questionId: 'q4_highschool_track',
          selectedOptionId: 'opt1',
        },
        {
          questionId: 'q5_strongest_subjects',
          selectedOptionId: 'opt1',
        },
        {
          questionId: 'q7_future_career',
          selectedOptionId: 'opt1',
        },
      ],
      language: 'en',
    }),
  });

  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.ok(json.data);
  assert.ok(Array.isArray(json.data.topRecommendedMajors));
  assert.ok(json.data.topRecommendedMajors.length > 0);
  assert.ok(json.data.studentSummary);
});
