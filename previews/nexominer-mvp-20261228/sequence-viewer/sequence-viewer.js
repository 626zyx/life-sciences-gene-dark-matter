// 只负责显示传入的原序列及可选的整条评分记录。无网络请求，不依赖聊天平台。
(()=>{
'use strict';
if(customElements.get('dna-sequence-viewer'))return;
/* VIEWER_CORE_START */
function cnViewerEscape(letter){
 return letter.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
// Display windows are a viewer preference. Keep the current brush selection available.
function cnWindowOptions(length,size){
 const widths=[100,50,20].filter(n=>n<length);
 if(size>0&&size<length&&!widths.includes(size))widths.push(size);
 return [length,...widths].map(n=>'<option value="'+n+'" '+(n===size?'selected':'')+'>'+(n===length?'全序列（'+length+' bp）':n+' bp')+'</option>').join('');
}
function cnReadingArrow(dir,disabled){
 const path=dir<0?'M10 4 6 8l4 4':'M6 4l4 4-4 4';
 return '<button type="button" data-pan="'+dir+'" aria-label="'+(dir<0?'前一段':'后一段')+'"'+(disabled?' disabled':'')+'>'+
  '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="'+path+'" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
}
// The overview always uses absolute, one-based coordinates. It only changes the viewport.
function cnRangeHeader({length,start,size,selected,title,label,unit='bp'}) {
 const end=start+size-1;
 return '<div class="cn-position-controls">'+title+
   '<div class="cn-position-range"><label>显示范围 <select aria-label="'+label+'显示范围">'+cnWindowOptions(length,size).replace('全序列（'+length+' bp）','全序列').replaceAll(' bp',' '+unit)+'</select></label>'+
   cnReadingArrow(-1,start===1)+cnReadingArrow(1,end===length)+'</div>'+
   '<div class="cn-go-to"><input type="number" required min="1" max="'+length+'" step="1" inputmode="numeric" data-seq-jump aria-label="跳转到序列位置" value="'+selected+'"><button type="button" data-seq-nav="go">定位</button></div></div>'+
   '<div class="cn-global-chart"><div class="cn-map-heading"><span>全序列 · '+length+' '+unit+'</span><span>拖选查看区间</span></div></div>';
}
// The position plot fits the entire selection. Only the ruler labels are thinned.
function cnFitRuler(ruler,x,start,end,w,step){
 const gap=String(end).length*7+6;
 const ticks=step>=gap?d3.range(start,end+1):x.ticks(Math.max(2,Math.floor(w/56)));
 const draw=p=>{
  const visible=[];
  for(const pos of new Set([start,end,p,...ticks])){
   if(!Number.isInteger(pos)||pos<start||pos>end)continue;
   const half=String(pos).length*3.5;
   const center=Math.max(half,Math.min(w-half,x(pos)));
   if(visible.some(t=>Math.abs(center-t.center)<half+t.half+4))continue;
   visible.push({pos,center,half});
  }
  ruler.innerHTML=visible.sort((a,b)=>a.pos-b.pos).map(({pos,center})=>
   '<span data-col="'+pos+'" class="'+(pos===p?'is-pinned':'')+'" style="left:'+center+'px">'+pos+'</span>'
  ).join('');
 };
 return draw;
}
function cnDrawNavigatorRail(map,left,top,width,split=1){
 let fill='#d6e2f4';
 if(split>0&&split<1){
  // Two solid regions share one boundary and the same full-length scale.
  const id='cn-origin-'+(cnDrawNavigatorRail.nextId=(cnDrawNavigatorRail.nextId||0)+1);
  const colors=map.append('defs').append('linearGradient').attr('id',id);
  colors.append('stop').attr('offset',split).attr('stop-color','#cbdcf3');
  colors.append('stop').attr('offset',split).attr('stop-color','#c8b6eb');
  fill='url(#'+id+')';
 }
 map.append('rect').attr('class','cn-navigator-rail').attr('x',left).attr('width',width)
  .attr('y',top).attr('height',11).attr('rx',4).attr('fill',fill);
}
function cnMountRange(host,{sequence,state,refresh,fitRange=false,baseWidth=14,inputLength=sequence.length}){
 const length=sequence.length;
 const get=selector=>host.querySelector(selector);
 const {start,size}=state,end=start+size-1;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const zoom=(n,p)=>refresh(p-Math.floor(n/2),n,p);
  const range=(a,b)=>'第 '+a+'–'+b+' 位';
  const field=get('[data-seq-jump]');
  const jump=()=>{if(field.reportValidity())zoom(size,Number(field.value));};
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();jump();}};
  get('[data-seq-nav="go"]').onclick=jump;
  get('.cn-position-range select').onchange=e=>zoom(Number(e.target.value),state.selected);
  host.querySelectorAll('[data-pan]').forEach(btn=>btn.onclick=()=>{
   const n=Number(btn.dataset.pan),next=clamp(start+n*size,1,length-size+1);
   const focus=(next===1||next+size-1===length)?-n:n;
   refresh(next,size,state.selected+next-start,'[data-pan="'+focus+'"]');
  });

  const scroller=get('.cn-linked-scroll'),tracks=get('.cn-aligned-tracks');
  const scores=get('.cn-linked-ruler .cn-row-scores');
  const width=scroller.clientWidth;
  const side=scores?(width<535?62:108):host.clientWidth<385?47:62;
  const right=scores?(width<425?80:width<615?148:174):0;
  if(scores){
   host.classList.toggle('cn-compact-labels',width<535);
   host.classList.toggle('cn-stacked-scores',width<425);
   tracks.style.setProperty('--cn-score-width',right+'px');
  }
  const available=Math.max(1,width-side-right-(scores||fitRange?0:3));
  const minStep=String(end).length>=3?22:16;
  // Keep the default window intact on narrower comparison cards.
  const fitStep=scores&&size<=20?12:baseWidth;
  const w=fitRange||available/size>=fitStep?available:Math.max(available,minStep*size);
  const step=w/size;
  tracks.style.setProperty('--cn-side',side+'px');
  tracks.style.setProperty('--cn-count',size);
  tracks.style.width=(side+w+right)+'px';
  const x=d3.scaleLinear().domain([start-.5,end+.5]).range([0,w]);
  const tickGap=step>=String(end).length*7+6?1:5;
  const margin=Math.ceil((String(end).length*6.6+4)/step);
  if(!fitRange)get('.cn-col-labels').innerHTML=d3.range(start,end+1).map(p=>{
   const visible=tickGap===1||p===start||(p===end&&size>margin)||(p%tickGap===0&&p-start>=margin&&end-p>=margin);
   return '<span data-col="'+p+'" data-tick="'+(visible?p:'')+'">'+(visible?p:'')+'</span>';
  }).join('');
  // The overview remains fixed when the detailed tracks scroll together.
  const overview=get('.cn-global-chart'),mapWidth=Math.max(150,get('.cn-map-heading').clientWidth),mapW=mapWidth-10;
  const map=d3.select(overview).append('svg').attr('viewBox','0 0 '+mapWidth+' 47').attr('height',47).attr('aria-label','全序列位置，拖选查看区间');
  const ox=d3.scaleLinear().domain([.5,length+.5]).range([5,mapWidth-5]);
  // The navigator shows coordinates only. All analysis data stays in the results below.
  cnDrawNavigatorRail(map,5,10,mapW,inputLength/length);
  const ticks=[1,...ox.ticks(Math.max(2,Math.floor(mapW/90))).filter(t=>Number.isInteger(t)&&ox(t)>35&&ox(t)<mapWidth-34),length];
  ticks.forEach(t=>map.append('text').attr('x',ox(t)).attr('y',43).attr('text-anchor',t===1?'start':t===length?'end':'middle').text(t));
  overview.insertAdjacentHTML('beforeend','<div class="cn-band-heading">'+
    '<strong data-linked-range>已选 '+range(start,end)+'</strong>'+
    '<span class="cn-visible-range"></span><span class="cn-original-position" aria-live="polite"></span></div>');
  const readout=get('.cn-original-position');
  const boundaries=pixels=>{
   const a=clamp(Math.round(ox.invert(pixels[0])+.5),1,Math.max(1,length-1));
   const b=clamp(Math.round(ox.invert(pixels[1])-.5),Math.min(length,a+1),length);
   return [a,b];
  };
  const brush=d3.brushX().extent([[5,1],[mapWidth-5,30]]).on('brush',e=>{
   if(!e.sourceEvent||!e.selection)return;
   const [a,b]=boundaries(e.selection);
   get('[data-linked-range]').textContent='已选 '+range(a,b);
   if(!fitRange)get('.cn-visible-range').textContent='';
  }).on('end',e=>{
   if(!e.sourceEvent)return;
   if(!e.selection){zoom(size,clamp(Math.round(ox.invert(d3.pointer(e.sourceEvent,map.node())[0])),1,length));return;}
   const [a,b]=boundaries(e.selection);
   refresh(a,b-a+1,state.selected>=a&&state.selected<=b?state.selected:Math.floor((a+b)/2));
  });
  const brushGroup=map.append('g').attr('class','cn-position-brush').call(brush);
  brushGroup.call(brush.move,[ox(start-.5),ox(end+.5)]);
  const mapCursor=map.append('line').attr('y1',1).attr('y2',30).attr('stroke','#365995').attr('pointer-events','none');
  const mark=p=>{
   field.value=p;
   readout.classList.toggle('is-generated',p>inputLength);
   mapCursor.attr('stroke',p>inputLength?'#7157a6':'#365995');
   mapCursor.attr('x1',ox(p)).attr('x2',ox(p));
   readout.textContent='第 '+p+' 位 · '+sequence[p-1];
  };
  if(fitRange){
   const showTick=cnFitRuler(get('.cn-col-labels'),x,start,end,w,step);
   return {w,step,x,field,reveal(p){mark(p);showTick(p);}};
  }
  const viewport=map.append('rect').attr('y',1).attr('height',29).attr('fill','#4769a6').attr('fill-opacity',.24).attr('pointer-events','none');
  const tickNodes=Array.from(get('.cn-col-labels').children);
  // Start/end and cursor stay tied to source coordinates even when labels are thinned.
  const adjustViewport=()=>{
   const visible=scroller.clientWidth-side-right;
   const lower=clamp(start+Math.ceil(scroller.scrollLeft/step-.5),start,end);
   const upper=clamp(start+Math.floor((scroller.scrollLeft+visible)/step-.5),lower,end);
   const scrolling=w>available;
   viewport.attr('x',ox(lower-.5)).attr('width',ox(upper+.5)-ox(lower-.5)).attr('visibility',scrolling?'visible':'hidden');
   get('.cn-visible-range').textContent=scrolling?'可见 '+range(lower,upper)+'（'+(upper-lower+1)+' 位）':'';
   for(const el of tickNodes){
    if(!el.textContent)continue;
    const col=Number(el.dataset.col),center=x(col)-scroller.scrollLeft,half=el.textContent.length*3.5;
    const minGap=half+String(state.selected).length*3.5+5;
    const clear=col===state.selected||Math.abs(col-state.selected)*step>=minGap+((col===start||col===end||state.selected===start||state.selected===end)&&step<20?5:0);
    const onScreen=center>=0&&center<=visible;
    const edge=col===start||col===end||col===state.selected;
    const fits=center>=half-1&&center<=visible-half+1;
    el.style.visibility=clear&&onScreen&&(edge||fits)?'visible':'hidden';
    const shift=edge&&onScreen?clamp(center,half+1,visible-half-1)-center:0;
    el.style.transform=shift?'translateX('+shift+'px)':'';
   }
  };
  scroller.onscroll=adjustViewport;
  const reveal=(p,center=false)=>{
   mark(p);
   const visible=scroller.clientWidth-side-right;
   if(center||x(p)-step/2<scroller.scrollLeft||x(p)+step/2>scroller.scrollLeft+visible+1)scroller.scrollLeft=clamp(Math.round((x(p)-visible/2)/step)*step,0,Math.max(0,w-visible));
   adjustViewport();
  };
  return {w,step,x,tickNodes,field,reveal,adjustViewport};
}
// A plain input uses the same range controls and source coordinates as the
// reading card. The letters and ruler require only the original text.
function cnPaintOriginalSequence(viewer,state,notify){
 const {panel,seq}=viewer,length=seq.length;
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const size=state.size=clamp(state.size,1,length);
 const start=state.start=clamp(state.start,1,length-size+1),end=start+size-1;
 state.selected=clamp(state.selected,start,end);
 const get=selector=>panel.querySelector(selector);
 const refresh=(from,n,p,focus)=>{
  state.size=clamp(n,1,length);
  state.start=clamp(from,1,length-state.size+1);
  state.selected=clamp(p,state.start,state.start+state.size-1);
  viewer.paint();notify();
  if(focus)get(focus)?.focus({preventScroll:true});
 };
 const cells=Array.from({length:size},(_,i)=>{
  const p=start+i,b=cnViewerEscape(seq[p-1]),label='第 '+p+' 位 · '+b;
  return '<button type="button" tabindex="-1" class="cn-seq-track-base" data-pos="'+p+'" title="'+label+'" aria-label="'+label+'">'+b+'</button>';
 }).join('');
 panel.className='cn-window-view cn-chart cn-original-view';
 panel.innerHTML=cnRangeHeader({length,start,size,selected:state.selected,label:'原序列',title:'<h3 class="cn-position-title">基因序列</h3>'})+
  '<div class="cn-linked-scroll" role="group" aria-label="原序列位置和碱基"><div class="cn-aligned-tracks">'+
  '<div class="cn-linked-ruler"><span class="cn-side">位置</span><div class="cn-col-labels"></div></div>'+
  '<div class="cn-linked-seq"><span class="cn-side">原序列</span><div class="cn-linked-bases">'+cells+'</div></div></div></div>';
 const {field,tickNodes,reveal}=cnMountRange(panel,{sequence:seq,state,refresh,baseWidth:10});
 const bases=get('.cn-linked-bases');
 function pin(p,focus=false,center=false){
  if(p<start||p>end){
   refresh(p-Math.floor(size/2),size,p,focus?'[data-pos="'+p+'"]':null);
   return;
  }
  const old=state.selected-start,index=p-start;
  const clear=bases.children[old],cell=bases.children[index];
  clear.classList.remove('is-pin');clear.tabIndex=-1;clear.removeAttribute('aria-current');
  tickNodes[old].classList.remove('is-pinned');tickNodes[old].textContent=tickNodes[old].dataset.tick;
  field.value=state.selected=p;
  tickNodes[index].textContent=p;tickNodes[index].classList.add('is-pinned');
  cell.classList.add('is-pin');cell.tabIndex=0;cell.setAttribute('aria-current','true');
  reveal(p,center);
  if(focus)cell.focus({preventScroll:true});
 }
 bases.onclick=e=>{
  const cell=e.target.closest('[data-pos]');if(!cell)return;
  pin(Number(cell.dataset.pos),true);notify();
 };
 bases.onkeydown=e=>{
  const p={ArrowLeft:state.selected-1,ArrowRight:state.selected+1,Home:1,End:length}[e.key];
  if(p===undefined)return;
  e.preventDefault();e.stopPropagation();pin(clamp(p,1,length),true);notify();
 };
 viewer.range={start,end,pin};
 pin(state.selected,false,true);
}
/* VIEWER_CORE_END */
const cssURL=new URL('sequence-viewer.css',document.currentScript.src).href;
class DNASequenceViewer extends HTMLElement{
 constructor(){
  super();
  const root=this.attachShadow({mode:'open'});
  root.innerHTML='<link rel="stylesheet"><section class="cn" aria-label="序列与总分"><div class="summary" hidden><span>全序列总分</span><strong></strong><small>平均对数似然 · nats/base</small><small class="count"></small></div><div class="reader"></div></section>';
  const link=root.querySelector('link');
  link.onload=()=>this.paint();link.href=cssURL;
  this.panel=root.querySelector('.reader');
  this.summary=root.querySelector('.summary');
  this.seq='';
  this.state={start:1,selected:1,size:20};
  this.observer=new ResizeObserver(()=>{
   if(this.panel.clientWidth!==this.width)this.paint();
  });
 }
 connectedCallback(){this.observer.observe(this);this.paint();}
 disconnectedCallback(){this.observer.disconnect();}
 // sequence 是解析后的纯文本。record 是与它对应的一条平均评分结果，可稍后再传。
 setData(sequence,record=null){
  if(typeof sequence!=='string')throw new TypeError('请传入一条序列正文。');
  const text=sequence.replace(/\s+/g,'').toUpperCase();
  if(/[^A-Z]/.test(text))throw new TypeError('请先去除文件标题，只传入序列字母。');
  if(text!==this.seq){
   this.seq=text;
   this.state={start:1,selected:1,size:Math.min(20,text.length)};
   this.range=null;
   this.paint();
  }
  this.summary.hidden=true;
  if(!text||record==null)return;
  if(!Number.isFinite(record.score)||!Number.isInteger(record.scored_bases)||
   record.scored_bases<0||record.scored_bases>text.length||
   (record.sequence_length!=null&&record.sequence_length!==text.length)){
   throw new TypeError('评分记录或序列长度不匹配。查看器已保留原序列。');
  }
  this.summary.querySelector('strong').textContent=record.score.toFixed(4);
  this.summary.querySelector('.count').textContent=record.scored_bases+' 个位置参与评分';
  this.summary.hidden=false;
 }
 goTo(position){
  if(!Number.isInteger(position)||position<1||position>this.seq.length)throw new RangeError('位置超出序列范围。');
  this.state.selected=position;
  this.state.start=position-Math.floor(this.state.size/2);
  this.paint();this.emitPosition();
 }
 get position(){return this.seq?this.state.selected:null;}
 emitPosition(){
  const {selected,start,size}=this.state;
  this.dispatchEvent(new CustomEvent('positionchange',{bubbles:true,detail:{
   position:selected,base:this.seq[selected-1],start,end:start+size-1
  }}));
 }
 paint(){
  if(!this.isConnected)return;
  this.width=this.panel.clientWidth;
  if(!this.seq){this.panel.textContent='暂无序列';return;}
  if(!window.d3?.brushX){this.panel.textContent='请先加载随包提供的 d3.min.js';return;}
  if(!this.width)return;
  cnPaintOriginalSequence(this,this.state,()=>this.emitPosition());
 }
}
customElements.define('dna-sequence-viewer',DNASequenceViewer);
})();

