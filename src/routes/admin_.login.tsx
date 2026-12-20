import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { metadata } from '@/lib/portfolio.schema';
import logo from '@/assets/n-bites-0.asset.json';
export const Route = createFileRoute('/admin_/login')({
 head:()=>({...metadata('دخول الإدارة | N Bites','تسجيل الدخول الآمن لإدارة أعمال N Bites'),meta:[...metadata('دخول الإدارة | N Bites','تسجيل الدخول الآمن لإدارة الأعمال').meta,{name:'robots',content:'noindex,nofollow'}]}),
 component:AdminLogin,
});
function AdminLogin(){
 const navigate=useNavigate();const [email,setEmail]=useState('admin@nbites.com');const [password,setPassword]=useState('');const [show,setShow]=useState(false);const [pending,setPending]=useState(false);const [message,setMessage]=useState('');const [forgot,setForgot]=useState(false);
 async function submit(event:FormEvent){
  event.preventDefault();setPending(true);setMessage('');
  try{
   if(forgot){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});if(error)throw error;setMessage('إذا كان الحساب موجودًا، ستصلك رسالة لتعيين كلمة مرور جديدة. تحقق من البريد غير المرغوب فيه أيضًا.');return;}
   const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(error||!data.user){setMessage('تعذر تسجيل الدخول. تأكد من البريد وكلمة المرور وأن الحساب تم إنشاؤه وتأكيده.');return;}
   const role=await supabase.rpc('has_role',{_user_id:data.user.id,_role:'admin'});
   if(role.error||!role.data){await supabase.auth.signOut();setMessage('هذا الحساب لا يملك صلاحية إدارة N Bites.');return;}
   await navigate({to:'/admin',replace:true});
  }catch{setMessage('تعذر الاتصال، يرجى المحاولة مرة أخرى.');}finally{setPending(false);}
 }
 return <main className="auth-shell"><div className="auth-card"><div className="auth-logo"><img src={logo.url} alt="N Bites" width={70} height={70}/></div><h1>{forgot?'نسيت كلمة المرور؟':'أهلًا بك في N Bites'}</h1><p className="section-subtitle text-center">{forgot?'أدخل بريد الإدارة لاستلام رابط إعادة التعيين.':'مساحة خاصة لإدارة أعمالك وصورك.'}</p><form onSubmit={submit}><label htmlFor="admin-email" className="field-label">البريد الإلكتروني</label><input id="admin-email" className="admin-input" type="email" dir="ltr" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/>{!forgot&&<><label className="field-label" htmlFor="admin-password">كلمة المرور</label><div className="relative"><input id="admin-password" className="admin-input pl-12" type={show?'text':'password'} dir="ltr" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="absolute left-3 top-3 text-muted-foreground" aria-label={show?'إخفاء كلمة المرور':'إظهار كلمة المرور'} onClick={()=>setShow(!show)}>{show?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></>}{message&&<p className="form-message" role="status">{message}</p>}<button className="pill-button filled w-full mt-6" disabled={pending}>{pending?'جاري المتابعة…':forgot?'أرسل رابط إعادة التعيين':'تسجيل الدخول'}</button></form><button className="text-xs text-primary mt-5 block mx-auto" onClick={()=>{setForgot(!forgot);setMessage('');}}>{forgot?'العودة إلى تسجيل الدخول':'نسيت كلمة المرور؟'}</button><div className="form-message mt-6">أول مرة؟ أنشئ حساب الإدارة من قسم Users في Lovable باستخدام البريد المخصص، ثم سجّل الدخول بكلمة المرور التي اخترتها. لا توجد كلمة مرور افتراضية.</div><Link to="/" className="text-xs flex items-center justify-center gap-2 mt-6 text-muted-foreground"><ArrowRight size={14}/>العودة إلى الموقع</Link></div></main>;
}
