import { createFileRoute, redirect } from '@tanstack/react-router';
import { metadata } from '@/lib/portfolio.schema';
export const Route=createFileRoute('/auth')({head:()=>metadata('دخول الإدارة | N Bites','تسجيل الدخول لإدارة N Bites'),beforeLoad:()=>{throw redirect({to:'/admin/login',replace:true});}});
