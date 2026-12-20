import { describe,it,expect } from 'vitest';
import { validateImageFile, itemSchema, optimizedImage, whatsappUrl } from '@/lib/portfolio.schema';
const valid={title:'ميني برجر',description:'تقديم للمناسبات',category:'ميني ساندويتش',price:null,is_featured:false,sort_order:1,images:[{url:'https://res.cloudinary.com/test/image/upload/nbites/test.jpg',public_id:'nbites/test'}]};
describe('Portfolio requirements',()=>{
 it('accepts JPEG PNG and WebP image uploads',()=>{for(const type of ['image/jpeg','image/png','image/webp'])expect(validateImageFile({type,size:1024})).toBeNull();});
 it('rejects other file types',()=>expect(validateImageFile({type:'image/svg+xml',size:1024})).not.toBeNull());
 it('allows images at exactly 5MB and rejects larger images',()=>{expect(validateImageFile({type:'image/jpeg',size:5*1024*1024})).toBeNull();expect(validateImageFile({type:'image/jpeg',size:5*1024*1024+1})).not.toBeNull();});
 it('requires a title and category from the requested categories',()=>{expect(itemSchema.safeParse(valid).success).toBe(true);expect(itemSchema.safeParse({...valid,title:''}).success).toBe(false);expect(itemSchema.safeParse({...valid,category:'other'}).success).toBe(false);});
 it('allows an optional price',()=>expect(itemSchema.parse(valid).price).toBeNull());
 it('requires at least one portfolio photo',()=>expect(itemSchema.safeParse({...valid,images:[]}).success).toBe(false));
 it('formats gallery and detail images at 800 and 1600 widths',()=>{const url=valid.images[0]!.url;expect(optimizedImage(url)).toContain('/f_auto,q_auto,w_800/');expect(optimizedImage(url,1600)).toContain('/f_auto,q_auto,w_1600/');});
 it('links item orders to the supplied phone with title category greeting and direct item link',()=>{const item={id:'00000000-0000-4000-8000-000000000001',title:valid.title,category:valid.category};const url=new URL(whatsappUrl(item,'https://nbites.example'));expect(url.pathname).toBe('/201002640975');const text=url.searchParams.get('text');expect(text).toContain('مرحباً N Bites (mini_by_n)، أرغب بحجز طلب مشابه لـ: ميني برجر');expect(text).toContain('التصنيف: ميني ساندويتش');expect(text).toContain('https://nbites.example/?item='+item.id);});
});
