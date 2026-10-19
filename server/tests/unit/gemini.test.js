const mockGenerate = jest.fn();
jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: () => ({ generateContent: (...a) => mockGenerate(...a) }),
  })),
}));

const { analyzeReport } = require('../../services/gemini');

const reply = (obj) => ({ response: { text: () => (typeof obj === 'string' ? obj : JSON.stringify(obj)) } });
const GOOD = { isMedicalReport: true, isThyroidCancerReport: true, summary: 'சுருக்கம்' };
const err = (status) => Object.assign(new Error('boom ' + status), { status });

beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
beforeEach(() => mockGenerate.mockReset());

describe('Gemini service (unit)', () => {
  test('fills safe defaults when fields are missing', async () => {
    mockGenerate.mockResolvedValue(reply(GOOD));
    const d = await analyzeReport({ text: 'report text', file: null });
    expect(d.biomarkers).toEqual([]);
    expect(d.cancerInfo.status).toBe('unclear');
  });

  test('strips json code fences', async () => {
    mockGenerate.mockResolvedValue(reply('```json\n' + JSON.stringify(GOOD) + '\n```'));
    const d = await analyzeReport({ text: 'x', file: null });
    expect(d.summary).toBe('சுருக்கம்');
  });
});
