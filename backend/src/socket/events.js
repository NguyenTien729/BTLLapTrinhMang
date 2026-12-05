const id = value => String(value?._id || value);
const { isStranger, publishInbox } = require('../services/inboxService');
function publishMessage(io, conversation, event, message) {
  if (!io) return;
  publishInbox(io, conversation);
  io.to(conversation.members.map(member => 'user:' + id(member))).emit(event, message);
  if (event === 'message:new') for (const member of conversation.members) {
    if (id(member) !== id(message.sender)) io.to('user:' + id(member)).emit('notification:new', { conversationId: id(conversation), isStranger: isStranger(conversation, member), message });
  }
}
function publishConversation(io, conversation, previousMembers = []) {
  if (!io) return;
  const members = conversation.members.map(id);
  for (const member of members) io.to('user:' + member).emit('conversation:updated', { ...conversation, isStranger: isStranger(conversation, member) });
  for (const member of previousMembers.map(id).filter(member => !members.includes(member))) {
    io.in('user:' + member).socketsLeave(id(conversation));
    io.to('user:' + member).emit('conversation:removed', { conversationId: id(conversation) });
  }
}
module.exports = { publishMessage, publishConversation };
