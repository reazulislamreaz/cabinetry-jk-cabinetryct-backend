import multer, { StorageEngine, FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { Express } from 'express';
import { Request } from 'express';

// File type configurations matching S3 service
const FILE_CONFIGS = {
  images: {
    mimeTypes: [
      'image/jpg',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/heic',
      'image/heif',
      'image/avif',
    ],
    maxSize: 50 * 1024 * 1024, // 50MB - matching S3 validation
  },
  videos: {
    mimeTypes: [
      'video/mp4',
      'video/avi',
      'video/mov',
      'video/wmv',
      'video/mkv',
      'video/webm',
    ],
    maxSize: 500 * 1024 * 1024, // 500MB
  },
  audio: {
    mimeTypes: [
      'audio/mp3',
      'audio/mpeg',
      'audio/wav',
      'audio/ogg',
      'audio/aac',
      'audio/flac',
    ],
    maxSize: 50 * 1024 * 1024, // 50MB
  },
  documents: {
    mimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'text/csv',
    ],
    maxSize: 100 * 1024 * 1024, // 100MB
  },
};

/**
 * Get all allowed MIME types from all file categories
 * @returns Array of allowed MIME types
 */
const getAllowedMimeTypes = (): string[] => {
  return Object.values(FILE_CONFIGS).flatMap((config) => config.mimeTypes);
};

/**
 * Get the maximum file size across all categories
 * @returns Maximum file size in bytes
 */
const getMaxFileSize = (): number => {
  return Math.max(
    ...Object.values(FILE_CONFIGS).map((config) => config.maxSize)
  );
};

/**
 * Get file category based on MIME type
 * @param mimeType - File MIME type
 * @returns File category name or null if not found
 */
const getFileCategory = (mimeType: string): string | null => {
  for (const [category, config] of Object.entries(FILE_CONFIGS)) {
    if (config.mimeTypes.includes(mimeType)) {
      return category;
    }
  }
  return null;
};

/**
 * Creates and configures a Multer instance for file uploads
 * @param UPLOADS_FOLDER - Destination folder for uploaded files
 * @returns Configured Multer instance
 */
export default function fileUploadHandler(UPLOADS_FOLDER: string) {
  // Ensure the upload folder exists
  if (!fs.existsSync(UPLOADS_FOLDER)) {
    try {
      fs.mkdirSync(UPLOADS_FOLDER, { recursive: true });
      console.log(`📁 Created upload directory: ${UPLOADS_FOLDER}`);
    } catch (error) {
      console.error(`❌ Failed to create upload directory: ${UPLOADS_FOLDER}`, error);
      throw new Error(`Cannot create upload directory: ${UPLOADS_FOLDER}`);
    }
  }

  // Configure multer storage
  const storage: StorageEngine = multer.diskStorage({
    destination: (req, file, cb) => {
      // Verify folder exists before each upload
      if (!fs.existsSync(UPLOADS_FOLDER)) {
        fs.mkdirSync(UPLOADS_FOLDER, { recursive: true });
      }
      cb(null, UPLOADS_FOLDER);
    },
    filename: (req, file, cb) => {
      try {
        const fileExt = path.extname(file.originalname);
        const baseName = file.originalname
          .replace(fileExt, '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-') // Replace special characters with hyphens
          .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
          .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens

        const timestamp = Date.now();
        const filename = `${baseName}-${timestamp}${fileExt}`;

        console.log(`📝 Generated filename: ${filename} (original: ${file.originalname})`);
        cb(null, filename);
      } catch (error) {
        console.error(`❌ Error generating filename for: ${file.originalname}`, error);
        cb(error as Error, '');
      }
    },
  });

  // Enhanced file filter with better error messages and logging
  const fileFilter = (
    req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback,
  ) => {
    const allowedTypes = getAllowedMimeTypes();
    const fileCategory = getFileCategory(file.mimetype);


    if (allowedTypes.includes(file.mimetype)) {
      console.log(`✅ File accepted: ${file.originalname} [${fileCategory}]`);
      cb(null, true);
    } else {
      const errorMsg = `File type '${file.mimetype}' is not allowed. Supported types: images (jpg, png, gif, webp, heic, heif, avif), videos (mp4, avi, mov, wmv, mkv, webm), audio (mp3, wav, ogg, aac, flac), documents (pdf, doc, docx, txt, csv)`;
      
      console.error(`❌ File rejected: ${file.originalname} (${file.mimetype})`);
      cb(new Error(errorMsg));
    }
  };

  // Return configured multer instance
  return multer({
    storage,
    limits: {
      fileSize: getMaxFileSize(),
      files: 20, // Maximum 20 files per request
      fieldSize: 10 * 1024 * 1024, // 10MB field size
    },
    fileFilter,
  });
}
