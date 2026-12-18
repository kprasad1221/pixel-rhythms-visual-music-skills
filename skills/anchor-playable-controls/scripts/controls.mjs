// Pixel Rhythms Labs • viewport and anchors share CSS pixels, local to the overlay.
// Keep targets on the object unless clipping or overlap calls for a stable rail.
export function padLayout(points,width,height,{size=56,gap=8,edge=6}={}) {
  if (![width,height,size,gap,edge].every(Number.isFinite) || size<44 || gap<0 || edge<0 ||
      !points.length || width<size+2*edge || height<size+2*edge) throw RangeError('control area')
  const rim=size/2+edge
  const clear=points.every((p,i)=>p && p.visible!==false && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    p.x>=rim && p.y>=rim && p.x<=width-rim && p.y<=height-rim &&
    points.slice(0,i).every(q=>Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))>=size+gap))
  if (clear) return {rail:false,items:points.map(({x,y})=>({x,y}))}
  const cols=Math.min(points.length,Math.floor((width-2*edge+gap)/(size+gap)))
  const rows=Math.ceil(points.length/cols)
  if (rows*(size+gap)-gap+edge*2>height) throw RangeError('provide a separate control area')
  return {rail:true,items:points.map((_,i)=>{
    const row=Math.floor(i/cols), count=Math.min(cols,points.length-row*cols)
    return {x:width/2+((i%cols)-(count-1)/2)*(size+gap),y:height-rim-(rows-1-row)*(size+gap)}
  })}
}

// Keep one semantic button per anchor, including on low-end renderers.
// Use the native click path for keyboard / assistive activation and an
// immediate pointerdown for musical timing. Never bind both to the canvas.
export function bindPads(buttons,keys,onHit,root=document) {
  const codes=keys.map(k=>k.toLowerCase())
  if (buttons.length!==keys.length || new Set(codes).size!==codes.length || codes.some(k=>k.length!==1))
    throw RangeError('pad keys')
  const life=new AbortController(), opts={signal:life.signal}
  function press(i) {
    if (!buttons[i].disabled && !buttons[i].hidden) onHit(i)
  }
  buttons.forEach((button,i)=>{
    button.setAttribute('aria-keyshortcuts',keys[i])
    button.addEventListener('pointerdown',e=>{
      if (e.button!==0 || e.defaultPrevented) return
      press(i)
    },opts)
    button.addEventListener('click',e=>{ if (e.detail===0) press(i) },opts)
    button.addEventListener('keydown',e=>{
      if (e.repeat && (e.key==='Enter' || e.key===' ')) e.preventDefault()
    },opts)
  })
  root.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey ||
        e.target?.isContentEditable || e.target?.closest?.('input,textarea,select,[role="textbox"]')) return
    const i=codes.indexOf(e.key.toLowerCase())
    if (i>=0 && !buttons[i].disabled && !buttons[i].hidden) {e.preventDefault();press(i)}
  },opts)
  return ()=>life.abort()
}
