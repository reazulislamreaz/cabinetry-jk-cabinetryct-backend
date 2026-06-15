import { z } from 'zod';

// Create or Update Settings Validation
const createOrUpdateSettingsValidation = z.object({
  body: z.object({
    type: z.enum(['aboutUs', 'privacyPolicy', 'termsConditions'], {
      required_error: 'Settings type is required',
      invalid_type_error:
        'Type must be one of: aboutUs, privacyPolicy, termsConditions',
    }),
    content: z
      .string({
        required_error: 'Content is required',
        invalid_type_error: 'Content must be a string',
      })
      .min(1, 'Content cannot be empty'),
  }),
});

export const settingsValidation = {
  createOrUpdateSettingsValidation,
};
