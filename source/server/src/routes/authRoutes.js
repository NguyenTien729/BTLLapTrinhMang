const router = require('express').Router();

const { register, login, getMe } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.get('/me', require('../middleware/authMiddleware'), getMe);
module.exports = router;
