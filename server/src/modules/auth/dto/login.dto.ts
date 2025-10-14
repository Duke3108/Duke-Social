import z from 'zod';

export const RegisterDto = z.object({
  email: z.string().email({ message: 'Email không hợp lệ' }),
  password: z
    .string()
    .min(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
    .max(100)
    .refine(
      (val) => {
        const hasNumber = /\d/;
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/;
        return hasNumber.test(val) && hasSpecialChar.test(val);
      },
      { message: 'Mật khẩu phải chứa ít nhất một số và một ký tự đặc biệt' },
    ),
  fullname: z
    .string()
    .min(2, { message: 'Họ tên phải có ít nhất 2 ký tự' })
    .max(100),
  phone: z
    .string()
    .min(10, { message: 'Số điện thoại không hợp lệ' })
    .max(12, { message: 'Số điện thoại không hợp lệ' }),
  username: z
    .string()
    .min(2, { message: 'Tên người dùng phải có ít nhất 2 ký tự' })
    .max(100),
});

export const LoginDto = z.object({
  email: z.string().email({ message: 'Email không hợp lệ' }),
  password: z.string().min(1, { message: 'Mật khẩu là bắt buộc' }),
});

export const ResetPasswordDto = z.object({
  token: z.string().min(1, { message: 'Token là bắt buộc' }),
  newPassword: z
    .string()
    .min(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
    .max(100),
});

export const VerifyPhoneDto = z.object({
  phone: z.string().min(10, { message: 'Số điện thoại không hợp lệ' }),
  otp: z.string().min(4, { message: 'OTP không hợp lệ' }),
});

export type RegisterInput = z.infer<typeof RegisterDto>;
export type LoginDtoInput = z.infer<typeof LoginDto>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordDto>;
export type VerifyPhoneInput = z.infer<typeof VerifyPhoneDto>;
