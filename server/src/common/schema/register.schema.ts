import z from 'zod';

export const RegisterSchema = z.object({
  email: z.string().email({ message: 'Email không hợp lệ' }),
  password: z
    .string()
    .min(6)
    .max(100)
    .refine(
      (val) => {
        const hasNumber = /\d/;
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/;
        return hasNumber.test(val) && hasSpecialChar.test(val);
      },
      { message: 'Mật khẩu phải chứa ít nhất một số và một ký tự đặc biệt' },
    ),
  fullname: z.string().min(2).max(100),
  phone: z.string().min(10).max(12),
  username: z.string().min(2).max(100),
});
