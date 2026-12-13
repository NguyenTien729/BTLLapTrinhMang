const router = require('express').Router();
const mongoose = require('mongoose');
const Friendship = require('../models/Friendship');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const { publishInbox } = require('../services/inboxService');
const fail = (statusCode, message) => { throw Object.assign(new Error(message), { statusCode }); };
const handle = work => async (req, res, next) => { try { await work(req, res); } catch (error) { next(error); } };
const validId = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const populate = query => query.populate('members', 'username displayName email avatar isOnline lastSeen');
function changed(req, row) {
  req.app.get('io')?.to(row.members.map(id => 'user:' + String(id))).emit('friends:changed');
}
async function acceptConversations(req, row) {
  const filter = { type: 'direct', members: { $all: row.members, $size: 2 } };
  await Conversation.updateMany(filter, { $set: { acceptedMembers: row.members } });
  for (const conversation of await Conversation.find(filter)) publishInbox(req.app.get('io'), conversation);
}
router.use(require('../middleware/authMiddleware'));
router.get('/', handle(async (req, res) => {
  const data = await populate(Friendship.find({ members: req.user._id, status: 'accepted' })).sort({ updatedAt: -1 });
  res.json({ data });
}));
router.get('/requests', handle(async (req, res) => {
  const data = await populate(Friendship.find({ members: req.user._id, status: 'pending' })).sort({ createdAt: -1 });
  res.json({ data });
}));
router.post('/requests', handle(async (req, res) => {
  const recipientId = req.body?.recipientId;
  if (!validId(recipientId) || recipientId.toLowerCase() === String(req.user._id)) fail(400, 'Người nhận không hợp lệ.');
  if (!await User.exists({ _id: recipientId })) fail(404, 'Người dùng không tồn tại.');
  const pair = Friendship.pairKey(req.user._id, recipientId);
  // A unique pair makes retries and simultaneous invitations idempotent.
  let row = await Friendship.findOne({ pair });
  let created = false;
  if (!row) {
    try { row = await Friendship.create({ pair, members: [req.user._id, recipientId], requestedBy: req.user._id }); created = true; }
    catch (error) { if (error.code !== 11000) throw error; row = await Friendship.findOne({ pair }); }
  }
  // Crossed invitations remain pending until explicitly accepted by the recipient.
  changed(req, row);
  res.status(created ? 201 : 200).json({ data: await populate(Friendship.findById(row._id)) });
}));
router.post('/requests/:id/accept', handle(async (req, res) => {
  if (!validId(req.params.id)) fail(400, 'Lời mời không hợp lệ.');
  const row = await Friendship.findOneAndUpdate({ _id: req.params.id, members: req.user._id, requestedBy: { $ne: req.user._id } }, { $set: { status: 'accepted', acceptedAt: new Date() } }, { new: true });
  if (!row) fail(404, 'Không tìm thấy lời mời có thể chấp nhận.');
  await acceptConversations(req, row);
  changed(req, row);
  res.json({ data: await populate(Friendship.findById(row._id)) });
}));
router.delete('/requests/:id', handle(async (req, res) => {
  if (!validId(req.params.id)) fail(400, 'Lời mời không hợp lệ.');
  const row = await Friendship.findOneAndDelete({ _id: req.params.id, members: req.user._id, status: 'pending' });
  if (!row) fail(404, 'Không tìm thấy lời mời.');
  changed(req, row); res.json({ success: true });
}));
router.delete('/:userId', handle(async (req, res) => {
  if (!validId(req.params.userId)) fail(400, 'Người dùng không hợp lệ.');
  const row = await Friendship.findOneAndDelete({ pair: Friendship.pairKey(req.user._id, req.params.userId), status: 'accepted' });
  if (!row) fail(404, 'Hai người chưa kết bạn.');
  // Accepted conversations stay accepted after unfriending.
  changed(req, row); res.json({ success: true });
}));
module.exports = router;
