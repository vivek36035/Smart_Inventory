const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const purchaseRoutes = require('./routes/purchaseRoutes');
const saleRoutes = require('./routes/saleRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables from backend/.env
dotenv.config();

const app = express();

// Trust first proxy (needed for accurate rate-limiting behind Render/Railway/Nginx)
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet());

// Configure CORS (supports comma-separated CLIENT_URL origins for deployment)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Basic API rate limiting to protect against abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
  },
});
app.use('/api', apiLimiter);

// Parse incoming JSON payloads
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Phase 1 Health Check Route
app.use('/api/health', healthRoutes);

// Phase 2 Auth & Staff Management Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Phase 3 Product, Category & Inventory Routes
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);

// Phase 4 Supplier & Purchase Routes
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);

// Phase 5 Billing & Sales Routes (Cash-Only POS)
app.use('/api/sales', saleRoutes);

// Phase 6 Expense Management Routes (Admin-only)
app.use('/api/expenses', expenseRoutes);

// Phase 7 Dashboard & Reports Routes
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);

// Root welcome route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Smart Inventory & Business Management System API',
    status: 'Running',
  });
});

// Error handling middleware (must come after routes)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

startServer();
