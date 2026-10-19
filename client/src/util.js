export const STATUS = {
  low: { label: 'குறைவு', cls: 'low' },
  normal: { label: 'சரியான அளவு', cls: 'normal' },
  high: { label: 'அதிகம்', cls: 'high' },
  unknown: { label: 'தெரியவில்லை', cls: 'unknown' },
};

export const OVERALL = {
  normal: { label: 'பெரும்பாலும் சரியாக உள்ளது', cls: 'normal' },
  attention: { label: 'கவனம் தேவை', cls: 'high' },
  consult: { label: 'மருத்துவரைப் பார்க்கவும்', cls: 'high' },
};

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('ta-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export const fmtDateTime = (d) =>
  new Date(d).toLocaleString('ta-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// "21:14" -> "இரவு 9:14"  (12-hour time with Tamil time-of-day word)
export function fmtTime12(hhmm = '') {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const part = h >= 4 && h < 12 ? 'காலை' : h >= 12 && h < 16 ? 'மதியம்' : h >= 16 && h < 19 ? 'மாலை' : 'இரவு';
  return `${part} ${h12}:${String(m).padStart(2, '0')}`;
}