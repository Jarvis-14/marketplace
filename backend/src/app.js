// Builds the Express app but does NOT start listening.
// WHY split app.js and server.js: tests (Supertest) can import the app and call it
// directly without opening a network port.
const express = require('express');
const cors = require('cors');
const { config } = require('./config/env');
const { health } = require('./controllers/healthController');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: config.corsOrigin })); // only our frontend's origin may call us from a browser
app.use(express.json({ limit: '100kb' }));    // parse JSON bodies; cap the size to avoid abuse

app.get('/health', health);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Order matters: these two must come AFTER all routes.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
