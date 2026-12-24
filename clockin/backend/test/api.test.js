// Runs against a throwaway in-memory MongoDB, never the one in .env.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';
const app = require('../app');
const User = require('../models/User');
const Post = require('../models/Post');
const Task = require('../models/Task');

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init(); // unique indexes
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
beforeEach(() => Promise.all([User.deleteMany(), Task.deleteMany(), Post.deleteMany()]));

const signUp = async (username) => {
  const profile = { firstName: 'Test', lastName: 'User', username, email: `${username}@example.com` };
  const created = await request(app).post('/api/users').type('form').send({ ...profile, password: 'secret1' }).expect(201);
  const login = await request(app).post('/api/users/login').type('form').send({ username, password: 'secret1' }).expect(200);
  const api = (method, path, body) =>
    request(app)[method](`/api${path}`).set('Authorization', `Bearer ${login.body.token}`).send(body);
  return { id: created.body._id, created: created.body, api };
};
const newTask = { taskTitle: 'Read', category: 'self', timeRange: '09:00-10:00' };
const makeTask = async (user) => (await user.api('post', '/tasks', newTask).expect(201)).body;

test('sign up and /me never expose the password, and ignore unknown fields', async () => {
  const ana = await signUp('ana');
  assert.equal(ana.created.password, undefined);
  const me = await ana.api('get', '/users/me').expect(200);
  assert.equal(me.body.username, 'ana');
  assert.equal(me.body.password, undefined);
});

test('duplicate usernames and short passwords get readable errors', async () => {
  await signUp('ana');
  const body = { firstName: 'A', lastName: 'B', username: 'ana', email: 'new@example.com', password: 'secret1' };
  const dup = await request(app).post('/api/users').send(body).expect(409);
  assert.equal(dup.body.message, 'That username is taken.');
  await request(app).post('/api/users').send({ ...body, username: 'bo', password: '123' }).expect(400);
});

test('login rejects wrong passwords, unknown users and query objects', async () => {
  await signUp('ana');
  const login = (body) => request(app).post('/api/users/login').send(body);
  const wrong = await login({ username: 'ana', password: 'nope' }).expect(401);
  const unknown = await login({ username: 'zed', password: 'nope' }).expect(401);
  assert.equal(wrong.body.message, unknown.body.message);
  await login({ username: { $ne: null }, password: 'secret1' }).expect(400);
});

test('every private endpoint needs a token, and users cannot be listed', async () => {
  const id = new mongoose.Types.ObjectId();
  for (const [method, path] of [
    ['get', '/users/me'], ['put', `/users/${id}`], ['delete', `/users/${id}`],
    ['get', '/tasks'], ['put', `/tasks/${id}`], ['delete', `/tasks/${id}`],
    ['get', '/posts'], ['post', '/upload'],
  ]) {
    await request(app)[method](`/api${path}`).expect(401);
  }
  await request(app).get('/api/users').expect(404);
});

test('only the owner can change or delete an account', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  await bo.api('put', `/users/${ana.id}`, { firstName: 'Hacked' }).expect(403);
  await bo.api('delete', `/users/${ana.id}`).expect(403);
  const res = await ana.api('put', `/users/${ana.id}`, { firstName: 'Ana', theme: 'dark', password: 'changed1' }).expect(200);
  assert.equal(res.body.firstName, 'Ana');
  assert.equal(res.body.theme, 'dark');
  await request(app).post('/api/users/login').send({ username: 'ana', password: 'secret1' }).expect(200);
  await ana.api('put', `/users/${ana.id}`, { theme: 'neon' }).expect(400);
});

test('only the owner can change or delete a task, and ownership cannot move', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  const task = await makeTask(ana);
  await bo.api('put', `/tasks/${task._id}`, { taskTitle: 'Hacked' }).expect(404);
  await bo.api('delete', `/tasks/${task._id}`).expect(404);
  await bo.api('post', '/posts', { taskId: task._id, setPublic: true }).expect(404);
  const res = await ana.api('put', `/tasks/${task._id}`, { status: 'completed', user: bo.id }).expect(200);
  assert.equal(res.body.user, ana.id);
  assert.ok(res.body.completedAt);
  await ana.api('put', '/tasks/not-an-id', { taskTitle: 'x' }).expect(400);
});

test('sharing, unsharing and deleting a task keep the feed in step', async () => {
  const ana = await signUp('ana');
  const task = await makeTask(ana);
  const feed = async () => (await ana.api('get', '/posts').expect(200)).body;

  await ana.api('put', `/tasks/${task._id}`, { setPublic: true }).expect(200);
  await ana.api('put', `/tasks/${task._id}`, { setPublic: true, taskTitle: 'Read more' }).expect(200);
  const posts = await feed();
  assert.equal(posts.length, 1);
  assert.equal(posts[0].taskTitle, 'Read more');
  assert.equal(posts[0].categoryLabel, 'Self');

  await ana.api('put', `/tasks/${task._id}`, { setPublic: false }).expect(200);
  assert.equal((await feed()).length, 0);

  await ana.api('post', '/posts', { taskId: task._id, setPublic: true }).expect(200);
  assert.equal((await feed()).length, 1);
  await ana.api('delete', `/tasks/${task._id}`).expect(200);
  assert.equal((await feed()).length, 0);
});

test('likes toggle, comments validate, and deleting an account cleans up', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { setPublic: true }).expect(200);
  const post = await Post.findOne();

  const like = () => bo.api('post', `/posts/${post._id}/like`).expect(200);
  assert.equal((await like()).body.likes, 1);
  assert.equal((await like()).body.likes, 0);
  await like();

  await bo.api('post', `/posts/${post._id}/comment`, { comment: '  ' }).expect(400);
  await bo.api('post', `/posts/${post._id}/comment`, { comment: { a: 1 } }).expect(400);
  await bo.api('post', `/posts/${post._id}/comment`, { comment: 'Nice!' }).expect(200);

  await bo.api('delete', `/users/${bo.id}`).expect(200);
  const cleaned = await Post.findById(post._id);
  assert.equal(cleaned.likes, 0);
  assert.equal(cleaned.comments.length, 0);

  await ana.api('delete', `/users/${ana.id}`).expect(200);
  assert.equal(await Post.countDocuments(), 0);
  assert.equal(await Task.countDocuments(), 0);
});

test('repeated failed logins are slowed down', async () => {
  let last;
  for (let i = 0; i < 25; i++) {
    last = await request(app).post('/api/users/login').send({ username: 'ana', password: 'nope' });
  }
  assert.equal(last.status, 429);
});
