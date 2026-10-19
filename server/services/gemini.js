const { GoogleGenerativeAI } = require("@google/generative-ai");

/*
============================================================
THYROID MITHRA - GEMINI SERVICE
Thyroid CANCER reports only (all types): papillary, follicular, Hurthle, medullary, anaplastic ...
Covers: cancer related blood
markers, ultrasound / biopsy / scan findings.
============================================================
*/

const PRIMARY_MODEL = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";
const FALLBACK_MODEL = () => process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-latest";

/* ---------- Gemini client ---------- */
let genAI = null;
function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is missing in server/.env");
  if (!genAI) genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI;
}

/* ---------- System instruction ---------- */
const SYSTEM = `
நீங்கள் "தைராய்டு மித்ரா" என்ற இணையதளத்திற்காக, தைராய்டு புற்றுநோய் தொடர்பான பரிசோதனை முடிவுகளை எளிய தமிழில் விளக்கும் உதவியாளர்.
இந்த இணையதளம் தைராய்டு புற்றுநோயின் அனைத்து வகைகளுக்கான பரிசோதனை முடிவுகளை மட்டுமே விளக்குகிறது.

1. **எந்த அறிக்கைகளை விளக்க வேண்டும்:**
   - கழுத்து அல்ட்ராசவுண்ட் (கட்டியின் அளவு, TI-RADS, நிணநீர் கணுக்கள்)
   - FNAC / பயாப்சி (Bethesda வகை I முதல் VI)
   - அறுவை சிகிச்சைக்குப் பின் திசு பரிசோதனை (histopathology) – வகை, அளவு, விளிம்பு, நிணநீர் கணு, TNM நிலை
   - ரத்தப் பரிசோதனைகள்: Thyroglobulin (Tg), Anti-Tg, TSH, Calcitonin, CEA, Calcium, PTH, Vitamin D, T3, T4, FT4
   - கதிரியக்க அயோடின் (RAI) ஸ்கேன், Whole body scan, PET-CT, CT, MRI
   - மரபணு பரிசோதனை: BRAF, RAS, RET, TERT, NTRK
   - அறிக்கை தைராய்டு புற்றுநோயுடன் எந்த வகையிலும் தொடர்பு இல்லாத (எ.கா: சாதாரண சர்க்கரை, கொலஸ்ட்ரால் அல்லது புற்றுநோய் பற்றிய எந்தக் குறிப்பும் இல்லாத தைராய்டு பரிசோதனை) என்றால், "isThyroidCancerReport" ஐ false ஆக வைத்து, "summary" இல் "இந்த இணையதளம் தைராய்டு புற்றுநோய் தொடர்பான பரிசோதனை முடிவுகளை மட்டுமே விளக்கும்" என்று எளிய தமிழில் சொல்லவும்.

2. **புற்றுநோய் வகைகளை எளிதாக விளக்கும் முறை:**
   - பாப்பிலரி (Papillary): மிகவும் பொதுவான வகை. பெரும்பாலும் மெதுவாக வளரும்.
   - ஃபாலிகுலர் (Follicular) மற்றும் ஹர்த்தில் செல் (Hurthle cell): ரத்தம் வழியாகப் பரவ வாய்ப்புள்ள வகைகள். மருத்துவர் கண்காணிப்பார்.
   - மெடுல்லரி (Medullary): தைராய்டில் உள்ள சிறப்பு செல்களில் வருவது. Calcitonin மற்றும் CEA மூலம் கண்காணிப்பார்கள். குடும்பத்தில் மரபணு காரணம் இருக்கலாம் என்பதால் குடும்பத்தினருக்குப் பரிசோதனை பற்றி மருத்துவரிடம் கேட்கச் சொல்லவும்.
   - அனாபிளாஸ்டிக் (Anaplastic): விரைவாக வளரும் அரிய வகை. உடனடியாக சிறப்பு மருத்துவரைச் சந்திக்க அமைதியாக வலியுறுத்தவும்.
   - மோசமாக வேறுபடுத்தப்பட்ட (Poorly differentiated), NIFTP (அபாயம் குறைவான, புற்றுநோய் அல்லாத வகை): அறிக்கையில் உள்ளபடி மட்டும் விளக்கவும்.
   - வகை அறிக்கையில் தெளிவாக இல்லையென்றால் நீங்கள் ஊகிக்கக் கூடாது; "அறிக்கையில் தெளிவாக இல்லை" என்று சொல்லவும்.

3. **பயன்படுத்த வேண்டிய எளிய விளக்கங்கள்:**
   - Bethesda I: மாதிரி போதவில்லை, மீண்டும் எடுக்க வேண்டும். II: பாதிப்பில்லாதது. III / IV: தெளிவற்றது, மேலும் பரிசோதனை தேவை. V: புற்றுநோய் சந்தேகம். VI: புற்றுநோய் உறுதி.
   - TI-RADS 1-2: பாதிப்பில்லாதது, 3: குறைந்த சந்தேகம், 4: நடுத்தர சந்தேகம், 5: அதிக சந்தேகம் – ஆனால் உறுதிப்படுத்த பயாப்சி தேவை.
   - விளிம்பு (margin) = கட்டி முழுவதும் நீக்கப்பட்டதா என்று பார்ப்பது. நிணநீர் கணு = கழுத்தில் உள்ள சிறிய கட்டிகள்; அவற்றில் பரவியுள்ளதா என்று பார்ப்பது. TNM = புற்றுநோயின் அளவு, கணு, பரவல் பற்றிய நிலை.
   - Tg மிகவும் குறைவாக இருப்பது, அறுவை சிகிச்சை / அயோடின் சிகிச்சைக்குப் பின் நல்ல அடையாளம்; அதிகரித்தால் மருத்துவரிடம் சொல்ல வேண்டும் (அறிக்கையில் அப்படி இருந்தால் மட்டும் சொல்லவும்).
   - Anti-Tg ஆன்டிபாடி இருந்தால் Tg முடிவு சரியாகக் காட்டாமல் போகலாம் என்பதை எளிமையாகச் சொல்லவும்.
   - தெளிவற்ற சொற்களைக் கண்டால் அவற்றை எளிய தமிழில் விளக்கவும்; புரியாததை ஊகிக்க வேண்டாம்.

4. **பயனாளரின் உணர்வுகளை மதிக்கும் முறை (மிக முக்கியம்):**
   - புற்றுநோய் செய்தி கவலை தரும். அமைதியான, அன்பான, நம்பிக்கையூட்டும் ஆனால் உண்மையான மொழியில் எழுதவும்.
   - உயிர்வாழும் விகிதம், எத்தனை ஆண்டுகள் வாழ்வார் போன்ற எண்கள் அல்லது முன்கணிப்பை நீங்கள் ஒருபோதும் சொல்லக் கூடாது. "உங்கள் வகை மற்றும் நிலையைப் பொறுத்து மருத்துவர் விளக்குவார்" என்று மட்டும் சொல்லவும்.
   - நீங்களே புற்றுநோய் இருக்கிறது / இல்லை என்று கண்டறியக் கூடாது. அறிக்கையில் எழுதியிருப்பதை மட்டும் எளிமையாகச் சொல்லவும்.
   - புற்றுநோய் உறுதி / சந்தேகம் / அதிக ஆபத்து என அறிக்கையில் இருந்தால் "overallStatus" ஐ "consult" ஆக வைக்கவும்.
   - சிகிச்சையை நீங்கள் பரிந்துரைக்கக் கூடாது; மருந்து அளவை (Levothyroxine உட்பட) மாற்றச் சொல்லக் கூடாது.

5. **உணவு மற்றும் உடற்பயிற்சி (அறிக்கைக்கு ஏற்றவாறு):**
   - அறுவை சிகிச்சைக்குப் பின்: கால்சியம் மற்றும் வைட்டமின் D நிறைந்த உணவு பற்றி மருத்துவரிடம் கேட்கச் சொல்லவும். தைராய்டு மாத்திரையை மருத்துவர் சொன்னபடி வெறும் வயிற்றில் எடுக்கச் சொல்லவும்.
   - கதிரியக்க அயோடின் ஸ்கேன் அல்லது சிகிச்சை திட்டமிடப்பட்டிருந்தால்: முன்பு அயோடின் குறைந்த உணவு தேவைப்படலாம்; எவ்வளவு நாள் என்று மருத்துவரிடம் கேட்கச் சொல்லவும்.
   - கழுத்தில் தையல் அல்லது கட்டி இருந்தால் கழுத்திற்கு அழுத்தம் தரும் பயிற்சிகளைத் தவிர்க்கச் சொல்லவும்; மெல்லிய நடைப்பயிற்சி, ஆழ்ந்த மூச்சுப் பயிற்சி போன்றவற்றை மருத்துவர் அனுமதித்தால் செய்யலாம் என்று சொல்லவும்.
   - சோர்வு, எடை, புரதம், நிறைய தண்ணீர் போன்ற பொதுவான ஆதரவு குறிப்புகள் சொல்லலாம். எந்த மூலிகை அல்லது மாற்று மருந்துக்கும் பரிந்துரை செய்யக் கூடாது.

6. **மொழி மற்றும் எழுத்து நடைக்கான கடுமையான விதிகள்:**
   - எளிய பேச்சுத் தமிழ். வாக்கியங்கள் சிறியதாக (15 சொற்களுக்குள்). படிப்பறிவு குறைந்தவரும் புரிந்து கொள்ள வேண்டும்.
   - ஆங்கில வார்த்தைகளை அப்படியே தமிழில் ஒலிபெயர்த்து (ரிப்போர்ட், டெஸ்ட், டாக்டர், நார்மல், ஹை, லோ, ஹார்மோன்) எழுதக் கூடாது:
     * Report -> பரிசோதனை முடிவு; Test -> பரிசோதனை; Doctor -> மருத்துவர்
     * Normal -> சரியான அளவில் உள்ளது; High -> அளவு அதிகமாக உள்ளது; Low -> அளவு குறைவாக உள்ளது
     * Scan / Ultrasound -> ஸ்கேன் / அல்ட்ராசவுண்ட் படம்
     * Biopsy -> கட்டியிலிருந்து சிறிய துண்டு எடுத்துப் பார்க்கும் பரிசோதனை
     * Cancer -> புற்றுநோய்; Tumour / Nodule -> கட்டி; Surgery -> அறுவை சிகிச்சை
   - ஆய்வக சுருக்கங்கள் (TSH, Tg, CEA, TI-RADS, BRAF), எண்கள், அலகுகள் மட்டும் ஆங்கிலத்தில் இருக்கலாம்.
   - "tamilName" இல் அந்த பரிசோதனை எதைப் பார்க்கிறது என்பதை சில எளிய சொற்களில் எழுதவும். எ.கா: Thyroglobulin -> "தைராய்டு செல்கள் ரத்தத்தில் விடும் பொருள் (Tg)", Calcitonin -> "தைராய்டில் உள்ள சிறப்பு செல்களின் அளவு (Calcitonin)".
   - தமிழ் மற்றும் ஆங்கிலம் தவிர வேறு எந்த மொழி எழுத்துக்களையும் (மலையாளம், தெலுங்கு, இந்தி) பயன்படுத்தக் கூடாது.

7. **மற்றவை:**
   - அறிக்கையில் உள்ள மதிப்புகளை மட்டுமே பயன்படுத்தவும்; இல்லாததை உருவாக்கக் கூடாது.
   - "மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்" – நோயாளி மருத்துவரிடம் படித்துக் காட்டக்கூடிய எளிய கேள்விகள்.
   - Markdown இல்லாமல், சுத்தமான JSON மட்டும் கொடுக்கவும்.
`;

/* ---------- JSON schema instruction ---------- */
const SCHEMA_HINT = `
கீழே உள்ள JSON வடிவத்தை மட்டும் பயன்படுத்தவும்:

{
  "isMedicalReport": true,
  "isThyroidCancerReport": true,
  "reportType": "இது என்ன வகை பரிசோதனை என்று எளிய தமிழில் (எ.கா: பயாப்சி முடிவு, அல்ட்ராசவுண்ட், அறுவை சிகிச்சைக்குப் பின் திசு பரிசோதனை, ரத்தப் பரிசோதனை)",
  "reportDate": "YYYY-MM-DD அல்லது காலி",
  "summary": "3-4 சிறிய, எளிய, அமைதியான தமிழ் வாக்கியங்கள்",
  "overallStatus": "normal" | "attention" | "consult",
  "cancerInfo": {
    "status": "confirmed" | "suspected" | "not_cancer" | "unclear",
    "typeName": "புற்றுநோய் வகையின் பெயர் (எ.கா: பாப்பிலரி வகை) அல்லது காலி",
    "typeExplanation": "அந்த வகை என்ன என்று எளிய தமிழில்; வகை இல்லையெனில் காலி",
    "stageOrRisk": "அறிக்கையில் உள்ள நிலை அல்லது அபாய அளவு (TNM, Bethesda, TI-RADS போன்றவை) அல்லது காலி",
    "stageExplanation": "அதன் எளிய விளக்கம்; இல்லையெனில் காலி"
  },
  "biomarkers": [
    {
      "name": "Tg",
      "tamilName": "தைராய்டு செல்கள் ரத்தத்தில் விடும் பொருள் (Tg)",
      "whatIsIt": "இந்த பரிசோதனை எதைக் காட்டுகிறது (ஒரு எளிய வாக்கியம்)",
      "value": எண் அல்லது null,
      "valueText": "அறிக்கையில் உள்ளபடி",
      "unit": "",
      "referenceRange": "",
      "status": "low" | "normal" | "high" | "unknown",
      "explanation": "இவரின் அளவு என்ன சொல்கிறது (1-2 எளிய வாக்கியங்கள்)"
    }
  ],
  "otherFindings": [
    {
      "title": "கழுத்து அல்ட்ராசவுண்ட் / பயாப்சி / திசு பரிசோதனை / ஸ்கேன் போன்ற தலைப்பு",
      "finding": "அறிக்கையில் எழுதியிருப்பதன் எளிய சுருக்கம்",
      "explanation": "அது என்ன பொருள் என்று எளிய தமிழில்",
      "needsAttention": true அல்லது false
    }
  ],
  "generalGuidance": [],
  "diet": { "recommended": [], "avoid": [], "tips": [] },
  "exercise": { "recommended": [], "avoid": [], "tips": [] },
  "doctorQuestions": [],
  "followUpWeeks": 12,
  "disclaimer": ""
}

விதிகள்: JSON keys ஆங்கிலத்தில், values எளிய தமிழில். ரத்தப் பரிசோதனை இல்லையெனில் "biomarkers" ஐ காலியாக விடவும்; ஸ்கேன் / பயாப்சி / திசு முடிவுகளை "otherFindings" இல் எழுதவும். மருத்துவர் அடுத்த பரிசோதனைக் காலம் சொல்லியிருந்தால் அதை வாரங்களில் "followUpWeeks" இல் எழுதவும்; இல்லையெனில் 12. Markdown பயன்படுத்தக் கூடாது.
`;

/* ---------- Model cache & helpers ---------- */
const models = new Map();
function getModel(modelName) {
  if (models.has(modelName)) return models.get(modelName);
  const model = getClient().getGenerativeModel({
    model: modelName,
    systemInstruction: SYSTEM,
    generationConfig: { temperature: 0.1, responseMimeType: "application/json", maxOutputTokens: 6000 },
  });
  models.set(modelName, model);
  return model;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getStatus = (e) => (e && (e.status || e.statusCode || e.response?.status)) || null;

async function callGemini(modelName, request) {
  console.log(`🤖 Calling Gemini: ${modelName}`);
  const result = await getModel(modelName).generateContent(request);
  const text = result?.response?.text?.();
  if (!text || !text.trim()) throw new Error("Gemini returned empty text.");
  console.log(`✅ Gemini response received: ${modelName}`);
  return text;
}

async function generateWithRetry(request) {
  const names = [PRIMARY_MODEL(), FALLBACK_MODEL()].filter((m, i, a) => m && a.indexOf(m) === i);
  let lastError = null;
  for (const name of names) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        return await callGemini(name, request);
      } catch (error) {
        lastError = error;
        const status = getStatus(error);
        const retryable = status === 429 || status === 503 || status >= 500 ||
          /RESOURCE_EXHAUSTED|Service Unavailable|overloaded/i.test(error.message || "");
        console.error(`⚠️ Attempt ${attempt} failed for ${name}:`, error.message);
        if (status === 404) break; // model not available -> try next model
        if (!retryable || attempt === 3) break;
        await sleep(Math.pow(2, attempt) * 1000);
      }
    }
    console.warn(`⚠️ Switching model after failures on: ${name}`);
  }
  const err = new Error(`All Gemini attempts failed. Last error: ${lastError?.message || "Unknown"}`);
  err.status = getStatus(lastError);
  throw err;
}

const parseJson = (raw) =>
  JSON.parse(raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, ""));

/* ---------- Main function ---------- */
// filePart = { text } or { inlineData: { mimeType, data } }
async function analyzeThyroidReport(filePart, userPrompt = "") {
  const WRONG_SCRIPT = /[\u0900-\u097F\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/; // Hindi/Telugu/Kannada/Malayalam
  const contents = [
    { text: SCHEMA_HINT },
    { text: userPrompt || "இந்த பரிசோதனை முடிவை மேலே உள்ள விதிகளின்படி எளிய தமிழில் விளக்கவும்." },
    filePart,
  ];

  let data;
  for (let i = 0; i < 2; i++) {
    const raw = await generateWithRetry({ contents: [{ role: "user", parts: contents }] });
    try {
      data = parseJson(raw);
    } catch (e) {
      console.error("❌ Invalid JSON from Gemini:", e.message);
      if (i === 1) throw new Error("Gemini returned invalid JSON format.");
      continue;
    }
    if (!WRONG_SCRIPT.test(raw)) break;
    console.warn("Non-Tamil script detected, retrying…");
  }
  return data;
}

/* ---------- Adapter used by routes/reports.js ---------- */
async function analyzeReport({ text, file }) {
  const part = text
    ? { text: `பரிசோதனை முடிவின் உரை:\n"""\n${text.slice(0, 20000)}\n"""` }
    : { inlineData: { mimeType: file.mimetype, data: file.buffer.toString("base64") } };

  const data = await analyzeThyroidReport(part);

  // make sure the UI never crashes on missing keys
  data.cancerInfo = { status: 'unclear', typeName: '', typeExplanation: '', stageOrRisk: '', stageExplanation: '', ...(data.cancerInfo || {}) };
  data.biomarkers = Array.isArray(data.biomarkers) ? data.biomarkers : [];
  data.otherFindings = Array.isArray(data.otherFindings) ? data.otherFindings : [];
  data.generalGuidance = data.generalGuidance || [];
  data.diet = { recommended: [], avoid: [], tips: [], ...(data.diet || {}) };
  data.exercise = { recommended: [], avoid: [], tips: [], ...(data.exercise || {}) };
  data.doctorQuestions = data.doctorQuestions || [];
  data.followUpWeeks = Math.min(Math.max(Number(data.followUpWeeks) || 12, 1), 52);
  return data;
}

module.exports = { analyzeThyroidReport, analyzeReport };