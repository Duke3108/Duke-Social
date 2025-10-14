import { z } from 'zod';

export const CreateCommentDto = z.object({
  content: z.string().trim().nonempty('Bình luận không được để trống'),
});

export const UpdateCommentDto = z.object({
  content: z.string().trim().nonempty('Bình luận không được để trống'),
});

export type CreateCommentInput = z.infer<typeof CreateCommentDto>;
export type UpdateCommentInput = z.infer<typeof UpdateCommentDto>;
