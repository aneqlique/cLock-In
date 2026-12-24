const express = require('express');
const people = require('../controllers/peopleController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', people.search);
router.get('/requests', people.getRequests);
router.get('/blocked', people.getBlocked);
router.get('/:id', people.getPerson);
router.get('/:id/followers', people.getFollowers);
router.get('/:id/following', people.getFollowing);
router.get('/:id/friends', people.getFriends);
router.route('/:id/follow').post(people.follow).delete(people.unfollow);
router.post('/:id/accept', people.acceptRequest);
router.delete('/:id/follower', people.removeFollower);
router.route('/:id/block').post(people.block).delete(people.unblock);

module.exports = router;
