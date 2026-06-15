import { z } from 'zod';

const createCollectionValidationSchema = z.object({
  body: z.object({
    code: z
      .string({
        required_error: 'Code is required',
        invalid_type_error: 'Code must be a string',
      })
      .min(1, 'Code cannot be empty')
      .max(50, 'Code cannot exceed 50 characters')
      .trim(),
    color: z
      .string({
        required_error: 'Color is required',
        invalid_type_error: 'Color must be a string',
      })
      .min(1, 'Color cannot be empty')
      .max(50, 'Color cannot exceed 50 characters')
      .trim(),
    description: z
      .string({
        required_error: 'Description is required',
        invalid_type_error: 'Description must be a string',
      })
      .min(10, 'Description must be at least 10 characters')
      .trim(),
    images: z
      .array(
        z
          .string()
          .url('Each image URL must be a valid URL')
          .or(
            z.string().startsWith('/', 'Each image URL must be a valid path'),
          ),
      )
      .max(10, 'Cannot upload more than 10 images')
      .optional(),
    mainImage: z
      .string()
      .url('Main image URL must be a valid URL')
      .or(z.string().startsWith('/', 'Main image URL must be a valid path'))
      .optional(),
  }),
});

const updateCollectionValidationSchema = z.object({
  body: z.object({
    code: z
      .string({
        invalid_type_error: 'Code must be a string',
      })
      .min(1, 'Code cannot be empty')
      .max(50, 'Code cannot exceed 50 characters')
      .trim()
      .optional(),
    color: z
      .string({
        invalid_type_error: 'Color must be a string',
      })
      .min(1, 'Color cannot be empty')
      .max(50, 'Color cannot exceed 50 characters')
      .trim()
      .optional(),
    description: z
      .string({
        invalid_type_error: 'Description must be a string',
      })
      .min(10, 'Description must be at least 10 characters')
      .trim()
      .optional(),
    images: z
      .array(
        z
          .string()
          .url('Each image URL must be a valid URL')
          .or(
            z.string().startsWith('/', 'Each image URL must be a valid path'),
          ),
      )
      .max(10, 'Cannot upload more than 10 images')
      .optional(),
    mainImage: z
      .string()
      .url('Main image URL must be a valid URL')
      .or(z.string().startsWith('/', 'Main image URL must be a valid path'))
      .optional(),
  }),
});

export const CollectionValidation = {
  createCollectionValidationSchema,
  updateCollectionValidationSchema,
};
