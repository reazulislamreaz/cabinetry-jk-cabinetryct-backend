import { z } from 'zod';
import mongoose from 'mongoose';

// Helper to validate MongoDB ObjectId
const objectIdValidation = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid ObjectId',
  });
// Create Parts Validation
const createPartsValidation = z.object({
  body: z.object({
    title: z
      .string({
        required_error: 'Title is required',
        invalid_type_error: 'Title must be a string',
      })
      .min(1, 'Title cannot be empty')
      .max(200, 'Title cannot exceed 200 characters')
      .trim(),
    code: z
      .string({
        required_error: 'Code is required',
        invalid_type_error: 'Code must be a string',
      })
      .min(1, 'Code cannot be empty')
      .max(50, 'Code cannot exceed 50 characters')
      .trim(),
    description: z
      .string({
        required_error: 'Description is required',
        invalid_type_error: 'Description must be a string',
      })
      .min(1, 'Description cannot be empty')
      .max(1000, 'Description cannot exceed 1000 characters')
      .trim(),
    images: z.array(z.string()).optional().default([]),
    mainImage: z
      .string()
      .url('Main image URL must be a valid URL')
      .or(z.string().startsWith('/', 'Main image URL must be a valid path'))
      .optional(),
    stockItemId: objectIdValidation,
    stockItemTitleId: objectIdValidation,
    price: z.string({
      required_error: 'Price is required',
      invalid_type_error: 'Price must be a string',
    }).optional(),
    assemblyPrice: z.string({
      required_error: 'Assembly price is required',
      invalid_type_error: 'Assembly price must be a string',
    }).optional(),
  }),
});

// Update Parts Validation
const updatePartsValidation = z.object({
  body: z.object({
    title: z
      .string({
        invalid_type_error: 'Title must be a string',
      })
      .min(1, 'Title cannot be empty')
      .max(200, 'Title cannot exceed 200 characters')
      .trim()
      .optional(),
    code: z
      .string({
        invalid_type_error: 'Code must be a string',
      })
      .min(1, 'Code cannot be empty')
      .max(50, 'Code cannot exceed 50 characters')
      .trim()
      .optional(),
    description: z
      .string({
        invalid_type_error: 'Description must be a string',
      })
      .min(1, 'Description cannot be empty')
      .max(1000, 'Description cannot exceed 1000 characters')
      .trim()
      .optional(),
    images: z.array(z.string()).optional(),
    mainImage: z
      .string()
      .url('Main image URL must be a valid URL')
      .or(z.string().startsWith('/', 'Main image URL must be a valid path'))
      .optional(),
    stockItemId: objectIdValidation.optional(),
    stockItemTitleId: objectIdValidation.optional(),
    price: z.string().optional(),
    assemblyPrice: z.string().optional(),
  }),
});


export const partsValidation = {
  createPartsValidation,
  updatePartsValidation,
};
