import { z } from 'zod';
export const categories = ['ميني ساندويتش', 'مناسبات', 'أعراس', 'بوكسات ضيافة'] as const;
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
export function optimizedImage(url: string, width = 800): string {
  return url.includes('res.cloudinary.com/') ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width}/`) : url;
}
export function whatsappUrl(item?: Pick<PortfolioItem,'id'|'title'|'category'>, origin = ''): string {
  const number = import.meta.env['VITE_WHATSAPP_NUMBER'] || '201002640975';
  const text = item ? `مرحباً N Bites (mini_by_n)، أرغب بحجز طلب مشابه لـ: ${item.title}\nالتصنيف: ${item.category}\n${origin}/?item=${item.id}` : 'مرحباً N Bites (mini_by_n)، أرغب بتنسيق طلب لمناسبتي. ما التفاصيل المتاحة؟';
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
export function metadata(title: string, description: string) {
  return { meta: [{title}, {name:'description',content:description},{property:'og:title',content:title},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}] };
}
