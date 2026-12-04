# தைராய்டு மித்ரா – Thyroid Cancer Report AI (Tamil)

A MERN web app that reads a thyroid cancer report (PDF / JPG / PNG), analyses it with Gemini AI,
and explains everything **in Tamil – text and voice**. The whole UI is in Tamil.

```
Register / Login → Dashboard → Upload report → OCR → Gemini analysis → Tamil result
→ (Summary · Biomarkers · Ranges · Guidance · Diet · Exercise · Doctor questions) → MongoDB history
```

## Features
| Feature | How it is built |
|---|---|
| Tamil AI report analysis | Gemini API returns structured Tamil JSON (biomarkers, ranges, guidance) |
| Tamil voice | Web Speech API (`speechSynthesis`, `ta-IN`) – read full report or single sections |
| Diet + exercise guidance | Generated per report by Gemini, shown as separate cards |
| Smart notifications | In-app bell + browser Web Push (VAPID) via `node-cron` scheduler |
| Medical history | Every analysis stored in MongoDB Atlas, grouped date-wise, with a TSH trend chart |
| OCR | PDF text layer → `pdf-parse`; images → `Tesseract.js`; scanned PDFs / poor OCR → Gemini vision fallback |

## Project layout
```
client/   React (Vite) UI – pages, Tamil TTS (src/tts.js), push (src/push.js), service worker (public/sw.js)
server/   Express API – auth, reports, reminders, notifications, services (ocr, gemini, push, scheduler)
```

## Setup
1. **Install** (Node 18+): `npm run install:all`
2. **Configure**: copy `server/.env.example` → `server/.env` and fill in
   - `MONGODB_URI` (MongoDB Atlas → Connect → Drivers; allow your IP in Network Access)
   - `JWT_SECRET` (any long random string)
   - `GEMINI_API_KEY` (https://aistudio.google.com/app/apikey)
   - VAPID keys for push: run `npm run vapid`, paste `publicKey` / `privateKey`
3. **Run in development**: `npm run dev` → open http://localhost:5173 (API on :5000)
4. **Production**: `npm run build` then `npm start` → everything served from http://localhost:5000

## Notes
- **Tamil voice** needs a Tamil voice installed on the device (Chrome/Edge on Android and Windows usually have one). If none exists the app shows a hint.
- **Web Push** works on `localhost` or HTTPS only. On iOS it needs the site added to the Home Screen.
- Tesseract.js downloads its English language data on first use, so the server needs internet access once.
- Uploaded files are processed in memory and **not stored**; only extracted text and the analysis are saved.
- Default reminders created after each upload: diet 08:00, exercise 06:30, follow-up test after the AI-suggested number of weeks. Timezone: `APP_TIMEZONE` (default Asia/Kolkata).
- The model name is configurable (`GEMINI_MODEL`). If Google retires a model, set a current one.
- Blood-cancer reports (mentioned in the proposal) are not covered yet – the AI prompt in `server/services/gemini.js` and the guard in `routes/reports.js` are thyroid-specific. Extending is mostly a prompt change.

## API
`POST /api/auth/register|login` · `GET /api/auth/me` · `POST /api/reports` (multipart `report`) · `GET /api/reports[/:id]` · `DELETE /api/reports/:id` ·
`GET|POST|PATCH|DELETE /api/reminders` · `GET /api/notifications` · `POST /api/notifications/subscribe|unsubscribe|read-all|test`

> ⚠️ Educational tool. It does not diagnose or replace a doctor.
