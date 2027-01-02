"use client";
import {useEffect} from 'react';
export function useTransientScrollbars(){
 useEffect(()=>{const timers=new Map<HTMLElement,number>();const scroll=(event:Event)=>{const node=event.target===document?document.documentElement:event.target;if(!(node instanceof HTMLElement)||node.scrollHeight<=node.clientHeight+1)return;const old=timers.get(node);if(old)window.clearTimeout(old);node.classList.add('is-scrolling');timers.set(node,window.setTimeout(()=>{node.classList.remove('is-scrolling');timers.delete(node)},650))};document.addEventListener('scroll',scroll,{capture:true,passive:true});return()=>{document.removeEventListener('scroll',scroll,true);for(const [node,timer] of timers){window.clearTimeout(timer);node.classList.remove('is-scrolling')}}},[]);
}
