import { z } from 'zod';

export const CreateUserDto = z.object({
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

export const UpdateUserDto = z.object({
  fullname: z.optional(
    z.string().min(2, { message: 'Họ tên phải có ít nhất 2 ký tự' }).max(100),
  ),
  phone: z.optional(
    z
      .string()
      .min(10, { message: 'Số điện thoại không hợp lệ' })
      .max(12, { message: 'Số điện thoại không hợp lệ' }),
  ),
  username: z.optional(
    z
      .string()
      .min(2, { message: 'Tên người dùng phải có ít nhất 2 ký tự' })
      .max(100),
  ),
});

export type CreateUserInput = z.infer<typeof CreateUserDto>;
export type UpdateUserInput = z.infer<typeof UpdateUserDto>;
