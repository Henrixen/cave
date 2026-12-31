"use client";
import {swipeDirection,blocksSwipe,type TouchPoint} from "../lib/swipe";
import {useEffect,useRef,useState,type ReactNode} from "react";
let activeLayers=0;
export default function MotionLayer({visible,children,onClose}:{visible:boolean;children:ReactNode;onClose?:()=>void}){
 const [retained,setRetained]=useState(visible),content=useRef(children),root=useRef<HTMLDivElement>(null),previous=useRef<HTMLElement|null>(null),touch=useRef<TouchPoint|null>(null);
 if(visible)content.current=children;
 useEffect(()=>{
  if(visible){root.current?.removeAttribute("data-swipe-dismiss");setRetained(true);return}
  const timer=setTimeout(()=>setRetained(false),220);return()=>clearTimeout(timer);
 },[visible]);
 useEffect(()=>{
  if(!visible)return;
  activeLayers++;document.documentElement.classList.add("cave-modal-open");
  previous.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const timer=setTimeout(()=>root.current?.querySelector<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]')?.focus({preventScroll:true}),40);
  return()=>{activeLayers=Math.max(0,activeLayers-1);if(!activeLayers)document.documentElement.classList.remove("cave-modal-open");clearTimeout(timer);const active=document.activeElement;if(active===document.body||root.current?.contains(active)){const target=previous.current;if(target?.isConnected)target.focus({preventScroll:true})}};
 },[visible]);
 if(!visible&&!retained)return null;
 return <div ref={root} className="motion-layer" data-state={visible?"open":"closing"} aria-hidden={!visible} inert={!visible} onTouchStart={e=>{touch.current=null;if(e.touches.length!==1||blocksSwipe(e.target))return;const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY}}} onTouchMove={e=>{const first=touch.current,t=e.touches[0];if(!visible||!first||!t)return;const dx=t.clientX-first.x,dy=t.clientY-first.y;const panel=root.current?.querySelector<HTMLElement>('.overlay>.dialog,.overlay>.detail-panel');if(panel&&dx>15&&dx>Math.abs(dy)*1.65){panel.style.transition="none";panel.style.translate=Math.min(220,dx*.7)+"px 0"}}} onTouchCancel={()=>{touch.current=null;const panel=root.current?.querySelector<HTMLElement>('.dialog,.detail-panel');if(panel){panel.style.transition="translate .2s ease-out";panel.style.translate=""}}} onTouchEnd={e=>{const t=e.changedTouches[0],first=touch.current;touch.current=null;const panel=root.current?.querySelector<HTMLElement>(".dialog,.detail-panel");if(panel){panel.style.transition="translate .2s ease-out";panel.style.translate=""}if(visible&&t&&swipeDirection(first,{x:t.clientX,y:t.clientY})===1&&onClose){e.stopPropagation();e.preventDefault();root.current?.setAttribute("data-swipe-dismiss","true");onClose()}}} onKeyDown={e=>{
  if(!visible)return;
  if(e.key==="Escape"&&onClose&&!root.current?.querySelector('.label-lightbox')){e.stopPropagation();onClose()}
  if(e.key==="Tab"){
   const panels=root.current?.querySelectorAll<HTMLElement>('.dialog,.detail-panel');const panel=panels?.[panels.length-1]||root.current;
   const focusable=Array.from(panel?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')||[]).filter(node=>node.getClientRects().length>0);
   const first=focusable[0],last=focusable[focusable.length-1];
   if(first&&last&&(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus()}
  }
 }}>{visible?children:content.current}</div>
}
