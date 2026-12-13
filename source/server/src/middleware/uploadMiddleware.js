const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique name: timestamp-random-sanitizedName
    const uniqueSuffix = require('node:crypto').randomUUID();
    const ext = path.extname(file.originalname).toLowerCase();
    const basename = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${basename}-${uniqueSuffix}${ext}`);
  }
});

// Allowed MIME types & extensions
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/bmp'
];

const ALLOWED_FILE_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/octet-stream'
];

const ALLOWED_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.txt', '.zip', '.rar', '.7z', '.mp4', '.webm', '.ogv', '.mov'
];

// File filter function
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isExtAllowed = ALLOWED_EXTENSIONS.includes(ext);
  const isMimeAllowed = ALLOWED_FILE_TYPES.includes(file.mimetype);
  const videoTypes = { '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogv': 'video/ogg', '.mov': 'video/quicktime' };
  if ((videoTypes[ext] && ![videoTypes[ext], 'application/octet-stream'].includes(file.mimetype)) ||
      (file.mimetype.startsWith('video/') && !videoTypes[ext])) {
    return cb(new Error('Định dạng video không khớp phần mở rộng của tệp.'), false);
  }

  if (isExtAllowed && isMimeAllowed) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Định dạng tệp không được hỗ trợ (${ext}). Hỗ trợ ảnh, video (.mp4, .webm, .ogv, .mov) và tài liệu.`
      ),
      false
    );
  }
};

// Multer upload instances
// Max file size: 25MB
const MAX_FILE_SIZE = 25 * 1024 * 1024;

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 10,
    fields: 5,
    parts: 15,
    fieldSize: 4096
  },
  fileFilter
});

const uploadSingle = upload.single('file');
const uploadMultiple = upload.array('files', 10);

/**
 * Helper to determine category: image vs file
 */
const getFileCategory = (mimetype, originalname) => {
  if (mimetype.startsWith('video/') || /\.(mp4|webm|ogv|mov)$/i.test(originalname)) return 'video';
  if (
    mimetype.startsWith('image/') ||
    /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(originalname)
  ) {
    return 'image';
  }
  return 'file';
};

module.exports = {
  upload,
  uploadSingle,
  uploadMultiple,
  uploadDir,
  MAX_FILE_SIZE,
  getFileCategory
};

