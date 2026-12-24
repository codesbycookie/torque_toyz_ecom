import dotenv from 'dotenv';

dotenv.config();

type ENVTYPE = {
  NODE_ENV: string;
  DEBUG: string;
  PORT: number | string;
  MONGO_URI: string | undefined;
  CLIENT_URL: string;
  CLOUDINARY_CLOUD_NAME: string | undefined;
  CLOUDINARY_API_KEY: string | undefined;
  CLOUDINARY_API_SECRET: string | undefined;
  CLOUDREVE_WEBDAV_URL: string | undefined;
  CLOUDREVE_USERNAME: string | undefined;
  CLOUDREVE_PASSWORD: string | undefined;
  CLOUDREVE_PUBLIC_URL: string | undefined;
  PUBLIC_API_URL: string | undefined;
  EMAILJS_SERVICE_ID: string | undefined;
  EMAILJS_TEMPLATE_ID: string | undefined;
  EMAILJS_PUBLIC_KEY: string | undefined;
  EMAILJS_PRIVATE_KEY: string | undefined;
};

export const ENV: ENVTYPE = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  DEBUG: process.env.DEBUG || 'false',
  PORT: process.env.PORT || 3000,
  MONGO_URI: process.env.MONGO_URI,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  CLOUDREVE_WEBDAV_URL: process.env.CLOUDREVE_WEBDAV_URL,
  CLOUDREVE_USERNAME: process.env.CLOUDREVE_USERNAME,
  CLOUDREVE_PASSWORD: process.env.CLOUDREVE_PASSWORD,
  CLOUDREVE_PUBLIC_URL: process.env.CLOUDREVE_PUBLIC_URL,
  PUBLIC_API_URL: process.env.PUBLIC_API_URL,
  EMAILJS_SERVICE_ID: process.env.EMAILJS_SERVICE_ID || 'service_6c4rj3o',
  EMAILJS_TEMPLATE_ID: process.env.EMAILJS_TEMPLATE_ID || '',
  EMAILJS_PUBLIC_KEY: process.env.EMAILJS_PUBLIC_KEY || 'uYySZeyRILTzH3PM7',
  EMAILJS_PRIVATE_KEY: process.env.EMAILJS_PRIVATE_KEY || '',
};

export const ENVCONFIG = {
  prod: ENV.NODE_ENV === 'production',
  debug: ENV.DEBUG === 'true',
};
