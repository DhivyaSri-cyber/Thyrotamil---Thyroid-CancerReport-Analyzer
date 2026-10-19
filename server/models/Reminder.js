const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: 'Report' },
    type: { type: String, enum: ['diet', 'exercise', 'followup', 'custom'], default: 'custom' },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    time: { type: String, required: true }, // "HH:mm" (24h)
    repeat: { type: String, enum: ['daily', 'once'], default: 'daily' },
    date: String, // "YYYY-MM-DD" when repeat === 'once'
    enabled: { type: Boolean, default: true },
    auto: { type: Boolean, default: false }, // created automatically from a report
    lastSentOn: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reminder', reminderSchema);
