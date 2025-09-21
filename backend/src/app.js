import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import { mainRoutes } from './routes/main.routes.js';
import cookieParser from 'cookie-parser';

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors({
  // origin: process.env.FRONTEND_URL || 'http://localhost:3000' || 'http://10.50.253.109:5173',
  origin: 'https://10.50.253.109:5173',
  credentials: true
}));

app.use(cookieParser())
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running successfully',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api/teacher', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api', mainRoutes);

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler (must be last)
app.use(errorHandler);

export default app;