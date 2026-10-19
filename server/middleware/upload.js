const multer = require('multer');

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

module.exports = multer({
  storage: multer.memoryStorage(), // files are processed in memory and never written to disk
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    cb(new Error('PDF, JPG அல்லது PNG கோப்புகள் மட்டுமே அனுமதிக்கப்படும்'));
  },
}).single('report');
