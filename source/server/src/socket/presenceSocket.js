const User = require('../models/User');
const Conversation = require('../models/Conversation');
async function audience(userId) {
  const conversations = await Conversation.find({ members: userId }).select('members');
  return [...new Set([String(userId), ...conversations.flatMap(c => c.members.map(String))])];
}
function publish(io, userId, event, data) {
  audience(userId).then(ids => io.to(ids.map(id => 'user:' + id)).emit(event, data)).catch(console.error);
}

// userId -> Set các socketId đang mở
// Dùng Map để biết ai đang online. Một người mở nhiều tab thì có nhiều socketId.
const onlineUsers = new Map();

// Thêm socket vào danh sách online
const registerPresence = (io, socket) => {
  const userId = socket.userId;
  if (!userId) return;

  if (!onlineUsers.has(userId)) {
    onlineUsers.set(userId, new Set());
    // Chỉ lần đầu mở kết nối mới báo online cho mọi người
    publish(io, userId, 'user:online', { userId });
  }
  onlineUsers.get(userId).add(socket.id);

  // Lưu trạng thái vào database để lần sau đăng nhập còn biết lastSeen
  User.findByIdAndUpdate(userId, { isOnline: true }).catch(() => {});

  // Gửi danh sách đang online cho người vừa kết nối
  audience(userId).then(ids => { if(socket.connected) socket.emit('presence:list', { onlineUserIds: ids.filter(id => onlineUsers.has(id)) }); }).catch(console.error);

  socket.on('disconnect', () => {
    const sockets = onlineUsers.get(userId);
    if (!sockets) return;

    sockets.delete(socket.id);
    // Còn tab khác thì chưa offline
    if (sockets.size > 0) return;

    onlineUsers.delete(userId);
    const lastSeen = new Date();
    User.findByIdAndUpdate(userId, { isOnline: false, lastSeen }).catch(() => {});
    publish(io, userId, 'user:offline', { userId, lastSeen });
  });
};

// Kiểm tra một user có đang online không
const isUserOnline = (userId) => onlineUsers.has(userId?.toString());

// Xoá hết khi test
const resetPresence = () => onlineUsers.clear();

module.exports = { registerPresence, isUserOnline, resetPresence, onlineUsers };
