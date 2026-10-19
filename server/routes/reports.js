const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const Report = require('../models/Report');
const Reminder = require('../models/Reminder');
const { extractText } = require('../services/ocr');
const { analyzeReport } = require('../services/gemini');
const { nowParts } = require('../services/scheduler');

router.use(auth);

function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Create diet / exercise / follow-up reminders from the analysis (replaces older auto reminders)
async function createAutoReminders(userId, report) {
  const a = report.analysis;
  await Reminder.deleteMany({ user: userId, auto: true });
  const { date } = nowParts();
  const dietMsg = a.diet.recommended.slice(0, 2).join('; ') || 'சத்தான உணவை உண்ணுங்கள்';
  const exMsg = a.exercise.recommended.slice(0, 2).join('; ') || 'இன்று சிறிது நேரம் நடைப்பயிற்சி செய்யுங்கள்';
  await Reminder.insertMany([
    { user: userId, report: report._id, type: 'diet', title: '🥗 உணவு நினைவூட்டல்', message: dietMsg, time: '08:00', repeat: 'daily', auto: true },
    { user: userId, report: report._id, type: 'exercise', title: '🚶 உடற்பயிற்சி நேரம்', message: exMsg, time: '06:30', repeat: 'daily', auto: true },
    {
      user: userId, report: report._id, type: 'followup', title: '🩺 மீண்டும் பரிசோதனை செய்யும் நேரம்',
      message: 'மருத்துவர் சொன்ன கண்காணிப்புப் பரிசோதனையைச் செய்து, புதிய முடிவைப் பதிவேற்றுங்கள்.',
      time: '09:00', repeat: 'once', date: addDays(date, a.followUpWeeks * 7), auto: true,
    },
  ]);
}

router.post('/', (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: 'கோப்பைத் தேர்ந்தெடுக்கவும்' });
    try {
      const { text, method } = await extractText(req.file);
      const analysis = await analyzeReport({ text, file: req.file });

      if (!analysis.isMedicalReport || analysis.isThyroidCancerReport === false || (analysis.biomarkers.length === 0 && analysis.otherFindings.length === 0)) {
        return res.status(422).json({
          message: analysis.summary || 'இது தைராய்டு புற்றுநோய் தொடர்பான பரிசோதனை முடிவாகத் தெரியவில்லை. தெளிவான அறிக்கையைப் பதிவேற்றவும்.',
        });
      }

      const report = await Report.create({
        user: req.userId,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        extractionMethod: method,
        extractedText: text,
        reportDate: analysis.reportDate || '',
        analysis,
      });
      await createAutoReminders(req.userId, report);
      res.status(201).json({ id: report._id });
    } catch (e) {
      console.error('Report analysis failed:', e);
      if ([429, 503].includes(e.status))
        return res.status(503).json({ message: 'AI சேவை இப்போது அதிக பயன்பாட்டில் உள்ளது. ஒரு நிமிடம் கழித்து மீண்டும் முயற்சிக்கவும்.' });
      res.status(500).json({ message: 'அறிக்கையைப் பகுப்பாய்வு செய்ய முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.' });
    }
  });
});

router.get('/', async (req, res) => {
  const reports = await Report.find({ user: req.userId }).sort({ createdAt: -1 });
  res.json(reports);
});

router.get('/:id', async (req, res) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, user: req.userId });
    if (!report) return res.status(404).json({ message: 'அறிக்கை கிடைக்கவில்லை' });
    res.json(report);
  } catch {
    res.status(404).json({ message: 'அறிக்கை கிடைக்கவில்லை' });
  }
});

router.delete('/:id', async (req, res) => {
  await Report.deleteOne({ _id: req.params.id, user: req.userId });
  await Reminder.deleteMany({ report: req.params.id, user: req.userId });
  res.json({ ok: true });
});

module.exports = router;