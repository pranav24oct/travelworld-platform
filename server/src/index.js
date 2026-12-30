const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const Destination = require('./models/Destination');
const seedDatabase = require('./data/seed');

const authRoutes = require('./routes/authRoutes');
const destinationRoutes = require('./routes/destinationRoutes');
const packageRoutes = require('./routes/packageRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const plannerRoutes = require('./routes/plannerRoutes');
const groupRoutes = require('./routes/groupRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const discoveryRoutes = require('./routes/discoveryRoutes');
const adminRoutes = require('./routes/adminRoutes');
const liveRoutes = require('./routes/liveRoutes');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again shortly.' },
});
app.use('/api', apiLimiter);

app.get('/', (_req, res) => {
  res.json({
    service: 'TravelWorld API',
    status: 'ok',
    frontendUrl: config.clientUrl,
    healthUrl: '/api/health',
    message: 'This is the backend REST API. Open http://localhost:5173 in your browser to view the TravelWorld website.',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TravelWorld API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/planner', plannerRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/search', discoveryRoutes);
app.use('/api/live', liveRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  await connectDB();

  // Auto-seed if database is freshly initialized (empty destinations collection)
  const destCount = await Destination.countDocuments();
  if (destCount === 0) {
    console.log('[Server] Empty database detected — running initial seed...');
    await seedDatabase({ closeOnDone: false });
  }

  app.listen(config.port, () => {
    console.log(`[Server] TravelWorld API running on http://localhost:${config.port}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Server] Startup failed:', err.message);
    process.exit(1);
  });
}

module.exports = app;
