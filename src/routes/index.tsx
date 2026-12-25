import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowLeft, Heart, Instagram, MapPin, Menu, X, ChefHat, Leaf, Gift, Sparkles } from 'lucide-react';
import { Brand, WhatsAppIcon } from '@/components/brand';
import { HeroArt } from '@/components/hero-art';
const ItemLightbox = lazy(() => import('@/components/item-lightbox').then(m => ({ default: m.ItemLightbox })));
import { getPortfolio } from '@/lib/portfolio.functions';
import { categories, metadata, optimizedImage, whatsappUrl } from '@/lib/portfolio.helpers';
import type { PortfolioItem } from '@/lib/portfolio.schema';
import logo from '@/assets/n-bites-0.asset.json';

type PortfolioData = { items: PortfolioItem[]; total: number };
const galleryCache = new Map<string, { at: number; data: PortfolioData }>();
const GALLERY_CACHE_MS = 60_000;

export const Route=createFileRoute('/')({
 validateSearch:(search:Record<string,unknown>):{category?:string|undefined;page?:number|undefined;item?:string|undefined}=>{
  const rawCategory=search['category'];const rawPage=search['page'];const rawItem=search['item'];
  const page=typeof rawPage==='number'&&Number.isFinite(rawPage)?Math.max(1,Math.floor(rawPage)):typeof rawPage==='string'&&/^\d+$/.test(rawPage)?Number(rawPage):undefined;
  return {category:typeof rawCategory==='string'&&rawCategory?rawCategory:undefined,page,item:typeof rawItem==='string'?rawItem:undefined};
 },
 head:()=>metadata('N Bites | لقمات صغيرة، لحظات كبيرة','ميني ساندويتش وضيافة للمناسبات والأعراس في القاهرة. تصفح أعمال N Bites واحجز طلبك عبر واتساب.'),
 errorComponent:({reset})=>{const router=useRouter();return <div className="auth-shell"><div className="auth-card"><h1>تعذر تحميل المعرض</h1><p className="section-subtitle">تحقق من اتصالك وحاول مرة أخرى.</p><button className="pill-button filled" onClick={()=>{void router.invalidate();reset();}}>حاول مجدداً</button></div></div>;},
 notFoundComponent:()=> <p className="empty-gallery">الصفحة غير موجودة</p>,
 component:Home,
});
function Home(){
 const search=Route.useSearch();const navigate=Route.useNavigate();const [menu,setMenu]=useState(false);
 const uuidRe=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const selected=search.item&&uuidRe.test(search.item)?search.item:null;
 const nav=[['#gallery','أعمالنا'],['#story','حكايتنا'],['#order','خلّينا نحتفل']];
 return <><header className="site-header"><div className="site-container header-inner"><Brand/><nav className="nav-links" aria-label="القائمة الرئيسية"><a href="#top" className="active">الرئيسية</a>{nav.map(([href,label])=><a key={href} href={href}>{label}</a>)}</nav><a className="pill-button header-order" href={whatsappUrl()} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>احجز طلبك</a><button className="mobile-menu" aria-label={menu?'إغلاق القائمة':'فتح القائمة'} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>{menu&&<nav className="mobile-nav" aria-label="قائمة الهاتف">{nav.map(([href,label])=><a key={href} href={href} onClick={()=>setMenu(false)}>{label}</a>)}</nav>}</header>
 <main id="top"><section className="site-container hero"><div className="hero-copy"><div className="eyebrow">ضيافة بحب.. لكل مناسبة</div><h1>لقمات صغيرة،<br/><span className="accent-word">لحظات كبيرة.</span></h1><p className="english-tagline">Little Bites, Big Celebrations!</p><p className="hero-description">ميني ساندويتش للمناسبات والأعراس في القاهرة.<br/>تفاصيل صغيرة، طعم يتنسيش، وضيافة تليق بفرحتكم.</p><div className="hero-actions"><a href="#gallery" className="pill-button filled">تصفح الأعمال<ArrowLeft/></a><a href={whatsappUrl()} className="pill-button" target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>احجز طلبك</a></div><div className="hero-note"><MapPin/>القاهرة، مصر</div></div><HeroArt/></section>
 <div className="promise-strip"><div className="site-container promise-inner"><span className="promise"><ChefHat/>تفاصيل صغيرة.. وطعم كبير</span><span className="promise-divider"/><span className="promise"><Leaf/>طازج ومحضّر بحب</span><span className="promise-divider"/><span className="promise"><Gift/>ضيافة تليق بكل مناسبة</span><span className="promise-divider"/><span className="promise"><Sparkles/>لمسة مميزة لفرحتكم</span></div></div>
 <Gallery/>
 <section id="story" className="story"><div className="site-container story-inner"><div className="story-text"><div className="section-kicker">THE HEART BEHIND EVERY BITE</div><h2 className="section-title">مش مجرد ساندويتش،<br/>دي حكاية معمولة بحب.</h2><p>N Bites بدأت من شغف بالتفاصيل الصغيرة اللي بتخلي كل لمّة أحلى. نؤمن إن الضيافة الحلوة جزء أساسي من كل فرحة.</p><p>من أول اختيار المكونات لآخر لمسة في التقديم، كل لقمة بتوصل لكم ومعاها اهتمام ورعاية.</p></div><div className="story-art"><img src={logo.url} srcSet={`${logo.url.replace(/\.jpg$/, '-256.jpg')} 256w, ${logo.url} 608w`} sizes="230px" alt="N Bites" width={230} height={230} loading="lazy" decoding="async"/></div></div></section>
 <section id="order" className="order-section"><div className="section-kicker">LET'S MAKE IT A CELEBRATION</div><h2 className="section-title">عندكم فرحة؟ إحنا نكمّلها.</h2><p>احكوا لنا عن مناسبتكم، وسيبوا تفاصيل الضيافة علينا.<br/>هننسّق معاكم النوع، الكمية، والتقديم اللي يناسبكم.</p><a href={whatsappUrl()} className="pill-button filled" target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>خلّينا نخطط لمناسبتكم<ArrowLeft/></a></section></main>
 <footer className="footer"><div className="site-container footer-inner"><span dir="ltr">© 2026 N Bites.</span><span>لقمات صغيرة.. ذكريات كبيرة</span><div className="footer-socials"><a href="https://www.instagram.com/mini_by_n/" aria-label="N Bites على إنستجرام" target="_blank" rel="noopener noreferrer"><Instagram/></a><a href={whatsappUrl()} aria-label="واتساب N Bites" target="_blank" rel="noopener noreferrer"><WhatsAppIcon/></a><Link to="/admin">إدارة الأعمال</Link></div></div></footer><a className="floating-order" href={whatsappUrl()} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>احجز طلبك</a>{selected&&<Suspense fallback={<div className="fixed inset-0 z-50 bg-background/90 grid place-items-center">جاري تحميل العمل…</div>}><ItemLightbox key={selected} id={selected} onClose={()=>void navigate({search:prev=>({...prev,item:undefined}),resetScroll:false})}/></Suspense>}</>;
}

// Owns the gallery query so that loading items only re-renders this section,
// not the whole page (keeps the main thread free after hydration).
function Gallery(){
 const search=Route.useSearch();const navigate=Route.useNavigate();
 const category=search.category??'';const page=Math.max(1,Math.floor(search.page??1));
 const key=`${category}:${page}`;
 const [state,setState]=useState<{key:string;data:PortfolioData}|null>(()=>{const cached=galleryCache.get(key);return cached&&Date.now()-cached.at<GALLERY_CACHE_MS?{key,data:cached.data}:null;});
 useEffect(()=>{
  let active=true;
  const cached=galleryCache.get(key);
  if(cached&&Date.now()-cached.at<GALLERY_CACHE_MS){setState({key,data:cached.data});return;}
  setState(null);
  getPortfolio({data:{category,page}})
   .then(data=>{galleryCache.set(key,{at:Date.now(),data});if(active)setState({key,data});})
   .catch(()=>{if(active)setState({key,data:{items:[],total:0}});});
  return ()=>{active=false;};
 },[key,category,page]);
 const data=state&&state.key===key?state.data:null;
 const items=data?.items??[];const total=data?.total??0;const isPending=!data;
 return <section id="gallery" className="site-container gallery"><div className="section-heading"><div><div className="section-kicker">A TASTE OF OUR WORK</div><h2 className="section-title">من مطبخنا.. لفرحتكم</h2><p className="section-subtitle">كل صينية وراها حكاية، وكل لقمة معمولة بحب.</p></div><a href="https://www.instagram.com/mini_by_n/" target="_blank" rel="noopener noreferrer" className="instagram-link">المزيد على إنستجرام<Instagram/></a></div><div className="filters" aria-label="تصنيفات الأعمال">{['الكل',...categories].map(c=><button key={c} className={`filter ${category===(c==='الكل'?'':c)?'selected':''}`} aria-pressed={category===(c==='الكل'?'':c)} onClick={()=>void navigate({search:prev=>({...prev,category:c==='الكل'?undefined:c,page:1}) ,hash:'gallery',replace:true})}>{c}</button>)}</div><div className="gallery-grid">{isPending?Array.from({length:6},(_,i)=><div key={i} className="portfolio-card" aria-hidden="true"><div className="card-image skeleton"/></div>):items.map(item=><article key={item.id} className="portfolio-card"><button className="card-image" onClick={()=>void navigate({search:prev=>({...prev,item:item.id}),resetScroll:false})} aria-label={`عرض ${item.title}`}><img src={optimizedImage(item.images[0]?.url??'', 600)} alt={item.title} width={600} height={600} loading="lazy" decoding="async"/><span className="card-tag">{item.category}</span><span className="card-open"><ArrowLeft/></span></button><div className="card-info"><div><h3>{item.title}</h3><p>{item.price??'صُنع بحب، وقُدّم بفرح'}</p></div><Heart className="tiny-heart"/></div></article>)}{!isPending&&!items.length&&<div className="empty-gallery">لا توجد أعمال بهذا التصنيف بعد. تواصل معنا لتنسيق طلبك.</div>}</div>{total>12&&<div className="gallery-bottom"><button className="pill-button" disabled={page===1} onClick={()=>void navigate({search:prev=>({...prev,page:page-1}),hash:'gallery'})}>السابق</button><span>{page} / {Math.ceil(total/12)}</span><button className="pill-button" disabled={page*12>=total} onClick={()=>void navigate({search:prev=>({...prev,page:page+1}),hash:'gallery'})}>التالي</button></div>}</section>;
}
