const request = require('supertest');
const app = require('../../app');
const db = require('../helpers/db');
const { STRONG } = require('../helpers/sample');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const reg = (over = {}) =>
  request(app).post('/api/auth/register').send({ name: 'Dhivya', email: 'd@test.com', password: STRONG, ...over });

describe('Auth API (integration)', () => {
  test('health check responds', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('register with a strong password returns token', async () => {
    const res = await reg();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('d@test.com');
  });

  test('rejects invalid email', async () => {
    expect((await reg({ email: 'not-an-email' })).status).toBe(400);
  });
});
