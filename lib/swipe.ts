export type TouchPoint={x:number;y:number};
export function swipeDirection(start:TouchPoint|null,end:TouchPoint){
 if(!start)return 0;const dx=end.x-start.x,dy=end.y-start.y;
 return Math.abs(dx)>=80&&Math.abs(dx)>Math.abs(dy)*1.65?(dx>0?1:-1):0;
}
export function blocksSwipe(target:EventTarget|null){
 return typeof Element!=="undefined"&&target instanceof Element&&!!target.closest('input,textarea,select,video,iframe,[data-swipe-ignore],.refinement-chips,.capture-kind,.knowledge-nav,.guide-nav,.aroma-wheel');
}
