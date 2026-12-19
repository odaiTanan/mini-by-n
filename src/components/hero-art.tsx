import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import { Heart, Sparkles, Pause, Play } from 'lucide-react';
import hero from '@/assets/n-bites-8.asset.json';
import side from '@/assets/n-bites-7.asset.json';
import small from '@/assets/n-bites-2.asset.json';
const Scene=lazy(()=>import('./hero-scene'));
class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}> {
 override state={failed:false};static getDerivedStateFromError(){return {failed:true};}
 override render(){return this.state.failed?null:this.props.children;}
}
function AdaptiveScene({active}:{active:boolean}){
 const [capable,setCapable]=useState(false);
 useEffect(()=>{const canvas=document.createElement('canvas');const low=window.innerWidth<768||window.matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.hardwareConcurrency||4)<4;
 try {const context=canvas.getContext('webgl2')||canvas.getContext('webgl');setCapable(!low&&!!context);context?.getExtension('WEBGL_lose_context')?.loseContext();}catch {setCapable(false);}},[]);
 return capable&&active?<SceneBoundary><Suspense fallback={null}><Scene url={hero.url}/></Suspense></SceneBoundary>:null;
}
export function HeroArt(){const [active,setActive]=useState(true);return <div className="hero-art"><div className="arch-line"/><div className="main-photo"><img src={hero.url} alt="ميني برجر N Bites بالجبن والخضروات" width={640} height={640} fetchPriority="high"/><ClientOnly fallback={null}><AdaptiveScene active={active}/></ClientOnly></div><div className="mini-photo first"><img src={side.url} alt="صينية ميني ساندويتش بتقديم ذهبي" width={200} height={220}/></div><div className="mini-photo second"><img src={small.url} alt="ضيافة ميني ساندويتش" width={180} height={220}/></div><div className="round-seal"><span>MADE WITH LOVE</span><Heart/><span>BY NORHAN</span></div><Sparkles className="sparkle one"/><Sparkles className="sparkle two"/><span className="art-caption">A little bite of happiness.</span><button className="scene-toggle" onClick={()=>setActive(!active)} aria-label={active?'إيقاف الحركة':'تشغيل الحركة'}>{active?<Pause/>:<Play/>}{active?'إيقاف الحركة':'تشغيل الحركة'}</button></div>;}
