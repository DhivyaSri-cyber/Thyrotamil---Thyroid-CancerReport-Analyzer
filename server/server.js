require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

// MongoDB-யை இணைக்க
connectDB().catch((err) => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;

// உங்கள் கணினியில் (Local) இயங்கும்போது மட்டும் app.listen செயல்படும்
// Vercel-ல் இது இயங்காது
if (!process.env.VERCEL) {
  try {
    require('./services/scheduler')();
  } catch (e) {}
  app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));
}

// Vercel-க்கு இந்த ஏற்றுமதி மிக முக்கியம்
module.exports = app;