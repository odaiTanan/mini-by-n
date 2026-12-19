import { Canvas, useFrame } from '@react-three/fiber';
import { Image } from '@react-three/drei';
import { useRef, Suspense, useEffect, useState } from 'react';
import type { Group } from 'three';
function Photo({url,onReady}:{url:string;onReady:()=>void}) {
 const ref=useRef<Group>(null);const ready=useRef(false);
 useFrame(({pointer},delta)=>{
  if(!ready.current){ready.current=true;onReady();}
  if(ref.current){ref.current.rotation.y+=(pointer.x*.065-ref.current.rotation.y)*Math.min(delta*4,1);ref.current.rotation.x+=(-pointer.y*.045-ref.current.rotation.x)*Math.min(delta*4,1);}
 });
 return <group ref={ref}><Image url={url} scale={[4.05,5.2]} toneMapped={false}/></group>;
}
export default function HeroScene({url}:{url:string}) {
 const [ready,setReady]=useState(false);const [visible,setVisible]=useState(true);const wrapper=useRef<HTMLDivElement>(null);
 useEffect(()=>{const node=wrapper.current;if(!node)return;const observer=new IntersectionObserver(([entry])=>setVisible(entry?.isIntersecting??false));observer.observe(node);return()=>observer.disconnect();},[]);
 return <div ref={wrapper} className="photo-scene" data-scene-ready={ready?'true':undefined} style={{opacity:ready?1:0}} aria-hidden="true"><Canvas dpr={[1,1.5]} frameloop={visible?'always':'never'} camera={{position:[0,0,7],fov:40,near:.1,far:20}} gl={{alpha:true,antialias:true,powerPreference:'low-power'}}><Suspense fallback={null}><Photo url={url} onReady={()=>setReady(true)}/></Suspense></Canvas></div>;
}
