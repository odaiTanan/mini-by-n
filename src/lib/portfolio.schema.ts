import { z } from 'zod';
import { categories } from './portfolio.helpers';
export { categories };
export const imageSchema = z.object({ url: z.string().refine(v => v.startsWith('/__l5e/assets-v1/') || /^https:\/\/res\.cloudinary\.com\//.test(v), 'رابط الصورة غير صالح'), public_id: z.string().max(200) });
export const itemSchema = z.object({ id: z.string().uuid().optional(), title: z.string().trim().min(1).max(120), description: z.string().trim().max(3000), category: z.enum(categories), price: z.string().trim().max(80).nullable(), is_featured: z.boolean(), sort_order: z.number().int().min(0).max(100000), images: z.array(imageSchema).min(1, 'أضف صورة واحدة على الأقل').max(12) });
export type PortfolioImage = z.infer<typeof imageSchema>;
export type ItemInput = z.infer<typeof itemSchema>;
export type PortfolioItem = Omit<ItemInput, 'id'> & { id: string };
export function validateImageFile(file: {type: string; size: number}): string | null {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return 'اختر صورة JPEG أو PNG أو WebP';
  if (file.size > 5 * 1024 * 1024) return 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت';
  if (file.size === 0) return 'الصورة فارغة';
  return null;
}
