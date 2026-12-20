import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/civicsense',
  jwtSecret: process.env.JWT_SECRET || 'civicsense_dev_secret_key_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  aiApiUrl: process.env.AI_API_URL || '',
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || '',
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@civicsense.gov',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
  seedOfficerPassword: process.env.SEED_OFFICER_PASSWORD || 'Officer@123',
};
