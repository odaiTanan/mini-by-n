import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { itemSchema } from './portfolio.schema';
import { publicClient, requireAdmin, toItem, signUpload, verifyMedia, destroyMedia } from './portfolio.server';
export const getPortfolio = createServerFn({method:'GET'}).inputValidator(z.object({category:z.string().optional(),page:z.number().int().min(1).max(10000).default(1)})).handler(async ({data})=>{
  const client=publicClient();
  let query=client.from('portfolio_items').select('*',{count:'exact'}).order('sort_order').order('id');
  if(data.category) query=query.eq('category',data.category);
  const result=await query.range((data.page-1)*12,data.page*12-1);
  if(result.error) throw new Error('تعذر تحميل المعرض، يرجى المحاولة مجدداً');
  return {items:(result.data??[]).map(toItem),total:result.count??0};
});
export const getPortfolioItem=createServerFn({method:'GET'}).inputValidator(z.object({id:z.string().uuid()})).handler(async({data})=>{
  const {data:row,error}=await publicClient().from('portfolio_items').select('*').eq('id',data.id).maybeSingle();
  if(error) throw new Error('تعذر تحميل تفاصيل العمل');
  return row?toItem(row):null;
});
export const getAdminStatus=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async()=>{const {user}=await requireAdmin();return {email:user.email??''};});
export const createUploadSignature=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async()=>{const {client,user}=await requireAdmin();return signUpload(client,user.id);});
export const savePortfolio=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(itemSchema).handler(async({data})=>{
  const {client}=await requireAdmin();
  const existing=data.id?await client.from('portfolio_items').select('*').eq('id',data.id).single():null;
  if(existing?.error) throw new Error('العمل غير موجود');
  const old=existing?.data?toItem(existing.data).images:[];
  for(const image of data.images) {
    if(old.some(i=>i.url===image.url&&i.public_id===image.public_id)) continue;
    if(!image.public_id) throw new Error('ارفع الصور الجديدة عبر Cloudinary');
    await verifyMedia(client,image);
  }
  const {id,...values}=data;
  const result=id?await client.from('portfolio_items').update(values).eq('id',id).select('id').single():await client.from('portfolio_items').insert(values).select('id').single();
  if(result.error) throw new Error('تعذر حفظ العمل');
  let cleanupPending=false;
  for(const image of old.filter(i=>i.public_id&&!data.images.some(n=>n.public_id===i.public_id))) {
    try {await destroyMedia(client,image.public_id);}catch {cleanupPending=true;}
  }
  return {id:result.data.id,cleanupPending};
});
export const deletePortfolio=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({data})=>{
  const {client}=await requireAdmin();
  const row=await client.from('portfolio_items').select('*').eq('id',data.id).single();
  if(row.error) throw new Error('العمل غير موجود');
  for(const image of toItem(row.data).images) if(image.public_id) await destroyMedia(client,image.public_id);
  const result=await client.from('portfolio_items').delete().eq('id',data.id);
  if(result.error) throw new Error('تعذر حذف العمل');
  return {success:true};
});
export const deleteOrphanMedia=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({public_id:z.string().min(1).max(200)})).handler(async({data})=>{
  const {client}=await requireAdmin();
  const linked=await client.from('portfolio_items').select('id').contains('images',[{public_id:data.public_id}]).limit(1);
  if(linked.error||linked.data.length) throw new Error('الصورة مستخدمة في عمل؛ عدّل العمل أولاً');
  await destroyMedia(client,data.public_id);return {success:true};
});
export const getOrphanMedia=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async()=>{
  const {client}=await requireAdmin();
  // Bounded batch, excludes linked images in SQL via an invoker RPC.
  const result=await client.rpc('unlinked_portfolio_media');
  if(result.error) throw new Error('تعذر تحميل الصور غير المستخدمة');
  return result.data;
});
