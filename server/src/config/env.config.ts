import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

export default () => ({
  OAUTH2_CLIENT_ID: process.env.OAUTH2_CLIENT_ID || '',
  OAUTH2_CLIENT_SECRET: process.env.OAUTH2_CLIENT_SECRET || '',
  OAUTH2_REDIRECT_URI: process.env.OAUTH2_REDIRECT_URI || '',
  OAUTH2_API_URL: process.env.OAUTH2_API_URL || '',

  JWT_ACCESS_TOKEN: process.env.JWT_ACCESS_KEY || '',
  JWT_REFRESH_TOKEN: process.env.JWT_REFRESH_KEY || '',
});
