exports.STRONG = 'Thyroid@123';

exports.sampleAnalysis = () => ({
  isMedicalReport: true,
  isThyroidCancerReport: true,
  reportType: 'பயாப்சி முடிவு',
  summary: 'சுருக்கம்',
  overallStatus: 'consult',
  cancerInfo: { status: 'suspected', typeName: '', typeExplanation: '', stageOrRisk: '', stageExplanation: '' },
  biomarkers: [{ name: 'Tg', tamilName: 'Tg', value: 5, valueText: '5', unit: 'ng/mL', status: 'high', explanation: 'x' }],
  otherFindings: [],
  generalGuidance: ['மருத்துவரைச் சந்தியுங்கள்'],
  diet: { recommended: ['கீரை'], avoid: [], tips: [] },
  exercise: { recommended: ['நடைப்பயிற்சி'], avoid: [], tips: [] },
  doctorQuestions: ['கேள்வி'],
  followUpWeeks: 12,
});

exports.registerUser = async (request, app, email = 'a@test.com') => {
  const res = await request(app).post('/api/auth/register').send({ name: 'Test', email, password: exports.STRONG });
  return res.body.token;
};
