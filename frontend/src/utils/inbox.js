export function inConversationFilter(conversation, tab) {
  if (tab === 'strangers') return !!conversation.isStranger;
  if (conversation.isStranger) return false;
  if (tab === 'unread') return conversation.unread > 0;
  if (tab === 'groups') return conversation.type === 'group';
  return true;
}
