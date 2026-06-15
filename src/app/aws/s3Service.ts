/* eslint-disable @typescript-eslint/no-explicit-any */
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import colors from 'colors';
import { config } from '../config';
import { s3Client } from './awsConfig';
import { errorLogger, logger } from '../../logger';
import { Express } from 'express';

const FILE_LIMITS = {
  images: {
    extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'avif'],
    maxSize: 50 * 1024 * 1024, // 50MB
  },
  documents: {
    extensions: ['pdf', 'doc', 'docx', 'txt', 'csv'],
    maxSize: 100 * 1024 * 1024, // 100MB
  },
  videos: {
    extensions: ['mp4', 'avi', 'mov', 'wmv', 'mkv', 'webm'],
    maxSize: 500 * 1024 * 1024, // 500MB
  },
  audio: {
    extensions: ['mp3', 'wav', 'ogg', 'aac', 'flac', 'mpeg'],
    maxSize: 50 * 1024 * 1024, // 50MB
  },
};

const validateFile = (file: Express.Multer.File) => {
  const fileExtension = path.extname(file.originalname).toLowerCase().slice(1);

  let fileCategory: string | null = null;
  let maxSize = 0;

  for (const [category, limits] of Object.entries(FILE_LIMITS)) {
    if (limits.extensions.includes(fileExtension)) {
      fileCategory = category;
      maxSize = limits.maxSize;
      break;
    }
  }

  if (!fileCategory) {
    throw new Error(`Unsupported file type: ${fileExtension}`);
  }

  if (file.size > maxSize) {
    throw new Error(
      `File size exceeds ${
        maxSize / (1024 * 1024)
      }MB limit for ${fileCategory}`,
    );
  }

  return { fileCategory, fileExtension };
};

const cleanupLocalFiles = async (filePaths: string[]) => {
  for (const filePath of filePaths) {
    try {
      // Check if file exists before trying to delete
      await fs.access(filePath);

      // Add a small delay to ensure file handles are released
      await new Promise((resolve) => setTimeout(resolve, 100));

      await fs.unlink(filePath);
      logger.info(colors.green(`🗑️  Cleaned up local file: ${filePath}`));
    } catch (err: any) {
      // Only log if error is not "file not found"
      if (err.code !== 'ENOENT') {
        logger.warn(
          colors.yellow(
            `⚠️  Failed to delete temp file ${filePath}: ${err.message}`,
          ),
        );
      }
    }
  }
};

const uploadSingleFileToS3 = async (
  file: Express.Multer.File,
  uploadsFolder: string,
  customFileName?: string,
): Promise<string> => {
  // eslint-disable-next-line no-undef
  let fileBuffer: Buffer | null = null;

  try {
    // Validate file
    const { fileExtension } = validateFile(file);

    // Read file into buffer
    const filePath = file.path || path.join(uploadsFolder, file.filename);
    fileBuffer = await fs.readFile(filePath);

    // Generate unique filename
    const finalFileName = customFileName || `${uuidv4()}.${fileExtension}`;
    const key = `${uploadsFolder}/${finalFileName}`;

    logger.info(colors.blue(`📤 Uploading file to S3: ${file.originalname}`));

    // Prepare metadata
    const metadata: Record<string, string> = {
      originalName: file.originalname,
      uploadedAt: new Date().toISOString(),
      fileSize: file.size.toString(),
    };

    // Upload to S3
    const command = new PutObjectCommand({
      Bucket: config.aws.bucketName,
      Key: key,
      Body: fileBuffer,
      ContentType: file.mimetype,
      Metadata: metadata,
    });

    await s3Client.send(command);

    // Construct file URL
    const fileUrl = `https://${config.aws.bucketName}.s3.${config.aws.region}.amazonaws.com/${key}`;

    logger.info(
      colors.green(
        `✅ File uploaded successfully (${(file.size / 1024 / 1024).toFixed(
          2,
        )}MB): ${fileUrl}`,
      ),
    );

    return fileUrl;
  } catch (error) {
    errorLogger.error('File upload failed', {
      error,
      fileName: file.originalname,
      fileSize: file.size,
    });

    console.log('Error', error);
    throw new Error(
      `File upload failed for ${file.originalname}: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    );
  } finally {
    // Clean up temp file after upload (success or failure)
    if (file.path) {
      await cleanupLocalFiles([file.path]);
    }

    // Clear buffer from memory
    fileBuffer = null;
  }
};

const uploadFilesToS3 = async (
  files: Express.Multer.File[],
  uploadsFolder: string,
): Promise<string[]> => {
  if (!files || files.length === 0) {
    throw new Error('No files provided');
  }

  logger.info(
    colors.blue(`📤 Starting upload of ${files.length} files to S3...`),
  );

  const uploadedFiles: string[] = [];
  const errors: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    logger.info(
      colors.cyan(
        `📤 Processing file ${i + 1}/${files.length}: ${file.originalname}`,
      ),
    );

    try {
      const fileUrl = await uploadSingleFileToS3(file, uploadsFolder);
      uploadedFiles.push(fileUrl);

      logger.info(
        colors.green(
          `✅ Uploaded (${i + 1}/${files.length}): ${file.originalname}`,
        ),
      );
    } catch (fileError) {
      const errorMessage = `Failed to upload ${file.originalname}: ${
        fileError instanceof Error ? fileError.message : 'Unknown error'
      }`;

      errors.push(errorMessage);
      errorLogger.error(errorMessage, { error: fileError });
    }
  }

  if (uploadedFiles.length === 0) {
    throw new Error(
      `No files uploaded successfully. Errors: ${errors.join(', ')}`,
    );
  }

  if (errors.length > 0) {
    logger.warn(
      colors.yellow(
        `⚠️  ${errors.length} file(s) failed to upload: ${errors.join(', ')}`,
      ),
    );
  }

  logger.info(
    colors.green(
      `🎉 ${uploadedFiles.length}/${files.length} files uploaded successfully!`,
    ),
  );

  return uploadedFiles;
};

const deleteFileFromS3 = async (fileUrl: string): Promise<void> => {
  try {
    const url = new URL(fileUrl);
    const key = url.pathname.slice(1); // Remove leading '/'

    logger.info(colors.blue(`🗑️  Deleting file from S3: ${key}`));

    const command = new DeleteObjectCommand({
      Bucket: config.aws.bucketName,
      Key: key,
    });

    await s3Client.send(command);
    logger.info(colors.green(`✅ File deleted successfully from S3: ${key}`));
  } catch (error) {
    errorLogger.error('Failed to delete file from S3', { error, fileUrl });
    throw new Error(
      `Failed to delete file from S3: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    );
  }
};

const deleteMultipleFilesFromS3 = async (fileUrls: string[]): Promise<void> => {
  if (!fileUrls || fileUrls.length === 0) {
    return;
  }

  logger.info(colors.blue(`🗑️  Deleting ${fileUrls.length} files from S3...`));

  const results = await Promise.allSettled(
    fileUrls.map((url) => deleteFileFromS3(url)),
  );

  const failed = results.filter((r) => r.status === 'rejected');

  if (failed.length > 0) {
    logger.warn(
      colors.yellow(`⚠️  ${failed.length} file(s) failed to delete from S3`),
    );
  }

  logger.info(
    colors.green(
      `✅ Batch delete completed: ${results.length - failed.length}/${
        results.length
      } successful`,
    ),
  );
};

export const s3Services = {
  uploadFilesToS3,
  uploadSingleFileToS3,
  deleteFileFromS3,
  deleteMultipleFilesFromS3,
};
