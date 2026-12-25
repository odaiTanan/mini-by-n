import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { getPortfolioItem } from '@/lib/portfolio.functions';
import type { PortfolioItem } from '@/lib/portfolio.schema';
import { optimizedImage, whatsappUrl } from '@/lib/portfolio.helpers';
import { WhatsAppIcon } from './brand';
export function ItemLightbox({id,onClose}:{id:string;onClose:()=>void}){
 const [item,setItem]=useState<PortfolioItem|null|undefined>(undefined);
 const [slide,setSlide]=useState(0);
 useEffect(()=>{let active=true;getPortfolioItem({data:{id}}).then(result=>{if(active)setItem(result);}).catch(()=>{if(active)setItem(null);});return()=>{active=false;};},[id]);
 if(item===undefined)return <Dialog open onOpenChange={onClose}><DialogContent><DialogTitle>جاري تحميل العمل…</DialogTitle><DialogDescription>لحظات وتظهر تفاصيل العمل.</DialogDescription></DialogContent></Dialog>;
 if(!item)return <Dialog open onOpenChange={onClose}><DialogContent><DialogTitle>العمل غير موجود</DialogTitle><DialogDescription>ربما تم حذف هذا العمل. تصفح باقي الأعمال في المعرض.</DialogDescription></DialogContent></Dialog>;
 const current=item.images[slide]??item.images[0];
 return <Dialog open onOpenChange={open=>{if(!open)onClose();}}><DialogContent className="w-[calc(100%-1.5rem)] max-w-3xl max-h-[92vh] overflow-y-auto rounded-xl p-5 sm:p-8" dir="rtl"><span className="text-xs text-primary">{item.category}</span><DialogTitle className="text-2xl text-right mt-1">{item.title}</DialogTitle>{current&&<img className="lightbox-image" src={optimizedImage(current.url,1600)} alt={item.title} width={800} height={600}/>}{item.images.length>1&&<div className="lightbox-controls"><button aria-label="الصورة السابقة" onClick={()=>setSlide((slide-1+item.images.length)%item.images.length)}><ArrowRight size={20}/></button><span>{slide+1} / {item.images.length}</span><button aria-label="الصورة التالية" onClick={()=>setSlide((slide+1)%item.images.length)}><ArrowLeft size={20}/></button></div>}<DialogDescription className="text-right leading-8 text-sm">{item.description}</DialogDescription>{item.price&&<p className="text-primary text-sm">{item.price}</p>}<a href={whatsappUrl(item,typeof window==='undefined'?'':window.location.origin)} target="_blank" rel="noopener noreferrer" className="pill-button filled"><WhatsAppIcon/>احجز طلبك عبر واتساب</a></DialogContent></Dialog>;
}
