require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    try {
      require('./services/scheduler')();
    } catch (e) {}
    app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('❌ Startup failed:', e.message);
    process.exit(1);
  });
