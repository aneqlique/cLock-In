// Runs against a throwaway in-memory MongoDB, never the one in .env.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';
for (const name of ['AUTH_LIMIT', 'SIGNUP_LIMIT', 'RESET_LIMIT', 'REPORT_LIMIT', 'REQUEST_LIMIT']) process.env[name] = '100000';
const app = require('../app');
const User = require('../models/User');
const Post = require('../models/Post');
const Task = require('../models/Task');
const Moment = require('../models/Moment');
const Notification = require('../models/Notification');
const Series = require('../models/Series');
const Follow = require('../models/Follow');
const Block = require('../models/Block');
const Message = require('../models/Message');
const Report = require('../models/Report');
const Feedback = require('../models/Feedback');
const PasswordReset = require('../models/PasswordReset');
const cloudinary = require('../config/cloudinary');
const mail = require('../utils/mail');
const { takeDown } = require('../services/reportService');
const { backup } = require('../scripts/backup');

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Task.init(), Follow.init(), Block.init(), Report.init(), PasswordReset.init()]); // unique indexes
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
beforeEach(() => Promise.all([User.deleteMany(), Task.deleteMany(), Post.deleteMany(), Series.deleteMany(), Follow.deleteMany(), Block.deleteMany(), Moment.deleteMany(), Message.deleteMany(), Notification.deleteMany(), Report.deleteMany(), Feedback.deleteMany(), PasswordReset.deleteMany()]));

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

test('a task can move to another day and leaves its repeat behind', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  await ana.api('post', '/series', { taskTitle: 'Read', category: 'self', timeRange: '09:00-10:00', days: [1, 2, 3, 4, 5], startDate: '2026-01-05', endDate: null }).expect(201);
  const on = async (date) => (await ana.api('get', `/tasks?date=${date}`).expect(200)).body.tasks;
  const [monday] = await on('2026-01-05');
  await on('2026-01-06');

  // Saving with the same day changes nothing about the repeat
  const same = await ana.api('put', `/tasks/${monday._id}`, { date: '2026-01-05' }).expect(200);
  assert.ok(same.body.series);
  const moved = await ana.api('put', `/tasks/${monday._id}`, { date: '2026-01-06', timeRange: '14:00-15:00' }).expect(200);
  assert.equal(moved.body.date, '2026-01-06');
  assert.equal(moved.body.series, undefined);
  assert.equal((await on('2026-01-06')).length, 2); // next to that day's own one

  await ana.api('put', `/tasks/${monday._id}`, { date: 'tomorrow' }).expect(400);
  await bo.api('put', `/tasks/${monday._id}`, { date: '2026-01-07' }).expect(404);
});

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
    ['get', '/series'], ['put', `/series/${id}`], ['get', '/posts'], ['get', '/people?q=ana'], ['get', `/people/${id}`], ['post', `/people/${id}/follow`], ['post', '/upload'], ['get', '/notifications'], ['post', '/notifications/read'], ['get', '/messages'], ['post', `/messages/${id}`],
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

  await bo.api('delete', `/users/${bo.id}`, { password: 'secret1' }).expect(200);
  const cleaned = await Post.findById(post._id);
  assert.equal(cleaned.likes, 0);
  assert.equal(cleaned.comments.length, 0);

  await ana.api('delete', `/users/${ana.id}`, { password: 'secret1' }).expect(200);
  assert.equal(await Post.countDocuments(), 0);
  assert.equal(await Task.countDocuments(), 0);
});

test('private accounts hide their posts from everyone else', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { setPublic: true }).expect(200);
  const postId = (await bo.api('get', '/posts').expect(200)).body[0]._id;
  const count = async (user, query = '') => (await user.api('get', `/posts${query}`).expect(200)).body.length;
  assert.equal(await count(bo, `?userId=${ana.id}`), 1);

  await ana.api('put', `/users/${ana.id}`, { isPrivate: true }).expect(200);
  assert.equal(await count(bo), 0);
  assert.equal(await count(bo, `?userId=${ana.id}`), 0);
  await bo.api('post', `/posts/${postId}/like`).expect(404);
  await bo.api('post', `/posts/${postId}/comment`, { comment: 'hi' }).expect(404);
  await bo.api('get', `/posts/${postId}/comments`).expect(404);
  assert.equal(await count(ana), 1);
  assert.equal(await count(ana, `?userId=${ana.id}`), 1);

  await ana.api('put', `/users/${ana.id}`, { isPrivate: false }).expect(200);
  assert.equal(await count(bo), 1);
});

const share = async (user) => {
  const task = await makeTask(user);
  await user.api('put', `/tasks/${task._id}`, { status: 'completed', setPublic: true }).expect(200);
  return (await user.api('get', `/posts?userId=${user.id}`).expect(200)).body[0];
};
const feed = async (user, scope) =>
  (await user.api('get', `/posts${scope ? `?scope=${scope}` : ''}`).expect(200)).body.map((p) => p.username).sort();

test('public accounts can be followed freely, and following back makes friends', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  for (const user of [ana, bo, cy]) await share(user);

  const { body } = await ana.api('post', `/people/${bo.id}/follow`).expect(200);
  assert.deepEqual(body.relation, { following: 'accepted', followsYou: 'none', friends: false, blocked: false });
  await ana.api('post', `/people/${bo.id}/follow`).expect(200); // twice is fine
  assert.equal(await Follow.countDocuments(), 1);
  assert.deepEqual(await feed(ana), ['ana', 'bo', 'cy']);
  assert.deepEqual(await feed(ana, 'following'), ['bo']);
  assert.deepEqual(await feed(ana, 'friends'), []);

  await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  assert.deepEqual(await feed(ana, 'friends'), ['bo']);
  const seen = (await cy.api('get', `/people/${ana.id}`).expect(200)).body;
  assert.deepEqual(seen.counts, { followers: 1, following: 1, friends: 1, posts: 1 });
  assert.equal(seen.email, undefined);
  const friends = (await cy.api('get', `/people/${ana.id}/friends`).expect(200)).body;
  assert.deepEqual(friends.map((f) => f.username), ['bo']);

  await ana.api('delete', `/people/${bo.id}/follow`).expect(200);
  assert.deepEqual(await feed(bo, 'friends'), []);
  await ana.api('post', `/people/${ana.id}/follow`).expect(400);
});

test('private accounts approve followers, and going public lets waiting requests in', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  const post = await share(ana);
  await ana.api('put', `/users/${ana.id}`, { isPrivate: true }).expect(200);

  const asked = await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  assert.equal(asked.body.relation.following, 'pending');
  assert.deepEqual(await feed(bo), []);
  assert.deepEqual(await feed(bo, 'following'), []);
  await bo.api('get', `/people/${ana.id}/followers`).expect(403);
  assert.equal((await bo.api('get', `/people/${ana.id}`).expect(200)).body.canSeePosts, false);
  await bo.api('post', `/people/${bo.id}/accept`).expect(404); // can't approve yourself
  await bo.api('post', `/people/${ana.id}/accept`).expect(404);

  const requests = (await ana.api('get', '/people/requests').expect(200)).body;
  assert.deepEqual(requests.map((r) => r.username), ['bo']);
  await ana.api('post', `/people/${bo.id}/accept`).expect(200);
  assert.deepEqual(await feed(bo), ['ana']);
  await bo.api('post', `/posts/${post._id}/like`).expect(200);

  await ana.api('delete', `/people/${bo.id}/follower`).expect(200);
  assert.deepEqual(await feed(bo), []);

  await cy.api('post', `/people/${ana.id}/follow`).expect(200);
  await ana.api('put', `/users/${ana.id}`, { isPrivate: false }).expect(200);
  assert.deepEqual(await feed(cy, 'following'), ['ana']);
});

test('blocking hides both people from each other and ends the follows', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  for (const user of [ana, bo]) await share(user);
  const post = await share(cy);
  await bo.api('post', `/posts/${post._id}/comment`, { comment: 'hi' }).expect(200);
  await ana.api('post', `/people/${bo.id}/follow`).expect(200);
  await bo.api('post', `/people/${ana.id}/follow`).expect(200);

  await ana.api('post', `/people/${bo.id}/block`).expect(200);
  assert.equal(await Follow.countDocuments(), 0);
  assert.deepEqual(await feed(ana), ['ana', 'cy']);
  assert.deepEqual(await feed(bo), ['bo', 'cy']);
  assert.deepEqual((await ana.api('get', `/posts/${post._id}/comments`).expect(200)).body, []);
  assert.deepEqual((await ana.api('get', `/posts?userId=${cy.id}`).expect(200)).body[0].comments, []);
  await bo.api('get', `/people/${ana.id}`).expect(404);
  await bo.api('post', `/people/${ana.id}/follow`).expect(404);
  assert.deepEqual((await bo.api('get', '/people?q=ana').expect(200)).body, []);
  await ana.api('post', `/people/${bo.id}/follow`).expect(400);

  assert.deepEqual((await ana.api('get', '/people/blocked').expect(200)).body.map((p) => p.username), ['bo']);
  await ana.api('delete', `/people/${bo.id}/block`).expect(200);
  assert.deepEqual(await feed(bo), ['ana', 'bo', 'cy']);
});

test('people search matches names and usernames, safely', async () => {
  const [ana, bo] = [await signUp('ana'), await signUp('bo.b')];
  await bo.api('put', `/users/${bo.id}`, { firstName: 'Mika', lastName: 'Sample' }).expect(200);
  const find = async (q) => (await ana.api('get', `/people?q=${encodeURIComponent(q)}`).expect(200)).body.map((p) => p.username);
  for (const q of ['BO', '@bo.', 'mik', 'mika sam']) assert.deepEqual(await find(q), ['bo.b'], q);
  for (const q of ['', 'b', '.*', 'bo-b', 'ana', 'example.com']) assert.deepEqual(await find(q), [], q);

  await ana.api('post', `/people/${bo.id}/follow`).expect(200);
  await bo.api('delete', `/users/${bo.id}`, { password: 'secret1' }).expect(200);
  assert.equal(await Follow.countDocuments(), 0);
});

test('friends-only posts reach friends and nobody else', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { status: 'completed', setPublic: true, audience: 'friends' }).expect(200);
  await cy.api('post', `/people/${ana.id}/follow`).expect(200);
  await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  await ana.api('post', `/people/${bo.id}/follow`).expect(200);

  const post = (await ana.api('get', `/posts?userId=${ana.id}`).expect(200)).body[0];
  assert.deepEqual(await feed(ana), ['ana']);
  assert.deepEqual(await feed(bo), ['ana']);
  assert.deepEqual(await feed(bo, 'friends'), ['ana']);
  // cy follows ana, but ana doesn't follow back
  assert.deepEqual(await feed(cy), []);
  assert.deepEqual(await feed(cy, 'following'), []);
  assert.deepEqual((await cy.api('get', `/posts?userId=${ana.id}`).expect(200)).body, []);
  assert.equal((await cy.api('get', `/people/${ana.id}`).expect(200)).body.counts.posts, 0);
  assert.equal((await bo.api('get', `/people/${ana.id}`).expect(200)).body.counts.posts, 1);
  await cy.api('get', `/posts/${post._id}/comments`).expect(404);
  await cy.api('post', `/posts/${post._id}/like`).expect(404);
  await bo.api('post', `/posts/${post._id}/like`).expect(200);

  await cy.api('put', `/posts/${post._id}`, { audience: 'everyone' }).expect(404);
  await ana.api('put', `/posts/${post._id}`, { audience: 'nobody' }).expect(400);
  await ana.api('put', `/posts/${post._id}`, { audience: 'everyone' }).expect(200);
  assert.deepEqual(await feed(cy), ['ana']);
  // The entry remembers it, so later edits keep it
  await ana.api('put', `/tasks/${task._id}`, { taskTitle: 'New' }).expect(200);
  assert.equal((await Post.findOne()).audience, 'everyone');

  // Posts from before audiences existed are for everyone
  await Post.updateMany({}, { $unset: { audience: 1 } });
  assert.deepEqual(await feed(cy), ['ana']);

  await cy.api('delete', `/posts/${post._id}`).expect(404);
  await ana.api('delete', `/posts/${post._id}`).expect(200);
  assert.equal((await Task.findById(task._id)).setPublic, false);
});

test('one post can hold several finished tasks and follows their changes', async () => {
  const [ana, bo] = [await signUp('ana'), await signUp('bo')];
  const done = async (user, fields) => {
    const task = await makeTask(user);
    return (await user.api('put', `/tasks/${task._id}`, { status: 'completed', ...fields }).expect(200)).body;
  };
  const run = await done(ana, { taskTitle: 'Run', images: ['a.jpg'] });
  const cook = await done(ana, { taskTitle: 'Cook', category: 'house', images: ['b.jpg', 'c.jpg'] });
  const pending = await makeTask(ana);
  const theirs = await done(bo, {});

  const create = (taskIds, more) => ana.api('post', '/posts/group', { taskIds, timeZone: 'Asia/Manila', ...more });
  for (const ids of [[], 'x', [{ $ne: 1 }], [pending._id], [theirs._id], [run._id, theirs._id]]) await create(ids).expect(400);
  await create([run._id], { caption: 'x'.repeat(1001) }).expect(400);
  await create([run._id], { audience: 'nobody' }).expect(400);

  const { body: post } = await create([cook._id, run._id], { caption: ' Good day ' }).expect(201);
  const seen = async () => (await bo.api('get', '/posts').expect(200)).body[0];
  let shown = await seen();
  assert.equal(shown.description, 'Good day');
  assert.deepEqual(shown.tasks.map((t) => [t.taskTitle, t.categoryLabel]), [['Cook', 'House'], ['Run', 'Self']]);
  assert.deepEqual(shown.images, ['b.jpg', 'c.jpg', 'a.jpg']);

  // Photos can change places across tasks, and keep them when a task is edited
  for (const photoOrder of ['a.jpg', [1], Array(101).fill('a.jpg')]) await ana.api('put', `/posts/${post._id}`, { photoOrder }).expect(400);
  await ana.api('put', `/posts/${post._id}`, { photoOrder: ['c.jpg', 'a.jpg', 'gone.jpg'] }).expect(200);
  assert.deepEqual((await seen()).images, ['c.jpg', 'a.jpg', 'b.jpg']);
  await ana.api('put', `/tasks/${cook._id}`, { images: ['b.jpg', 'c.jpg', 'd.jpg'] }).expect(200);
  assert.deepEqual((await seen()).images, ['c.jpg', 'a.jpg', 'b.jpg', 'd.jpg']);
  await ana.api('put', `/posts/${post._id}`, { photoOrder: [] }).expect(200);

  // Editing or unsharing a task leaves the post up; a removed photo leaves it too
  await ana.api('put', `/tasks/${cook._id}`, { taskTitle: 'Baked', images: ['c.jpg'], setPublic: false }).expect(200);
  shown = await seen();
  assert.equal(shown.tasks[0].taskTitle, 'Baked');
  assert.equal(shown.taskTitle, 'Baked');
  assert.deepEqual(shown.images, ['c.jpg', 'a.jpg']);

  await bo.api('put', `/posts/${post._id}`, { caption: 'hacked' }).expect(404);
  await ana.api('put', `/posts/${post._id}`, { taskIds: [run._id, cook._id], timeZone: 'Asia/Manila', caption: 'Hi', audience: 'friends' }).expect(200);
  assert.equal(await seen(), undefined);
  await ana.api('put', `/posts/${post._id}`, { audience: 'everyone' }).expect(200);
  shown = await seen();
  assert.deepEqual([shown.description, shown.taskTitle, shown.tasks.length], ['Hi', 'Run', 2]);

  await ana.api('delete', `/tasks/${run._id}`).expect(200);
  assert.deepEqual((await seen()).tasks.map((t) => t.taskTitle), ['Baked']);
  await ana.api('delete', `/tasks/${cook._id}`).expect(200);
  assert.equal(await Post.countDocuments(), 0);
});

test('bio has a limit, and renaming updates old posts and comments', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  const bio = await ana.api('put', `/users/${ana.id}`, { bio: '  hello  ' }).expect(200);
  assert.equal(bio.body.bio, 'hello');
  await ana.api('put', `/users/${ana.id}`, { bio: 'x'.repeat(161) }).expect(400);

  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { setPublic: true }).expect(200);
  const { _id } = await Post.findOne();
  await ana.api('post', `/posts/${_id}/comment`, { comment: 'mine' }).expect(200);
  await bo.api('post', `/posts/${_id}/comment`, { comment: 'theirs' }).expect(200);
  await ana.api('put', `/users/${ana.id}`, { username: 'anna' }).expect(200);
  const post = await Post.findById(_id);
  assert.equal(post.username, 'anna');
  assert.deepEqual(post.comments.map((c) => c.username), ['anna', 'bo']);
});

// 2026-01-05 is a Monday
const weekdays = { ...newTask, days: [1, 2, 3, 4, 5], startDate: '2026-01-05' };
const tasksOn = async (user, date) =>
  (await user.api('get', `/tasks?date=${date}`).expect(200)).body.tasks.filter((t) => t.date === date);

test('a repeating task appears once on each chosen day, with its own status', async () => {
  const ana = await signUp('ana');
  const { body } = await ana.api('post', '/series', { ...weekdays, endDate: '2026-01-13' }).expect(201);
  assert.equal(body.task.date, '2026-01-05');
  await ana.api('put', `/tasks/${body.task._id}`, { status: 'completed' }).expect(200);

  await Promise.all([1, 2, 3, 4].map(() => ana.api('get', '/tasks?date=2026-01-06').expect(200)));
  const tuesday = await tasksOn(ana, '2026-01-06');
  assert.equal(tuesday.length, 1);
  assert.equal(tuesday[0].status, 'pending');
  assert.equal(tuesday[0].taskTitle, 'Read');

  assert.equal((await tasksOn(ana, '2026-01-10')).length, 0); // Saturday
  assert.equal((await tasksOn(ana, '2026-01-02')).length, 0); // before it starts
  assert.equal((await tasksOn(ana, '2026-01-13')).length, 1); // last day
  assert.equal((await tasksOn(ana, '2026-01-14')).length, 0); // after it ends
  await ana.api('get', '/tasks?date=2026-02-31').expect(400);
});

test('a rule that skips its first day creates no task yet', async () => {
  const ana = await signUp('ana');
  const { body } = await ana.api('post', '/series', { ...weekdays, days: [3] }).expect(201);
  assert.equal(body.task, null);
  assert.equal((await tasksOn(ana, '2026-01-07')).length, 1);
});

test('deleting one day keeps it deleted; stopping keeps past days', async () => {
  const ana = await signUp('ana');
  const { body } = await ana.api('post', '/series', weekdays).expect(201);
  const [tuesday] = await tasksOn(ana, '2026-01-06');
  await ana.api('delete', `/tasks/${tuesday._id}`).expect(200);
  assert.equal((await tasksOn(ana, '2026-01-06')).length, 0);
  const [wednesday] = await tasksOn(ana, '2026-01-07');
  assert.ok(wednesday);

  await ana.api('delete', `/series/${body.series._id}?taskId=${wednesday._id}`).expect(200);
  assert.equal((await tasksOn(ana, '2026-01-07')).length, 0);
  assert.equal((await tasksOn(ana, '2026-01-08')).length, 0);
  const [monday] = await tasksOn(ana, '2026-01-05');
  assert.equal(monday.series, undefined);
});

test('editing one day or this and future days', async () => {
  const ana = await signUp('ana');
  const { body } = await ana.api('post', '/series', weekdays).expect(201);
  const [tuesday] = await tasksOn(ana, '2026-01-06');
  await ana.api('put', `/tasks/${tuesday._id}`, { taskTitle: 'Only today' }).expect(200);
  const [wednesday] = await tasksOn(ana, '2026-01-07');
  assert.equal(wednesday.taskTitle, 'Read');

  await ana.api('put', `/series/${body.series._id}`, { taskId: wednesday._id, taskTitle: 'New', timeRange: '10:00-11:00' }).expect(200);
  assert.equal((await tasksOn(ana, '2026-01-07'))[0].taskTitle, 'New');
  assert.equal((await tasksOn(ana, '2026-01-08'))[0].timeRange, '10:00-11:00');
  assert.equal((await tasksOn(ana, '2026-01-05'))[0].taskTitle, 'Read');
});

test('an existing task can start repeating, and bad rules are refused', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  const task = await makeTask(ana);
  await bo.api('post', '/series', { ...weekdays, taskId: task._id }).expect(404);
  await ana.api('post', '/series', { ...weekdays, days: [] }).expect(400);
  await ana.api('post', '/series', { ...weekdays, days: [9] }).expect(400);
  await ana.api('post', '/series', { ...weekdays, endDate: '2026-01-01' }).expect(400);
  assert.equal(await Series.countDocuments(), 0);

  const { body } = await ana.api('post', '/series', { ...weekdays, taskId: task._id }).expect(201);
  assert.equal(body.task._id, task._id);
  assert.equal((await tasksOn(ana, '2026-01-05')).length, 1);
  await bo.api('put', `/series/${body.series._id}`, { taskTitle: 'x' }).expect(404);
  await bo.api('delete', `/series/${body.series._id}`).expect(404);
});

test('moments reach friends only, and streaks count days both people shared', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  await ana.api('post', `/people/${bo.id}/follow`).expect(200);
  await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  await cy.api('post', `/people/${ana.id}/follow`).expect(200); // a follower, not a friend
  const day = (ago) => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
  const image = 'https://example.com/a.jpg';
  const task = await makeTask(ana);
  const share = (body) => ana.api('post', '/moments', { taskId: task._id, image, date: day(0), ...body });

  const moment = (await share({ note: ' Page 12 ' }).expect(201)).body;
  assert.equal(moment.taskTitle, 'Read');
  assert.equal(moment.note, 'Page 12');
  await share({ image: undefined }).expect(400);
  await share({ image: 'javascript:alert(1)' }).expect(400);
  await share({ date: day(9) }).expect(400);
  await share({ note: 'x'.repeat(81) }).expect(400);
  await bo.api('post', '/moments', { taskId: task._id, image, date: day(0) }).expect(404);

  const seen = async (user) => (await user.api('get', `/moments?date=${day(0)}`).expect(200)).body;
  const [self, friend] = await seen(bo);
  assert.equal(self.user.username, 'bo');
  assert.equal(friend.moments[0]._id, moment._id);
  assert.equal(friend.user.email, undefined);
  assert.deepEqual((await seen(cy)).map((p) => p.user.username), ['cy']);

  // Yesterday and the day before for both; today only Ana so far, which keeps the streak
  const past = (userId, ago) => ({ userId, taskId: task._id, taskTitle: 'x', category: 'self', image, date: day(ago), createdAt: new Date(Date.now() - ago * 86400000) });
  await Moment.create([1, 2, 4].flatMap((ago) => [past(ana.id, ago), past(bo.id, ago)]));
  assert.equal((await seen(bo))[1].streak, 2);
  await Moment.create(past(bo.id, 0));
  assert.equal((await seen(ana))[1].streak, 3);

  await bo.api('delete', `/moments/${moment._id}`).expect(404);
  await ana.api('delete', `/moments/${moment._id}`).expect(200);
  await ana.api('post', `/people/${bo.id}/block`).expect(200);
  assert.equal((await seen(bo)).length, 1);
});

test('a post only combines tasks finished on the same day', async () => {
  const ana = await signUp('ana');
  const finish = async (completedAt) => {
    const task = await makeTask(ana);
    await ana.api('put', `/tasks/${task._id}`, { status: 'completed', completedAt }).expect(200);
    return task._id;
  };
  // In Manila (UTC+8) the first two are December 22 and the third is December 23
  const early = await finish('2026-12-21T17:00:00Z');
  const late = await finish('2026-12-22T15:00:00Z');
  const next = await finish('2026-12-22T17:00:00Z');
  const create = (taskIds, timeZone = 'Asia/Manila') => ana.api('post', '/posts/group', { taskIds, timeZone });

  const mixed = await create([late, next]).expect(400);
  assert.equal(mixed.body.message, 'A post can only have tasks from one day');
  const post = (await create([early, late]).expect(201)).body; // an earlier day is fine
  await create([late, next], 'UTC').expect(201);
  await create([early, late], 'Nowhere/Land').expect(400);
  await create([early, late], null).expect(400);

  const edit = (body) => ana.api('put', `/posts/${post._id}`, body);
  await edit({ taskIds: [early, late, next], timeZone: 'Asia/Manila' }).expect(400);
  await edit({ caption: 'Tuesday' }).expect(200);
});

test('posts can have a song and a place, and songs only link to Apple', async () => {
  const ana = await signUp('ana');
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { status: 'completed', setPublic: true }).expect(200);
  const single = await Post.findOne();
  const song = {
    title: 'Golden Hour', artist: 'Someone',
    artwork: 'https://is1-ssl.mzstatic.com/a.jpg',
    preview: 'https://audio-ssl.itunes.apple.com/a.m4a',
    link: 'https://music.apple.com/us/album/1',
    start: 12.5, length: 10,
  };
  const edit = (body) => ana.api('put', `/posts/${single._id}`, body);

  const saved = (await edit({ song: { ...song, extra: 'x' }, place: '  Manila  ' }).expect(200)).body;
  assert.deepEqual(saved.song, song);
  assert.equal(saved.place, 'Manila');

  // Editing the task keeps them
  await ana.api('put', `/tasks/${task._id}`, { taskTitle: 'Read more' }).expect(200);
  const [feed] = (await ana.api('get', '/posts').expect(200)).body;
  assert.equal(feed.taskTitle, 'Read more');
  assert.equal(feed.place, 'Manila');
  assert.deepEqual(feed.song, song);

  for (const preview of ['https://evil.example/a.m4a', 'https://itunes.apple.com.evil.example/a', 'http://audio-ssl.itunes.apple.com/a', 'nope', undefined]) {
    await edit({ song: { ...song, preview } }).expect(400);
  }
  for (const part of [{ start: 25 }, { start: -1 }, { length: 7 }, { start: 'x' }]) {
    await edit({ song: { ...song, ...part } }).expect(400);
  }
  const { start, length, ...whole } = song;
  const full = (await edit({ song: whole }).expect(200)).body.song;
  assert.deepEqual([full.start, full.length], [0, 30]);
  await edit({ song: 'golden hour' }).expect(400);
  await edit({ place: { $gt: '' } }).expect(400);
  await edit({ place: 'x'.repeat(81) }).expect(400);

  const cleared = (await edit({ song: null, place: null }).expect(200)).body;
  assert.equal(cleared.song, undefined);
  assert.equal(cleared.place, undefined);

  // A Journal entry keeps its own song, shared or not
  const entry = (body) => ana.api('put', `/tasks/${task._id}`, body);
  await entry({ setPublic: false }).expect(200);
  assert.deepEqual((await entry({ song, place: 'Home' }).expect(200)).body.song, song);
  await entry({ song: { ...song, start: 25 } }).expect(400);
  await entry({ song: { ...song, preview: 'https://evil.example/a' } }).expect(400);
  await entry({ setPublic: true }).expect(200);
  let shared = await Post.findOne({ taskId: task._id }).lean();
  assert.deepEqual(shared.song, song);
  assert.equal(shared.place, 'Home');
  // Changing the post changes the entry, and the other way around
  await ana.api('put', `/posts/${shared._id}`, { place: 'Park' }).expect(200);
  assert.equal((await Task.findById(task._id)).place, 'Park');
  await entry({ song: null }).expect(200);
  shared = await Post.findOne({ taskId: task._id }).lean();
  assert.equal(shared.song, undefined);
  assert.equal(shared.place, 'Park');
  // A song from before entries had them stays through edits
  await Task.collection.updateOne({ taskTitle: 'Read more' }, { $unset: { song: 1 } });
  await Post.updateOne({ _id: shared._id }, { $set: { song } });
  await entry({ description: 'Hi' }).expect(200);
  assert.deepEqual((await Post.findById(shared._id).lean()).song, song);

  const group = (await ana.api('post', '/posts/group', { taskIds: [task._id], timeZone: 'Asia/Manila', song, place: 'Cebu' }).expect(201)).body;
  assert.deepEqual(group.song, song);
  // Each task keeps its own notes, apart from the post's caption
  assert.equal(group.tasks[0].description, 'Hi');
  assert.equal(group.description, '');
  await entry({ description: 'Bye' }).expect(200);
  const after = await Post.findById(group._id).lean();
  assert.equal(after.tasks[0].description, 'Bye');
  // Posts from before notes were kept show them too
  await Post.updateOne({ _id: group._id }, { $unset: { 'tasks.0.description': 1 } });
  const listed = (await ana.api('get', '/posts').expect(200)).body.find((p) => p._id === group._id);
  assert.equal(listed.tasks[0].description, 'Bye');
  assert.equal(after.description, '');
  assert.equal(group.place, 'Cebu');
});

test('notifications cover follows, likes, comments and moments, and drop what was undone', async () => {
  const [ana, bo] = [await signUp('ana'), await signUp('bo')];
  const list = async (user) => (await user.api('get', '/notifications').expect(200)).body;
  const kinds = async (user) => (await list(user)).map((n) => n.kind);

  await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  await bo.api('post', `/people/${ana.id}/follow`).expect(200); // twice changes nothing
  const post = (await share(ana))._id;
  const like = (user) => user.api('post', `/posts/${post}/like`).expect(200);
  await like(bo);
  await like(ana); // your own likes and comments don't count
  await ana.api('post', `/posts/${post}/comment`, { comment: 'Mine' }).expect(200);
  await bo.api('post', `/posts/${post}/comment`, { comment: 'n'.repeat(300) }).expect(200);

  const [comment, liked, followed] = await list(ana);
  assert.deepEqual([comment.kind, liked.kind, followed.kind], ['comment', 'like', 'follow']);
  assert.equal(comment.from.username, 'bo');
  assert.equal(comment.from.email, undefined);
  assert.equal(comment.postId, String(post));
  assert.equal(comment.title, 'Read');
  assert.equal(comment.text.length, 70);
  assert.equal(comment.read, false);
  await bo.api('post', '/notifications/read').expect(200); // only touches Bo's
  assert.equal((await list(ana))[0].read, false);
  await ana.api('post', '/notifications/read').expect(200);
  assert.ok((await list(ana)).every((n) => n.read));

  // Taking a like back and liking again doesn't notify again
  await like(bo);
  assert.deepEqual(await kinds(ana), ['comment', 'follow']);
  await like(bo);
  assert.ok((await list(ana)).every((n) => n.read));

  // Moments reach friends
  await ana.api('post', `/people/${bo.id}/follow`).expect(200);
  const task = await makeTask(ana);
  const body = { taskId: task._id, image: 'https://example.com/a.jpg', date: new Date().toISOString().slice(0, 10) };
  const moment = (await ana.api('post', '/moments', body).expect(201)).body;
  assert.deepEqual(await kinds(bo), ['moment', 'follow']);
  assert.equal((await list(bo))[0].image, body.image);
  await ana.api('delete', `/moments/${moment._id}`).expect(200);
  assert.deepEqual(await kinds(bo), ['follow']);

  // Social interactions off hides likes and comments
  await ana.api('put', `/users/${ana.id}`, { notificationSettings: { enabled: true, taskReminders: true, socialInteractions: false, ringtone: 'default' } }).expect(200);
  assert.deepEqual(await kinds(ana), ['follow']);

  await ana.api('post', `/people/${bo.id}/block`).expect(200);
  assert.deepEqual(await kinds(ana), []);
  await bo.api('delete', `/users/${bo.id}`, { password: 'secret1' }).expect(200);
  assert.equal(await Notification.countDocuments({ $or: [{ from: bo.id }, { to: bo.id }] }), 0);
});

test('accepting a request tells the person who asked', async () => {
  const [ana, bo] = [await signUp('ana'), await signUp('bo')];
  await ana.api('put', `/users/${ana.id}`, { isPrivate: true }).expect(200);
  await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  assert.deepEqual((await ana.api('get', '/notifications').expect(200)).body, []); // it's in their requests
  await ana.api('post', `/people/${bo.id}/accept`).expect(200);
  const [told] = (await bo.api('get', '/notifications').expect(200)).body;
  assert.deepEqual([told.kind, told.from.username], ['accepted', 'ana']);
});

test('only new accounts are asked to set up their profile, once', async () => {
  const ana = await signUp('ana');
  const me = async () => (await ana.api('get', '/users/me').expect(200)).body;
  assert.equal((await me()).onboarded, false);
  await ana.api('put', `/users/${ana.id}`, { onboarded: true }).expect(200);
  assert.equal((await me()).onboarded, true);
  await User.updateOne({ _id: ana.id }, { $unset: { onboarded: 1 } }); // from before setup existed
  assert.equal((await me()).onboarded, undefined);
});

test('friends see what kind of thing you are doing, never the task, and it can be turned off', async () => {
  const ana = await signUp('ana');
  const bo = await signUp('bo');
  const cy = await signUp('cy');
  const statusFor = async (user) => (await user.api('get', `/people/${ana.id}`).expect(200)).body.status;
  await bo.api('post', `/people/${ana.id}/follow`).expect(200);
  await cy.api('post', `/people/${ana.id}/follow`).expect(200);
  await ana.api('post', `/people/${bo.id}/follow`).expect(200);
  assert.equal(await statusFor(bo), null); // no time zone yet
  await ana.api('put', `/users/${ana.id}`, { timeZone: 'Mars/Base' }).expect(400);
  await ana.api('put', `/users/${ana.id}`, { timeZone: 'UTC' }).expect(200);
  assert.equal((await statusFor(bo)).category, null);
  assert.equal((await statusFor(bo)).character, 'boy');
  await ana.api('put', `/users/${ana.id}`, { character: 'cat' }).expect(400);
  assert.equal((await ana.api('put', `/users/${ana.id}`, { character: 'girl' }).expect(200)).body.character, 'girl');
  assert.equal((await statusFor(bo)).character, 'girl');

  const today = new Date().toISOString().slice(0, 10);
  const task = (await ana.api('post', '/tasks', { ...newTask, taskTitle: 'Secret', category: 'work', timeRange: '00:00-00:00', date: today }).expect(201)).body;
  assert.deepEqual((await statusFor(bo)).category, { key: 'work', name: 'Work' });
  assert.equal(await statusFor(cy), null); // follows, but isn't a friend
  const row = (await bo.api('get', `/moments?date=${today}`).expect(200)).body;
  assert.equal(row.find((p) => p.user._id === ana.id).status.category.key, 'work');
  assert.ok(!JSON.stringify(row).includes('Secret') && !JSON.stringify(row).includes('timeZone'));

  await ana.api('put', `/tasks/${task._id}`, { status: 'completed' }).expect(200);
  const done = await statusFor(bo);
  assert.equal(done.category, null);
  assert.equal(done.allDone, true);

  // A repeating task counts before its owner opens the app that day
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  await ana.api('delete', `/tasks/${task._id}`).expect(200);
  await Series.create({ user: ana.id, taskTitle: 'Study', category: 'school', timeRange: '00:00-00:00', days: [1, 2, 3, 4, 5, 6, 7], startDate: yesterday });
  assert.equal((await statusFor(bo)).category.key, 'school');

  await ana.api('put', `/users/${ana.id}`, { shareStatus: false }).expect(200);
  assert.equal(await statusFor(bo), null);
});

const befriend = async (a, b) => {
  await a.api('post', `/people/${b.id}/follow`).expect(200);
  await b.api('post', `/people/${a.id}/follow`).expect(200);
};

test('friends can message each other, and nobody else', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  await befriend(ana, bo);
  await cy.api('post', `/people/${ana.id}/follow`).expect(200);
  await cy.api('post', `/messages/${ana.id}`, { text: 'hi' }).expect(403);
  await ana.api('post', `/messages/${ana.id}`, { text: 'hi' }).expect(400);
  await ana.api('post', `/messages/${bo.id}`, { text: '  ' }).expect(400);
  await ana.api('post', `/messages/${bo.id}`, { text: { $ne: 1 } }).expect(400);
  await ana.api('post', `/messages/${bo.id}`, { text: 'x'.repeat(1001) }).expect(400);

  const sent = (await ana.api('post', `/messages/${bo.id}`, { text: ' Lunch? ' }).expect(201)).body;
  assert.equal(sent.text, 'Lunch?');
  await ana.api('post', `/messages/${bo.id}`, { text: 'At noon' }).expect(201);
  let chats = (await bo.api('get', '/messages').expect(200)).body;
  assert.deepEqual([chats.length, chats[0].person.username, chats[0].last.text, chats[0].unread], [1, 'ana', 'At noon', 2]);
  assert.equal((await ana.api('get', '/messages').expect(200)).body[0].unread, 0);
  assert.deepEqual((await cy.api('get', '/messages').expect(200)).body, []);
  assert.deepEqual((await cy.api('get', `/messages/${bo.id}`).expect(200)).body.messages, []);

  await bo.api('post', `/messages/${ana.id}/read`).expect(200);
  chats = (await bo.api('get', '/messages').expect(200)).body;
  assert.equal(chats[0].unread, 0);

  // Only the sender can take a message back
  await bo.api('delete', `/messages/${ana.id}/${sent._id}`).expect(404);
  await ana.api('delete', `/messages/${bo.id}/${sent._id}`).expect(200);
  assert.deepEqual((await bo.api('get', `/messages/${ana.id}`).expect(200)).body.messages.map((m) => m.text), ['At noon']);

  // No longer friends: the chat stays, but nothing new can be sent. Blocking hides it.
  await ana.api('delete', `/people/${bo.id}/follow`).expect(200);
  await bo.api('post', `/messages/${ana.id}`, { text: 'Hello?' }).expect(403);
  assert.equal((await bo.api('get', '/messages').expect(200)).body.length, 1);
  await ana.api('post', `/people/${bo.id}/block`).expect(200);
  assert.deepEqual((await bo.api('get', '/messages').expect(200)).body, []);
  await bo.api('get', `/messages/${ana.id}`).expect(404);
});

test('long chats come in pages', async () => {
  const [ana, bo] = [await signUp('ana'), await signUp('bo')];
  await befriend(ana, bo);
  await Message.insertMany(Array.from({ length: 45 }, (_, i) => ({ from: ana.id, to: bo.id, text: String(i) })));
  const first = (await bo.api('get', `/messages/${ana.id}`).expect(200)).body;
  assert.deepEqual([first.messages.length, first.messages[0].text, first.more], [40, '44', true]);
  const rest = (await bo.api('get', `/messages/${ana.id}?before=${first.messages[39]._id}`).expect(200)).body;
  assert.deepEqual([rest.messages.map((m) => m.text), rest.more], [['4', '3', '2', '1', '0'], false]);
  await bo.api('get', `/messages/${ana.id}?before=nope`).expect(400);
});

test('a post sent in a message only shows to people who may see it', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  await befriend(ana, bo);
  await befriend(bo, cy);
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { status: 'completed', setPublic: true, audience: 'friends' }).expect(200);
  const post = await Post.findOne({ taskId: task._id });
  await cy.api('post', `/messages/${bo.id}`, { postId: String(post._id) }).expect(404); // can't send what you can't see
  const sent = (await bo.api('post', `/messages/${cy.id}`, { text: 'Look', postId: String(post._id) }).expect(201)).body;
  assert.equal(sent.post.title, 'Read');
  assert.equal((await cy.api('get', `/messages/${bo.id}`).expect(200)).body.messages[0].post, null);
  await cy.api('get', `/posts/${post._id}`).expect(404);
  await ana.api('put', `/posts/${post._id}`, { audience: 'everyone' }).expect(200);
  assert.equal((await cy.api('get', `/messages/${bo.id}`).expect(200)).body.messages[0].post.username, 'ana');
  assert.equal((await cy.api('get', `/posts/${post._id}`).expect(200)).body.taskTitle, 'Read');
});

test('friends can be tagged, are told once, and can take their tag off', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  await befriend(ana, bo);
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { people: [cy.id] }).expect(400);
  await ana.api('put', `/tasks/${task._id}`, { people: 'bo' }).expect(400);
  const saved = (await ana.api('put', `/tasks/${task._id}`, { status: 'completed', people: [bo.id] }).expect(200)).body;
  assert.equal(saved.people[0].username, 'bo');
  const told = async () => (await bo.api('get', '/notifications').expect(200)).body.filter((n) => n.kind === 'tag');
  assert.equal((await told()).length, 0); // not shared yet
  await ana.api('put', `/tasks/${task._id}`, { setPublic: true }).expect(200);
  await ana.api('put', `/tasks/${task._id}`, { description: 'Nice' }).expect(200);
  assert.equal((await told()).length, 1);
  const { postId } = (await told())[0];
  const tagged = async (user) => (await user.api('get', '/posts?tagged=me').expect(200)).body.map((p) => p._id);
  assert.deepEqual(await tagged(bo), [postId]);
  assert.deepEqual(await tagged(ana), []);
  const seen = async (user) => (await user.api('get', `/posts/${postId}`).expect(200)).body.people.map((p) => p.username);
  assert.deepEqual(await seen(cy), ['bo']);
  assert.equal((await bo.api('get', `/posts/${postId}`)).body.people[0].email, undefined);

  // Blocked people don't see each other's tags
  await cy.api('post', `/people/${bo.id}/block`).expect(200);
  assert.deepEqual(await seen(cy), []);

  await bo.api('delete', `/posts/${postId}/tag`).expect(200);
  assert.deepEqual(await tagged(bo), []);
  await ana.api('put', `/tasks/${task._id}`, { description: 'Edited' }).expect(200);
  assert.deepEqual(await seen(ana), []);
  assert.equal((await told()).length, 0);

  // Posts of several tasks have their own tags, and someone who's no longer a friend can stay
  const group = (await ana.api('post', '/posts/group', { taskIds: [task._id], timeZone: 'UTC', people: [bo.id] }).expect(201)).body;
  assert.equal((await told()).length, 1);
  await ana.api('delete', `/people/${bo.id}/follow`).expect(200);
  await ana.api('put', `/posts/${group._id}`, { caption: 'Hi', people: [bo.id] }).expect(200);
  await bo.api('delete', `/users/${bo.id}`, { password: 'secret1' }).expect(200);
  assert.deepEqual((await ana.api('get', `/posts/${group._id}`).expect(200)).body.people, []);
});

test('people can report what they can see, and it can be taken down', async () => {
  const [ana, bo, cy] = [await signUp('ana'), await signUp('bo'), await signUp('cy')];
  await befriend(ana, bo);
  const task = await makeTask(ana);
  await ana.api('put', `/tasks/${task._id}`, { status: 'completed', description: 'Rude', setPublic: true, audience: 'friends' }).expect(200);
  const post = await Post.findOne();
  const report = (user, body) => user.api('post', '/reports', { reason: 'bullying', ...body });

  await report(bo, { kind: 'post', id: post._id, details: 'Not nice' }).expect(201);
  await report(bo, { kind: 'post', id: post._id, reason: 'spam' }).expect(201); // the same one again
  assert.equal(await Report.countDocuments(), 1);
  const saved = await Report.findOne().lean();
  assert.equal(saved.reason, 'spam');
  assert.equal(String(saved.about), ana.id);
  assert.match(saved.text, /Rude/);

  await report(cy, { kind: 'post', id: post._id }).expect(404); // friends only
  await report(ana, { kind: 'post', id: post._id }).expect(400); // her own
  await report(bo, { kind: 'post', id: post._id, reason: 'boring' }).expect(400);
  await report(bo, { kind: 'constructor', id: post._id }).expect(400);
  await report(bo, { kind: 'comment', id: post._id }).expect(400);

  await ana.api('post', `/posts/${post._id}/comment`, { comment: 'Mean' }).expect(200);
  const comment = (await Post.findById(post._id)).comments[0];
  await report(bo, { kind: 'comment', id: comment._id, postId: post._id }).expect(201);
  const today = new Date().toISOString().slice(0, 10);
  const moment = (await ana.api('post', '/moments', { taskId: task._id, image: 'https://x.test/a.jpg', date: today }).expect(201)).body;
  await report(bo, { kind: 'moment', id: moment._id }).expect(201);
  await report(cy, { kind: 'moment', id: moment._id }).expect(404);
  const message = (await ana.api('post', `/messages/${bo.id}`, { text: 'Hey you' }).expect(201)).body;
  await report(bo, { kind: 'message', id: message._id }).expect(201);
  await report(cy, { kind: 'message', id: message._id }).expect(404);
  await report(cy, { kind: 'person', id: ana.id }).expect(201);

  for (const r of await Report.find()) await takeDown(r);
  assert.equal(await Post.countDocuments(), 0);
  assert.equal(await Moment.countDocuments(), 0);
  assert.equal(await Message.countDocuments(), 0);
  assert.equal((await Task.findById(task._id)).setPublic, false);
  await ana.api('get', '/users/me').expect(401); // suspended
  await request(app).post('/api/users/login').send({ username: 'ana', password: 'secret1' }).expect(403);
});

test('feedback has a sender and crashes never do', async () => {
  const ana = await signUp('ana');
  await ana.api('post', '/reports/feedback', { text: 'Love it', app: '2.0.0 ios' }).expect(201);
  await ana.api('post', '/reports/feedback', { text: ' ' }).expect(400);
  await ana.api('post', '/reports/crash', { text: 'x'.repeat(900), stack: { $gt: '' } }).expect(201);
  await request(app).post('/api/reports/crash').send({}).expect(201);
  assert.equal(String((await Feedback.findOne({ kind: 'feedback' })).from), ana.id);
  const crash = await Feedback.findOne({ kind: 'crash' }).lean();
  assert.equal(crash.from, undefined);
  assert.equal(crash.stack, undefined);
  assert.equal(crash.text.length, 300);
  await request(app).post('/api/reports/feedback').send({ text: 'Hi' }).expect(401);
});

test('a forgotten password can be changed with a code from an email', async () => {
  const ana = await signUp('ana');
  const forgot = (email) => request(app).post('/api/users/forgot').send({ email });
  const reset = (code, password = 'changed1') => request(app).post('/api/users/reset').send({ email: 'ANA@example.com', code, password });
  await forgot('ana@example.com').expect(400); // no email service yet

  const sent = [];
  const real = { ...mail };
  Object.assign(mail, { ready: () => true, send: async (m) => sent.push(m) });
  const wait = async (n) => { for (let i = 0; i < 100 && sent.length < n; i++) await new Promise((d) => setTimeout(d, 20)); };
  try {
    const known = await forgot('ana@example.com').expect(200);
    const unknown = await forgot('nobody@example.com').expect(200);
    assert.deepEqual(known.body, unknown.body);
    await wait(1);
    await forgot('ana@example.com').expect(200); // too soon for another
    await new Promise((d) => setTimeout(d, 200));
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'ana@example.com');
    const [code] = sent[0].text.match(/\d{8}/);
    const wrong = code === '00000000' ? '00000001' : '00000000';

    await reset(code, 'abc').expect(400);
    await reset({ $gt: '' }).expect(400);
    await reset(wrong).expect(400);
    await User.updateOne({ _id: ana.id }, { $set: { passwordChangedAt: new Date(0) } });
    await new Promise((d) => setTimeout(d, 1100)); // logins only know whole seconds
    assert.equal((await reset(code).expect(200)).body.username, 'ana');
    await reset(code).expect(400); // works once
    await ana.api('get', '/users/me').expect(401); // logged out everywhere
    await request(app).post('/api/users/login').send({ username: 'ana', password: 'secret1' }).expect(401);
    await request(app).post('/api/users/login').send({ username: 'ana', password: 'changed1' }).expect(200);

    // Five wrong tries use a code up, and so does time
    await PasswordReset.deleteMany();
    await forgot('ana@example.com').expect(200);
    await wait(2);
    const [second] = sent[1].text.match(/\d{8}/);
    await PasswordReset.updateOne({}, { $set: { tries: 5 } });
    await reset(second).expect(400);
    await PasswordReset.updateOne({}, { $set: { tries: 0, sentAt: new Date(Date.now() - 16 * 60000) } });
    await reset(second).expect(400);
  } finally {
    Object.assign(mail, real);
  }
});

test('an invite code keeps strangers out, and sign-ups are limited', async () => {
  const info = async () => (await request(app).get('/api/users/sign-up').expect(200)).body;
  const join = (username, inviteCode) =>
    request(app).post('/api/users').send({ firstName: 'T', lastName: 'U', username, email: `${username}@example.com`, password: 'secret1', inviteCode });
  assert.deepEqual(await info(), { inviteOnly: false });
  process.env.INVITE_CODE = 'Capy';
  try {
    assert.deepEqual(await info(), { inviteOnly: true });
    await join('ana').expect(403);
    await join('ana', { $ne: '' }).expect(403);
    await join('ana', ' capy ').expect(201);
    process.env.SIGNUP_LIMIT = '1';
    await join('bo', 'capy').expect(429);
  } finally {
    delete process.env.INVITE_CODE;
    process.env.SIGNUP_LIMIT = '100000';
  }
});

test('deleting an account needs the password, and takes the photos along', async () => {
  const ana = await signUp('ana');
  await ana.api('delete', `/users/${ana.id}`).expect(403);
  await ana.api('delete', `/users/${ana.id}`, { password: 'nope' }).expect(403);
  const { api } = cloudinary;
  const real = api.delete_resources_by_prefix;
  const asked = [];
  process.env.CLOUDINARY_API_SECRET = 'x';
  api.delete_resources_by_prefix = async (prefix) => {
    asked.push(prefix);
    return asked.length === 1 ? { partial: true, deleted: { a: 'deleted' } } : { deleted: {} };
  };
  try {
    await ana.api('delete', `/users/${ana.id}`, { password: 'secret1' }).expect(200);
  } finally {
    api.delete_resources_by_prefix = real;
    delete process.env.CLOUDINARY_API_SECRET;
  }
  assert.deepEqual(asked, [`clockin_tasks/${ana.id}/`, `clockin_tasks/${ana.id}/`]);
  await ana.api('get', '/users/me').expect(401);
});

test('a backup holds everything, for your eyes only', async () => {
  await makeTask(await signUp('ana'));
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'clockin-'));
  try {
    const { file, counts } = await backup(folder);
    assert.equal(counts.users, 1);
    assert.equal(counts.tasks, 1);
    assert.equal(fs.statSync(file).mode & 0o777, 0o600);
    const saved = mongoose.mongo.BSON.EJSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString());
    assert.equal(saved.users[0].username, 'ana');
    assert.ok(saved.users[0]._id instanceof mongoose.mongo.BSON.ObjectId);
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
  await request(app).get('/api/health').expect(200);
});

test('repeated failed logins are slowed down', async () => {
  delete process.env.AUTH_LIMIT;
  let last;
  for (let i = 0; i < 25; i++) {
    last = await request(app).post('/api/users/login').send({ username: 'ana', password: 'nope' });
  }
  assert.equal(last.status, 429);
});
