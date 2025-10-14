import z from 'zod';

export const ListQuerySchema = z.object({
  pageNumber: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  sortField: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  where: z.function().optional(),
  relations: z.array(z.string()).optional(),
});
