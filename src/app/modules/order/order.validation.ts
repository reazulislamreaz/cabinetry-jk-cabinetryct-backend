import { z } from 'zod';
import mongoose from 'mongoose';

// Helper to validate MongoDB ObjectId
const objectIdValidation = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid ObjectId',
  });

// Order Item Validation Schema
const orderItemSchema = z.object({
  partsId: objectIdValidation,
  isAssemblyPrice: z.boolean().default(false),
  quantity: z
    .number({
      required_error: 'Quantity is required',
    })
    .min(1, 'Quantity must be at least 1'),
  totalPrice: z
    .number({
      required_error: 'Total price is required',
    })
    .min(0, 'Total price cannot be negative'),
});

// Shipping Address Validation Schema
const shippingAddressSchema = z.object({
  firstName: z
    .string({
      required_error: 'First name is required',
    })
    .min(1, 'First name cannot be empty')
    .trim(),
  lastName: z
    .string({
      required_error: 'Last name is required',
    })
    .min(1, 'Last name cannot be empty')
    .trim(),
  companyName: z.string().trim().optional(),
  phoneNumber: z
    .string({
      required_error: 'Phone number is required',
    })
    .min(10, 'Phone number must be at least 10 digits')
    .trim(),
  address: z
    .string({
      required_error: 'Address is required',
    })
    .min(1, 'Address cannot be empty')
    .trim(),
  addressLine2: z.string().trim().optional(),
  email: z
    .string({
      required_error: 'Email is required',
    })
    .email('Invalid email format')
    .trim(),
  country: z
    .string({
      required_error: 'Country is required',
    })
    .min(1, 'Country cannot be empty')
    .trim(),
  city: z
    .string({
      required_error: 'City is required',
    })
    .min(1, 'City cannot be empty')
    .trim(),
  state: z
    .string({
      required_error: 'State is required',
    })
    .min(1, 'State cannot be empty')
    .trim(),
  zipCode: z
    .string({
      required_error: 'Zip code is required',
    })
    .min(4, 'Zip code must be at least 4 characters')
    .trim(),
});

// Create Order Validation
const createOrderValidation = z.object({
  body: z.object({
    items: z.array(orderItemSchema).min(1, 'Order must have at least one item'),
    subtotal: z
      .number({
        required_error: 'Subtotal is required',
        invalid_type_error: 'Subtotal must be a number',
      })
      .min(0, 'Subtotal cannot be negative'),
    totalPrice: z
      .number({
        required_error: 'Total price is required',
        invalid_type_error: 'Total price must be a number',
      })
      .min(0, 'Total price cannot be negative'),
    shippingAddress: shippingAddressSchema.optional(),
    notes: z.string().trim().optional(),
  }),
});

// Update Order Validation
const updateOrderValidation = z.object({
  body: z.object({
    items: z.array(orderItemSchema).min(1).optional(),
    subtotal: z.number().min(0).optional(),
    shippingCost: z.number().min(0).optional(),
    tax: z.number().min(0).optional(),
    totalPrice: z.number().min(0).optional(),
    shippingAddress: shippingAddressSchema.optional(),
    status: z
      .enum([
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
      ])
      .optional(),
    notes: z.string().trim().optional(),
  }),
});

// Update Order Status Validation
const updateOrderStatusValidation = z.object({
  body: z.object({
    status: z.enum([
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
    ]),
  }),
});
const sendPaymentLinkValidation = z.object({
  body: z.object({
    orderId: z
      .string({
        required_error: 'Order ID is required',
        invalid_type_error: 'Order ID must be a string',
      })
      .trim(),
    payableAmount: z
      .number({
        required_error: 'Payable amount is required',
        invalid_type_error: 'Payable amount must be a number',
      })
      .min(0),
    paymentLink: z
      .string({
        required_error: 'Payment link is required',
        invalid_type_error: 'Payment link must be a string',
      })
      .trim(),
  }),
});

export const orderValidation = {
  createOrderValidation,
  updateOrderValidation,
  updateOrderStatusValidation,
  sendPaymentLinkValidation,
};
