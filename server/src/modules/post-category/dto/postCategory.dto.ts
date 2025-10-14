import { z } from 'zod';

export const CreatePostCategoryDto = z.object({
  name: z.string().trim().nonempty('Tên không được để trống'),
});

export const UpdatePostCategoryDto = z.object({
  name: z.optional(z.string().trim().nonempty('Tên không được để trống')),
});

export type CreatePostCategoryInput = z.infer<typeof CreatePostCategoryDto>;
export type UpdatePostCategoryInput = z.infer<typeof UpdatePostCategoryDto>;
