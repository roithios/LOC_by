const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const env = require('./config/env');
const authRoutes = require('./routes/auth.routes');
const concessionRoutes = require('./routes/concession.routes');
const submeterRoutes = require('./routes/submeter.routes');
const readingRoutes = require('./routes/reading.routes');
const invoiceRoutes = require('./routes/invoice.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const userRoutes = require('./routes/user.routes');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.corsOrigin.split(',').map((origin) => origin.trim()), credentials: false }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.join(env.storageRoot, 'uploads')));
app.use('/receipts', express.static(path.join(env.storageRoot, 'receipts')));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'ceet-connect-api' }));
app.use('/api/auth', authRoutes);
app.use('/api/concessions', concessionRoutes);
app.use('/api/sous-compteurs', submeterRoutes);
app.use('/api/releves', readingRoutes);
app.use('/api/factures', invoiceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
