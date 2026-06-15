import { z } from 'zod';
// Create StockItemTitle Validation
const createStockItemTitleValidation = z.object({
  body: z.object({
    title: z
      .string({
        required_error: 'Title is required',
        invalid_type_error: 'Title must be a string',
      })
      .min(1, 'Title cannot be empty')
      .max(200, 'Title cannot exceed 200 characters')
      .trim(),
    stockItemId: z.string({ required_error: 'stockItemId is required' }),
  }),
});

// Update StockItemTitle Validation
const updateStockItemTitleValidation = z.object({
  body: z.object({
    title: z
      .string({
        invalid_type_error: 'Title must be a string',
      })
      .min(1, 'Title cannot be empty')
      .max(200, 'Title cannot exceed 200 characters')
      .trim()
      .optional(),
  }),
});

export const stockItemTitleValidation = {
  createStockItemTitleValidation,
  updateStockItemTitleValidation,
};
