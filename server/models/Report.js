const mongoose = require('mongoose');

// "analysis" holds the Tamil output produced by Gemini (see services/gemini.js)
const reportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: String,
    fileType: String,
    extractionMethod: String, // pdf-text | tesseract | gemini-vision
    extractedText: { type: String, select: false },
    reportDate: String,
    analysis: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
