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
const Series = require('../models/Series');
const Follow = require('../models/Follow');
const Block = require('../models/Block');

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Task.init(), Follow.init(), Block.init()]); // unique indexes
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
beforeEach(() => Promise.all([User.deleteMany(), Task.deleteMany(), Post.deleteMany(), Series.deleteMany(), Follow.deleteMany(), Block.deleteMany()]));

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
    ['get', '/series'], ['put', `/series/${id}`], ['get', '/posts'], ['get', '/people?q=ana'], ['get', `/people/${id}`], ['post', `/people/${id}/follow`], ['post', '/upload'],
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
  await bo.api('delete', `/users/${bo.id}`).expect(200);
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

  const create = (taskIds, more) => ana.api('post', '/posts/group', { taskIds, ...more });
  for (const ids of [[], 'x', [{ $ne: 1 }], [pending._id], [theirs._id], [run._id, theirs._id]]) await create(ids).expect(400);
  await create([run._id], { caption: 'x'.repeat(1001) }).expect(400);
  await create([run._id], { audience: 'nobody' }).expect(400);

  const { body: post } = await create([cook._id, run._id], { caption: ' Good day ' }).expect(201);
  const seen = async () => (await bo.api('get', '/posts').expect(200)).body[0];
  let shown = await seen();
  assert.equal(shown.description, 'Good day');
  assert.deepEqual(shown.tasks.map((t) => [t.taskTitle, t.categoryLabel]), [['Cook', 'House'], ['Run', 'Self']]);
  assert.deepEqual(shown.images, ['b.jpg', 'c.jpg', 'a.jpg']);

  // Editing or unsharing a task leaves the post up; a removed photo leaves it too
  await ana.api('put', `/tasks/${cook._id}`, { taskTitle: 'Baked', images: ['c.jpg'], setPublic: false }).expect(200);
  shown = await seen();
  assert.equal(shown.tasks[0].taskTitle, 'Baked');
  assert.equal(shown.taskTitle, 'Baked');
  assert.deepEqual(shown.images, ['c.jpg', 'a.jpg']);

  await bo.api('put', `/posts/${post._id}`, { caption: 'hacked' }).expect(404);
  await ana.api('put', `/posts/${post._id}`, { taskIds: [run._id, cook._id], caption: 'Hi', audience: 'friends' }).expect(200);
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

  const group = (await ana.api('post', '/posts/group', { taskIds: [task._id], song, place: 'Cebu' }).expect(201)).body;
  assert.deepEqual(group.song, song);
  assert.equal(group.place, 'Cebu');
});

test('repeated failed logins are slowed down', async () => {
  let last;
  for (let i = 0; i < 25; i++) {
    last = await request(app).post('/api/users/login').send({ username: 'ana', password: 'nope' });
  }
  assert.equal(last.status, 429);
});
