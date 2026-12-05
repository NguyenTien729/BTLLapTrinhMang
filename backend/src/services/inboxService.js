const id = value => String(value?._id || value);
function isStranger(conversation, userId) {
  // Missing acceptedMembers marks legacy conversations as already accepted.
  return conversation.type === 'direct' && Array.isArray(conversation.acceptedMembers) &&
    !conversation.acceptedMembers.some(member => id(member) === id(userId));
}
function inboxView(conversation, userId) {
  return { conversationId: id(conversation), acceptedMembers: conversation.acceptedMembers, isStranger: isStranger(conversation, userId) };
}
function publishInbox(io, conversation) {
  if (!io) return;
  for (const member of conversation.members) io.to('user:' + id(member)).emit('conversation:inbox', inboxView(conversation, member));
}
async function acceptSender(conversationId, userId) {
  await require('../models/Conversation').updateOne({ _id: conversationId, type: 'direct', acceptedMembers: { $exists: true } }, { $addToSet: { acceptedMembers: userId } });
}
module.exports = { isStranger, inboxView, publishInbox, acceptSender };
