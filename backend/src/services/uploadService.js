const fs = require('node:fs/promises');
const path = require('node:path');
const Upload = require('../models/Upload');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const directory = path.resolve(__dirname, '../../uploads');
const fail = (statusCode, message) => { throw Object.assign(new Error(message), { statusCode }); };
async function ownedUpload(url, owner) {
  const upload = await Upload.findOne({ url, owner });
  if (!upload) fail(400, 'Tệp không tồn tại hoặc không thuộc quyền sử dụng của bạn.');
  try { await fs.access(path.join(directory, upload.filename)); }
  catch { fail(400, 'Tệp không còn tồn tại.'); }
  return upload;
}
async function attachmentsFor(files, owner) {
  return Promise.all(files.map(async file => {
    if (!file || typeof file.url !== 'string') fail(400, 'Tệp đính kèm không hợp lệ.');
    const upload = await ownedUpload(file.url, owner);
    return { url: upload.url, fileName: upload.originalName, mimeType: upload.mimeType, fileSize: upload.size, fileType: upload.type };
  }));
}
async function download(req, res, next) {
  try {
    const filename = req.params.filename;
    if (!/^[a-zA-Z0-9_.-]+$/.test(filename)) fail(404, 'Không tìm thấy tệp.');
    const url = '/uploads/' + filename;
    const upload = await Upload.findOne({ url });
    let allowed = upload && String(upload.owner) === String(req.user._id);
    if (!allowed) {
      const conversations = await Conversation.find({ members: req.user._id }).select('_id');
      allowed = await Message.exists({ conversationId: { $in: conversations.map(c => c._id) }, isRecall: false, 'attachments.url': url });
      // Profile images are visible to authenticated users, just like profiles.
      if (!allowed) allowed = await User.exists({ avatar: url });
      if (!allowed) allowed = await Conversation.exists({ members: req.user._id, avatar: url });
    }
    if (!allowed) fail(404, 'Không tìm thấy tệp.');
    res.set('Cache-Control', 'private, no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    // Force downloads: untrusted uploads must never execute as same-origin HTML.
    res.download(path.join(directory, filename), upload?.originalName || filename, error => {
      if (error && !res.headersSent) next(Object.assign(new Error('Không tìm thấy tệp.'), { statusCode: 404 }));
    });
  } catch (error) { next(error); }
}
module.exports = { ownedUpload, attachmentsFor, download };
