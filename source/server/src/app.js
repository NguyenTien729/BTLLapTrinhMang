const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const protect = require('./middleware/authMiddleware');
const limit = (windowMs, max) => rateLimit({ windowMs, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' } });
const app = express();

// Middlewares
app.disable('x-powered-by');
app.use(helmet());
app.use('/api/auth/login', limit(15 * 60 * 1000, 30));
app.use('/api/auth/register', limit(15 * 60 * 1000, 15));
app.use('/api/messages', limit(60 * 1000, 180));
app.use('/api/uploads', limit(60 * 1000, 20));
app.use(cors({ origin: require('./config/origins')() }));
app.use(express.json({ limit: '16kb' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/friends', limit(60 * 1000, 120), require('./routes/friendRoutes'));
app.get('/uploads/:filename', protect, require('./services/uploadService').download);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', message: 'PTITChat Backend API is running', timestamp: new Date() }));
app.use('/api/conversations', require('./routes/conversationRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/uploads', require('./routes/uploadRoutes'));
app.use((_req, res) => res.status(404).json({ message: 'API không tồn tại.' }));
app.use((error, _req, res, _next) => {
  if (error.code === 11000) return res.status(409).json({ message: 'Email đã được sử dụng.' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: Object.values(error.errors).map(item => item.message).join(' ') });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON không hợp lệ.' });
  if (error.status === 413) return res.status(413).json({ message: 'Dữ liệu quá lớn.' });
  if (error.name === 'CastError') return res.status(400).json({ message: 'ID không hợp lệ.' });
  if (error.statusCode >= 400 && error.statusCode < 500) return res.status(error.statusCode).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'Lỗi máy chủ. Vui lòng thử lại sau.' });
});


module.exports = app;
