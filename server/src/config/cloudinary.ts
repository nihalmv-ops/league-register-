import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { config } from './env';
import { logger } from '../utils/logger';

// Configure Cloudinary if credentials are provided
if (config.cloudinary.isConfigured) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
  logger.info('☁️ Cloudinary configured successfully for media uploads');
} else {
  logger.warn('☁️ Cloudinary credentials not provided in .env; using secure local disk uploads (/uploads/players)');
}

export interface UploadResult {
  url: string;
  publicId?: string;
  storage: 'cloudinary' | 'local';
}

/**
 * Shared image buffer upload helper (Cloudinary CDN with secure local disk fallback)
 */
async function uploadImageBuffer(
  fileBuffer: Buffer,
  originalFilename: string,
  mimetype: string,
  subFolder: 'players' | 'teams',
  filePrefix: string
): Promise<UploadResult> {
  if (config.cloudinary.isConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `football_league/${subFolder}`,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png'],
          transformation: [
            { width: 800, height: 800, crop: 'limit' },
            { quality: 'auto:good' },
          ],
        },
        (error, result) => {
          if (error || !result) {
            logger.error('Cloudinary upload error:', error);
            reject(new Error(error?.message || `Failed to upload ${filePrefix} image to Cloudinary`));
          } else {
            logger.info(`Image uploaded to Cloudinary (${subFolder}): ${result.secure_url}`);
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              storage: 'cloudinary',
            });
          }
        }
      );

      uploadStream.end(fileBuffer);
    });
  }

  try {
    const targetDir = path.join(config.uploadDir, subFolder);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const ext =
      path.extname(originalFilename).toLowerCase() || (mimetype === 'image/png' ? '.png' : '.jpg');
    const randomHash = crypto.randomBytes(8).toString('hex');
    const safeFilename = `${filePrefix}_${Date.now()}_${randomHash}${ext}`;
    const destinationPath = path.join(targetDir, safeFilename);

    fs.writeFileSync(destinationPath, fileBuffer);
    const publicUrl = `/uploads/${subFolder}/${safeFilename}`;

    logger.info(`Photo saved locally to ${destinationPath} -> ${publicUrl}`);
    return {
      url: publicUrl,
      publicId: safeFilename,
      storage: 'local',
    };
  } catch (err: any) {
    logger.error('Failed to write image locally:', err);
    throw new Error(`Failed to save image locally: ${err?.message || err}`);
  }
}

export function uploadPlayerPhoto(
  fileBuffer: Buffer,
  originalFilename: string,
  mimetype: string
): Promise<UploadResult> {
  return uploadImageBuffer(fileBuffer, originalFilename, mimetype, 'players', 'player');
}

export function uploadTeamLogo(
  fileBuffer: Buffer,
  originalFilename: string,
  mimetype: string
): Promise<UploadResult> {
  return uploadImageBuffer(fileBuffer, originalFilename, mimetype, 'teams', 'team');
}
