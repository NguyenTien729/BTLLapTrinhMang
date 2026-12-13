const User = require('../models/User');

exports.getMe = (req, res) => res.json({ user: req.user });

exports.updateMe = async (req, res) => {
  const body = req.body || {};
  const fields = Object.keys(body);
  if (!fields.length || fields.some(key => !['username', 'displayName', 'studentId', 'avatar', 'bio'].includes(key))) {
    return res.status(400).json({ message: 'Chỉ được cập nhật username, avatar và bio.' });
  }
  for (const key of fields) {
    if (typeof body[key] !== 'string') return res.status(400).json({ message: `${key} phải là chuỗi.` });
  }
  if (body.avatar) {
    try {
      if (/^\/uploads\/[a-zA-Z0-9_.-]+\.(png|jpe?g|gif|webp|bmp)$/i.test(body.avatar)) { const upload = await require('../services/uploadService').ownedUpload(body.avatar, req.user._id); if (upload.type !== 'image') throw new Error(); }
      else {
      const url = new URL(body.avatar);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      }
    } catch { return res.status(400).json({ message: 'Avatar phải là URL HTTP/HTTPS hợp lệ.' }); }
  }
  for (const key of fields) req.user[key] = body[key].trim();
  await req.user.save();
  req.app.get('io')?.emit('profile:updated', req.user.toJSON());
  res.json({ user: req.user });
};

/**
 * @route   PATCH /api/users/me (hoặc PUT)
 * @desc    Cập nhật thông tin cá nhân (username, displayName, avatar, bio)
 * @access  Private
 */
const updateMe = async (req, res) => {
  try {
    const body = req.body || {};
    const allowed = ['username', 'displayName', 'avatar', 'bio'];
    const fields = Object.keys(body).filter((key) => allowed.includes(key));

    if (!fields.length) {
      return res.status(400).json({
        success: false,
        message: 'Chỉ được cập nhật username, displayName, avatar và bio.'
      });
    }

    if (body.username && (body.username.trim().length < 2 || body.username.trim().length > 50)) {
      return res.status(400).json({
        success: false,
        message: 'Username phải từ 2–50 ký tự.'
      });
    }

    if (body.avatar && typeof body.avatar === 'string' && body.avatar.startsWith('http')) {
      try {
        const url = new URL(body.avatar);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
      } catch {
        return res.status(400).json({
          success: false,
          message: 'Avatar phải là URL HTTP/HTTPS hợp lệ hoặc đường dẫn tệp tải lên.'
        });
      }
    }

    for (const key of fields) {
      if (typeof body[key] === 'string') {
        req.user[key] = body[key].trim();
      }
    }

    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin thành công',
      user: req.user,
      data: req.user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi cập nhật thông tin: ' + error.message
    });
  }
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [{ username: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }, { displayName: { $regex: escaped, $options: 'i' } }],
  }).select('_id username displayName email avatar bio studentId isOnline lastSeen').sort({ username: 1, _id: 1 }).limit(20);
  res.json({ users });
};

/**
 * @route   GET /api/users
 * @desc    Search and list users (for creating 1-1 or group conversations)
 * @access  Private
 */
const getUsers = async (req, res) => {
  try {
    const { search } = req.query;
    const query = { _id: { $ne: req.user._id } };

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ username: regex }, { displayName: regex }, { email: regex }];
    }

    const users = await User.find(query)
      .select('_id username displayName email avatar isOnline lastSeen')
      .limit(50);

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi lấy danh sách người dùng',
      error: error.message
    });
  }
};


exports.getUsers = getUsers;

exports.searchUsers = async (req, res, next) => {
  try {
    const query = String(req.query.q || '').trim();
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find({ _id: { $ne: req.user._id }, $or: [{ username: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }, { displayName: { $regex: escaped, $options: 'i' } }] }).limit(20);
    res.json({ users, data: users });
  } catch (error) { next(error); }
};
