const { notifyOnce } = require('./notificationService');
const { friendIds } = require('./relationService');
const { HttpError } = require('../utils/http');

const MAX_TAGS = 10;
const TAG_FIELDS = 'username firstName lastName profilePicture';

const has = (list, id) => (list ?? []).some((x) => String(x) === String(id));

// Checks the friends tagged in a request. Undefined when none were sent. People already tagged can stay.
const readTags = async (body, userId, before = []) => {
  const people = body?.people;
  if (people === undefined) return undefined;
  if (!Array.isArray(people) || !people.every((id) => typeof id === 'string')) throw new HttpError(400, 'Invalid tags');
  const ids = [...new Set(people)];
  if (ids.length > MAX_TAGS) throw new HttpError(400, `You can tag up to ${MAX_TAGS} friends`);
  const added = ids.filter((id) => !has(before, id));
  if (added.length) {
    const friends = await friendIds(userId);
    if (!added.every((id) => has(friends, id))) throw new HttpError(400, 'You can only tag friends');
  }
  return ids;
};

// Tells the people who weren't tagged before
const notifyTagged = (post, before = []) =>
  Promise.all(
    (post.people ?? []).filter((id) => !has(before, id)).map((to) => notifyOnce({ to, from: post.userId, kind: 'tag', post: post._id }))
  );

module.exports = { TAG_FIELDS, has, readTags, notifyTagged };
