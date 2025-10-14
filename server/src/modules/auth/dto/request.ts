import z from 'zod';

// OAuth2Request DTO
export const OAuth2RequestDto = z.object({
  code: z.string().min(1, { message: 'Code không được để trống' }),
  scope: z.string().optional().default(''),
  state: z.string().optional(),
});

// RefreshToken DTO
export const RefreshTokenDto = z.object({
  refreshToken: z
    .string()
    .min(1, { message: 'Refresh token không được để trống' }),
});

export type OAuth2RequestInput = z.infer<typeof OAuth2RequestDto>;
export type RefreshTokenInput = z.infer<typeof RefreshTokenDto>;
