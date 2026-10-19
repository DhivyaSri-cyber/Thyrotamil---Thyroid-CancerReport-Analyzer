const pdfParse = require('pdf-parse');
const { createWorker } = require('tesseract.js');

const MIN_TEXT = 40; // below this we treat the extraction as failed

async function ocrImage(buffer) {
  const worker = await createWorker('eng');
  try {
    const { data } = await worker.recognize(buffer);
    return data.text || '';
  } finally {
    await worker.terminate();
  }
}

/**
 * Extract text from an uploaded report.
 * - PDF with a text layer  -> pdf-parse
 * - JPG / PNG               -> Tesseract.js
 * - Scanned PDF / poor OCR  -> returns { text: '', method: 'gemini-vision' } and the
 *   caller sends the raw file to Gemini (multimodal "Vision" fallback)
 */
async function extractText(file) {
  try {
    if (file.mimetype === 'application/pdf') {
      const { text } = await pdfParse(file.buffer);
      if (text && text.trim().length >= MIN_TEXT) return { text: text.trim(), method: 'pdf-text' };
    } else {
      const text = await ocrImage(file.buffer);
      if (text.trim().length >= MIN_TEXT) return { text: text.trim(), method: 'tesseract' };
    }
  } catch (e) {
    console.warn('OCR step failed, falling back to Gemini vision:', e.message);
  }
  return { text: '', method: 'gemini-vision' };
}

module.exports = { extractText };
