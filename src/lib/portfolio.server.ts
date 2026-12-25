import { createClient } from '@supabase/supabase-js';
import { getRequestHeader, setResponseHeader } from '@tanstack/react-start/server';
import type { Database } from '@/integrations/supabase/types';
import { imageSchema, type PortfolioItem, type PortfolioImage } from './portfolio.schema';
export function publicClient(token?: string) {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'] || process.env['SUPABASE_ANON_KEY'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'] || import.meta.env['VITE_SUPABASE_URL'];
  return createClient<Database>(url, key, { auth:{persistSession:false,autoRefreshToken:false}, global:{ ...(token ? {headers:{Authorization:`Bearer ${token}`}} : {}), fetch:(input,init)=>{
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey',key); return fetch(input,{...init,headers});
  }}});
}
export async function requireAdmin() {
  setResponseHeader('Cache-Control','private, no-store');
  const token = getRequestHeader('Authorization')?.replace(/^Bearer /,'');
  if (!token) throw new Error('يرجى تسجيل الدخول');
  const client = publicClient(token);
  const {data:{user},error} = await client.auth.getUser(token);
  if (error || !user) throw new Error('انتهت الجلسة، يرجى تسجيل الدخول');
  const role = await client.rpc('has_role',{_user_id:user.id,_role:'admin'});
  if (role.error || !role.data) throw new Error('هذا الحساب لا يملك صلاحية الإدارة');
  return {client,user};
}
export function toItem(row: Database['public']['Tables']['portfolio_items']['Row']): PortfolioItem {
  const images = Array.isArray(row.images) ? row.images.flatMap(image=>{const result=imageSchema.safeParse(image);return result.success?[result.data]:[];}) : [];
  return {id:row.id,title:row.title,description:row.description,category:row.category as PortfolioItem['category'],price:row.price,is_featured:row.is_featured,sort_order:row.sort_order,images};
}
function cloudConfig() {
  const cloud = process.env['CLOUDINARY_CLOUD_NAME']; const key = process.env['CLOUDINARY_API_KEY']; const secret = process.env['CLOUDINARY_API_SECRET'];
  if (!cloud || !key || !secret) throw new Error('يرجى إعداد حساب Cloudinary أولاً');
  if (!/^[a-zA-Z0-9_-]+$/.test(cloud)) throw new Error('اسم حساب Cloudinary غير صالح');
  return {cloud,key,secret};
}
export async function signature(params: Record<string,string>, secret: string) {
  const text = Object.keys(params).sort().map(k=>`${k}=${params[k]}`).join('&')+secret;
  const hash = await crypto.subtle.digest('SHA-1',new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
}
export async function signUpload(client: ReturnType<typeof publicClient>, userId: string) {
  const {cloud,key,secret}=cloudConfig();
  const public_id=`nbites/${crypto.randomUUID()}`;
  const params={public_id,timestamp:String(Math.floor(Date.now()/1000)),overwrite:'false',allowed_formats:'jpg,png,webp'};
  const {error}=await client.from('portfolio_media').insert({public_id,user_id:userId});
  if(error) throw new Error('تعذر بدء رفع الصورة');
  return {cloud_name:cloud,api_key:key,signature:await signature(params,secret),params};
}
export async function verifyMedia(client:ReturnType<typeof publicClient>, image:PortfolioImage) {
  const {cloud,key,secret}=cloudConfig();
  const tracked = await client.from('portfolio_media').select('public_id').eq('public_id',image.public_id).maybeSingle();
  if(!tracked.data || !image.public_id.startsWith('nbites/')) throw new Error('هذه الصورة ليست من معرض N Bites');
  const response=await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload/${encodeURIComponent(image.public_id)}`,{headers:{Authorization:`Basic ${btoa(`${key}:${secret}`)}`}});
  if(!response.ok) {console.error('Cloudinary verification failed',response.status);throw new Error('تعذر التحقق من الصورة في Cloudinary');}
  const data=await response.json() as {secure_url:string;bytes:number;format:string};
  if(data.bytes>5*1024*1024 || !['jpg','png','webp'].includes(data.format) || data.secure_url!==image.url) throw new Error('نوع الصورة أو حجمها غير صالح');
}
export async function destroyMedia(client:ReturnType<typeof publicClient>, publicId:string) {
  if(!publicId) return;
  const tracked=await client.from('portfolio_media').select('public_id').eq('public_id',publicId).maybeSingle();
  if(!publicId.startsWith('nbites/')) throw new Error('لا يمكن حذف هذه الصورة');
  if(tracked.error) throw new Error('تعذر قراءة سجل الصورة');
  // An earlier deletion attempt may already have removed this image and its ledger row.
  if(!tracked.data) return;
  const {cloud,key,secret}=cloudConfig();
  const params={public_id:publicId,timestamp:String(Math.floor(Date.now()/1000)),invalidate:'true'};
  const body=new URLSearchParams({...params,api_key:key,signature:await signature(params,secret)});
  const response=await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`,{method:'POST',body});
  if(!response.ok) throw new Error('تعذر حذف الصورة من Cloudinary؛ حاول مرة أخرى');
  const result=await response.json() as {result:string};
  if(!['ok','not found'].includes(result.result)) throw new Error('تعذر حذف الصورة من Cloudinary');
  const {error}=await client.from('portfolio_media').delete().eq('public_id',publicId);
  if(error) throw new Error('تعذر تحديث سجل الصور');
}
