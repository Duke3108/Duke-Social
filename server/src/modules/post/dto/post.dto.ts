import { z } from 'zod';

export const CreatePostDto = z.object({
  title: z.string().trim().nonempty('Tiêu đề không được để trống'),
  desc: z.string().trim().nonempty('Mô tả không được để trống'),
  content: z.string().trim().optional(),
  categoryId: z
    .number({
      message: 'id danh mục phải là số',
    })
    .positive('id danh mục phải lớn hơn 0'),
});

export const UpdatePostDto = z.object({
  title: z.optional(z.string().trim().nonempty('Tiêu đề không được để trống')),
  desc: z.optional(z.string().trim().nonempty('Mô tả không được để trống')),
  content: z.optional(z.string().trim()),
  categoryId: z.optional(
    z
      .number({
        message: 'id danh mục phải là số',
      })
      .positive('id danh mục phải lớn hơn 0'),
  ),
});

export type CreatePostInput = z.infer<typeof CreatePostDto>;
export type UpdatePostInput = z.infer<typeof UpdatePostDto>;
