import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

export default () => ({
  OAUTH2_CLIENT_ID: process.env.OAUTH2_CLIENT_ID || '',
  OAUTH2_CLIENT_SECRET: process.env.OAUTH2_CLIENT_SECRET || '',
  OAUTH2_REDIRECT_URI: process.env.OAUTH2_REDIRECT_URI || '',
  OAUTH2_API_URL: process.env.OAUTH2_API_URL || '',

  DATABASE_HOST: process.env.DATABASE_HOST || 'localhost',
  DATABASE_PORT: process.env.DATABASE_PORT || 5432,
  DATABASE_USERNAME: process.env.DATABASE_USERNAME || '',
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD || '',
  DATABASE_NAME: process.env.DATABASE_NAME || '',

  JWT_ACCESS_TOKEN: process.env.JWT_ACCESS_TOKEN || '',
  JWT_REFRESH_TOKEN: process.env.JWT_REFRESH_TOKEN || '',

  EMAIL_APP_PASSWORD: process.env.EMAIL_APP_PASSWORD || '',
  EMAIL_NAME_FROM: process.env.EMAIL_NAME || '',
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: process.env.REDIS_PORT || 6379,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || '',
  REDIS_URL: process.env.REDIS_URL || 'redis:6379',

  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER || '',

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',

  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT || 5000,
  URL_CLIENT: process.env.URL_CLIENT || 'http://localhost:3000',
  URL_SERVER: process.env.URL_SERVER || 'http://localhost:5000',
});
