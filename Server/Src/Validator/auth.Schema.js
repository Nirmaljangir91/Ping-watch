const { z } = require('zod');

const registerSchema = z.object({

name: z.string().trim().min(2, 'Name is too short').max(80),

email: z.string().trim().toLowerCase().email('Enter a valid email'),

password: z.string().min(8, 'Min 8 characters').max(72),

}).strict();

const loginSchema = z.object({


email: z.string().trim().toLowerCase().email('Enter a valid email'),

password: z.string().min(1, 'Password is required'),

}).strict();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80).optional(),
  avatar: z
    .string()
    .max(220000, 'Profile image is too large')
    .refine(
      (val) => /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(val),
      'Avatar must be a PNG, JPEG, or WebP image'
    )
    .nullable()
    .optional(),
  timezone: z.string().trim().min(2).max(80).optional(),
  dateFormat: z.enum(['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY']).optional(),
  language: z.enum(['en-US', 'de-DE', 'ja-JP', 'fr-FR']).optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided to update'
);

module.exports = { registerSchema, loginSchema, updateProfileSchema };