/**
 * Farm2Home Backend Server
 * Main entry point for the Express application
 */

import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import 'dotenv/config';

// Import routes
import authRoutes from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import otpRoutes from './routes/otp.js';
import addressesRoutes from './routes/addresses.js';
import farmerRoutes from './routes/farmer.js';
import adminRoutes from './routes/admin.js';
import publicFarmersRoutes from './routes/publicFarmers.js';
import publicProductsRoutes from './routes/publicProducts.js';
import wishlistRoutes from './routes/wishlist.js';
import cartRoutes from './routes/cart.js';

// Import services
import { initializeEmailService } from './config/email.js';

// Initialize Express app
const app: Express = express();
const PORT = process.env.PORT || 5000;

// ============================================
// MIDDLEWARE
// ============================================

// CORS configuration
const corsOptions = {
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:8080',
    'http://localhost:8081',
    'http://localhost:8082',
    'http://localhost:3000',
    process.env.FRONTEND_URL || '',
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));

// Parse JSON bodies
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging (development)
if (process.env.NODE_ENV !== 'production') {
  app.use((req: Request, res: Response, next: NextFunction) => {
    console.log(`${new Date().toISOString()} | ${req.method} ${req.path}`);
    next();
  });
}

// ============================================
// ROUTES
// ============================================

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Farm2Home API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/addresses', addressesRoutes);
app.use('/api/farmer', farmerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/farmers', publicFarmersRoutes);
app.use('/api/products', publicProductsRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/cart', cartRoutes);

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Farm2Home API',
    documentation: '/api/docs',
    endpoints: {
      auth: {
        signup: 'POST /api/auth/signup',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me',
        updateProfile: 'PUT /api/auth/profile',
        changePassword: 'POST /api/auth/change-password',
        forgotPassword: 'POST /api/auth/forgot-password',
        logout: 'POST /api/auth/logout',
        checkEmail: 'POST /api/auth/check-email',
        checkPhone: 'POST /api/auth/check-phone',
      },
      otp: {
        signupSend: 'POST /api/otp/signup/send',
        signupVerify: 'POST /api/otp/signup/verify',
        loginSend: 'POST /api/otp/login/send',
        loginVerify: 'POST /api/otp/login/verify',
        forgotPasswordSend: 'POST /api/otp/forgot-password/send',
        forgotPasswordVerify: 'POST /api/otp/forgot-password/verify',
        forgotPasswordReset: 'POST /api/otp/forgot-password/reset',
        resend: 'POST /api/otp/resend',
        status: 'GET /api/otp/status/:email/:purpose',
      },
      upload: {
        profileImage: 'POST /api/upload/profile-image',
        getProfileImage: 'GET /api/upload/profile-image',
        deleteProfileImage: 'DELETE /api/upload/profile-image',
      },
      addresses: {
        getAll: 'GET /api/addresses',
        getById: 'GET /api/addresses/:id',
        create: 'POST /api/addresses',
        update: 'PUT /api/addresses/:id',
        setDefault: 'PUT /api/addresses/:id/default',
        delete: 'DELETE /api/addresses/:id',
      },
      farmer: {
        onboard: 'POST /api/farmer/onboard',
        profile: 'GET /api/farmer/profile',
        updateProfile: 'PUT /api/farmer/profile',
        dashboard: 'GET /api/farmer/dashboard',
        products: 'GET /api/farmer/products',
        createProduct: 'POST /api/farmer/products',
        updateProduct: 'PUT /api/farmer/products/:id',
        deleteProduct: 'DELETE /api/farmer/products/:id',
        orders: 'GET /api/farmer/orders',
        updateOrderStatus: 'PUT /api/farmer/orders/:id/status',
      },
      admin: {
        dashboard: 'GET /api/admin/dashboard',
        users: 'GET /api/admin/users',
        userById: 'GET /api/admin/users/:id',
        updateUserRole: 'PUT /api/admin/users/:id/role',
        updateUserStatus: 'PUT /api/admin/users/:id/status',
        farmers: 'GET /api/admin/farmers',
        verifyFarmer: 'PUT /api/admin/farmers/:id/verify',
        farmerStatus: 'PUT /api/admin/farmers/:id/status',
        products: 'GET /api/admin/products',
        productStatus: 'PUT /api/admin/products/:id/status',
        productFeatured: 'PUT /api/admin/products/:id/featured',
        deleteProduct: 'DELETE /api/admin/products/:id',
        orders: 'GET /api/admin/orders',
        orderById: 'GET /api/admin/orders/:id',
        orderStatus: 'PUT /api/admin/orders/:id/status',
        categories: 'GET /api/admin/categories',
        createCategory: 'POST /api/admin/categories',
        updateCategory: 'PUT /api/admin/categories/:id',
        deleteCategory: 'DELETE /api/admin/categories/:id',
      },
    },
  });
});

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Global error handler
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Global Error Handler:', error);

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { error: error.message }),
  });
});

// ============================================
// START SERVER
// ============================================

// Initialize email service
try {
  initializeEmailService();
} catch (error) {
  console.warn('⚠️ Email service initialization failed. OTP features may not work.');
}

app.listen(PORT, () => {
  console.log('==========================================');
  console.log('🌱 Farm2Home Backend Server');
  console.log('==========================================');
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`📧 Email OTP: ${process.env.SMTP_USER ? 'Configured' : 'Not configured'}`);
  console.log('==========================================');
});

export default app;
