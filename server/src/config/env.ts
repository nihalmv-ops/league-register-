import dotenv from 'dotenv';
import path from 'path';

// Load .env from server directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseAllowedOrigins = (): string[] => {
  const configured = new Set<string>();

  const envOrigins = [
    process.env.CLIENT_URL,
    process.env.ADMIN_URL,
    process.env.MANAGER_URL,
    process.env.PLAYER_REGISTRATION_URL,
    process.env.PUBLIC_SITE_URL,
  ];

  envOrigins.forEach((origin) => {
    if (origin && origin.trim()) {
      configured.add(origin.trim().replace(/\/+$/, ''));
    }
  });

  if (process.env.ALLOWED_ORIGINS) {
    process.env.ALLOWED_ORIGINS.split(',').forEach((origin) => {
      const cleaned = origin.trim().replace(/\/+$/, '');
      if (cleaned) configured.add(cleaned);
    });
  }

  // Include local dev origins in non-production environments
  if ((process.env.NODE_ENV || 'development') !== 'production') {
    [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
    ].forEach((localOrigin) => configured.add(localOrigin));
  }

  return Array.from(configured);
};

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/football_league',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  adminUrl: process.env.ADMIN_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  managerUrl: process.env.MANAGER_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  playerRegistrationUrl: process.env.PLAYER_REGISTRATION_URL || 'http://localhost:5174',
  allowedOrigins: parseAllowedOrigins(),
  logLevel: process.env.LOG_LEVEL || 'info',

  // Authentication
  jwtSecret: process.env.JWT_SECRET || 'fallback_secret_key_football_league_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // Admin Initial Credentials
  adminEmail: process.env.ADMIN_EMAIL || 'admin@football.league',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@123456',
  adminName: process.env.ADMIN_NAME || 'League Commissioner',

  // Cloudinary Storage
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    isConfigured: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    ),
  },

  // Local uploads fallback
  uploadDir: path.resolve(__dirname, '../../uploads'),
};

if (
  config.nodeEnv === 'production' &&
  config.jwtSecret === 'fallback_secret_key_football_league_2026'
) {
  console.warn(
    '⚠️ [SECURITY WARNING] Using default JWT_SECRET in production. Set a strong JWT_SECRET environment variable.'
  );
}
