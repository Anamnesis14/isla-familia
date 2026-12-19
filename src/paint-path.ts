/** Keep procedural textures available on mobile browsers without roundRect. */
export function roundedPath(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number|number[]){
  if(typeof c.roundRect==='function')c.roundRect(x,y,w,h,r);
  else c.rect(x,y,w,h);
}
