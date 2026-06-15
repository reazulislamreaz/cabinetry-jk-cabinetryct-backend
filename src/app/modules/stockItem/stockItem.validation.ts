import { z } from 'zod';
// Create StockItem Validation
const createStockItemValidation = z.object({
  body: z.object({
    name: z
      .string({
        required_error: 'Name is required',
        invalid_type_error: 'Name must be a string',
      })
      .min(1, 'Name cannot be empty')
      .max(200, 'Name cannot exceed 200 characters')
      .trim(),
  }),
});

// Update StockItem Validation
const updateStockItemValidation = z.object({
  body: z.object({
    name: z
      .string({
        invalid_type_error: 'Name must be a string',
      })
      .min(1, 'Name cannot be empty')
      .max(200, 'Name cannot exceed 200 characters')
      .trim()
      .optional(),
  }),
});

export const stockItemValidation = {
  createStockItemValidation,
  updateStockItemValidation,
};
