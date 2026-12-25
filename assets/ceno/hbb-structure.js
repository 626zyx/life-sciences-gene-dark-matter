/* Orthographic, offline ribbon viewer for the 4HHB reference in hbb-reference.js.
   No WebGL dependency. A depth buffer resolves overlapping ribbons and heme bonds. */
(()=>{
'use strict';
const data=window.CENO_HBB_REFERENCE;
if(!data||customElements.get('hbb-crystal'))return;
const {chains}=data;
const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mult=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const unit=a=>mult(a,1/(Math.hypot(...a)||1));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>add(mult(a,1-t),mult(b,t));
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const ringSize=12,ring=Array.from({length:ringSize},(_,i)=>[Math.cos(i*Math.PI*2/ringSize),Math.sin(i*Math.PI*2/ringSize)]);
function makeMesh(chain){
 const {ca,helices,heme,bonds}=chain;
 const points=[],faces=[];
 const last=ca.length-1;
 const at=i=>ca[clamp(i,0,last)];
 const helix=i=>helices.some(([a,b])=>i+1>=a&&i+1<=b);
 const weights=ca.map((_,i)=>((helix(i-1)?1:0)+(helix(i)?2:0)+(helix(i+1)?1:0))/4);
 // Interpolated cross sections follow the measured C-alpha trace.
 function sample(t){
  const i=Math.floor(t),s=t-i;
  const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2);
  return [0,1,2].map(j=>p1[j]+s*.5*(p2[j]-p0[j]+s*(2*p0[j]-5*p1[j]+4*p2[j]-p3[j]+s*(3*(p1[j]-p2[j])+p3[j]-p0[j]))));
 }
 function section(center,u,v,a,b,tint,index,connect){
  const first=points.length;
  for(let j=0;j<ringSize;j++){
   const [x,y]=ring[j];
   const pt=add(center,add(mult(u,x*a),mult(v,y*b)));
   const normal=unit(add(mult(u,x/a),mult(v,y/b)));
   points.push({pt,normal,tint,index});
   if(connect){
    const p=first+j,q=first+(j+1)%ringSize;
    faces.push(p-ringSize,p,q,q,q-ringSize,p-ringSize);
   }
  }
 }
 let prior;
 for(let k=0;k<=last*6;k++){
  const t=k/6,i=Math.floor(t),f=t-i,pt=sample(t);
  const w=(1-f)*weights[i]+f*weights[Math.min(last,i+1)];
  const tan=unit(vsub(sample(Math.min(last,t+.15)),sample(Math.max(0,t-.15))));
  const toward=vsub(mix(sample(Math.max(0,t-1.55)),sample(Math.min(last,t+1.55)),.5),pt);
  let u=unit(cross(tan,toward));
  if(!dot(u,u))u=unit(cross(tan,[0,1,0]));
  if(prior){
   if(dot(prior,u)<0)u=mult(u,-1);
   u=unit(mix(unit(vsub(prior,mult(tan,dot(tan,prior)))),u,.20+.52*w));
  }
  prior=u;
  section(pt,u,unit(cross(tan,u)),.41+1.01*w,.41-.18*w,w,Math.round(t)+1,k>0);
 }
 for(const [i,j] of bonds){
  const e=unit(vsub(heme[i],heme[j])),u=unit(cross(e,Math.abs(e[2])<.9?[0,0,1]:[0,1,0])),v=unit(cross(e,u));
  section(heme[i],u,v,.21,.21,-1,0,false);
  section(heme[j],u,v,.21,.21,-1,0,true);
 }
 return {points,faces,iron:heme.find(a=>a[3]==='FE')};
}
const meshes={};
const dimensions={};
function centerOf(ids){
 const all=Array.from(ids).flatMap(id=>chains[id].ca);
 const center=mult(all.reduce(add,[0,0,0]),1/all.length);
 const radius=Math.max(...all.map(p=>Math.hypot(...vsub(p,center))));
 return {center,radius};
}
function triangle(buf,zbuf,picks,stride,h,A,B,C){
 const x0=A[0],y0=A[1],dx=B[0]-x0,dy=B[1]-y0,ex=C[0]-x0,ey=C[1]-y0;
 const det=dx*ey-ex*dy;
 if(Math.abs(det)<.0001)return;
 const minX=Math.max(0,Math.ceil(Math.min(x0,B[0],C[0]))),maxX=Math.min(stride-1,Math.floor(Math.max(x0,B[0],C[0])));
 const minY=Math.max(0,Math.ceil(Math.min(y0,B[1],C[1]))),maxY=Math.min(h-1,Math.floor(Math.max(y0,B[1],C[1])));
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
  const f=((x-x0)*ey-(y-y0)*ex)/det,g=((y-y0)*dx-(x-x0)*dy)/det,d=1-f-g;
  if(f<-.00001||g<-.00001||d<-.00001)continue;
  const z=A[2]*d+B[2]*f+C[2]*g,i=y*stride+x;
  if(z<=zbuf[i])continue;
  zbuf[i]=z;
  picks[i]=Math.round(A[6]*d+B[6]*f+C[6]*g);
  for(let a=0;a<3;a++)buf[i*4+a]=A[3+a]*d+B[3+a]*f+C[3+a]*g;
  buf[i*4+3]=255;
 }
}
customElements.define('hbb-crystal',class extends HTMLElement{
 connectedCallback(){
  if(this.cv)return this.ro.observe(this);
  this.innerHTML='<canvas role="img" tabindex="0" aria-label="4HHB 实验结构。拖动或用方向键旋转，点击 β 链定位对应序列。"></canvas><span class="pin" aria-hidden="true"></span>';
  this.cv=this.firstChild;
  this.pin=this.lastChild;
  this.whole=false;
  this.reset();
  this.ro=new ResizeObserver(()=>this.queue());
  this.ro.observe(this);
  const cv=this.cv;
  cv.onpointerdown=e=>{
   if(e.button!==0)return;
   cv.setPointerCapture(e.pointerId);
   this.drag={x:e.clientX,y:e.clientY,az:this.az,el:this.el,moved:false};
  };
  cv.onpointermove=e=>{
   const d=this.drag;if(!d)return;
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(!d.moved&&Math.hypot(dx,dy)<3)return;
   d.moved=true;this.az=d.az+.015*dx;this.el=d.el-.015*dy;this.queue();
  };
  cv.onpointerup=e=>{
   const d=this.drag;this.drag=null;
   if(d&&!d.moved)this.pick(e);
   else this.changed();
  };
  cv.onpointercancel=()=>{this.drag=null;this.queue()};
  cv.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','=','-'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='Home')return this.reset();
   if(['+','=','-'].includes(e.key))return this.zoomBy(e.key==='-'?-1:1);
   this.el+=e.key==='ArrowUp'?.18:e.key==='ArrowDown'?-.18:0;
   this.az+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0;this.changed();
  };
 }
 disconnectedCallback(){this.ro?.disconnect();cancelAnimationFrame(this.frame);this.frame=null}
 changed(){this.queue();this.dispatchEvent(new Event('viewchange'))}
 reset(){this.zoom=1;this.az=.15;this.el=-.18;this.changed()}
 zoomBy(direction){this.zoom=clamp(this.zoom*Math.pow(1.2,direction),.68,2.5);this.changed()}
 select(pos,label){if(this.pos===pos&&this.label===label)return;this.pos=pos;this.label=label;this.queue()}
 queue(){
  if(this.frame||!this.isConnected)return;
  this.frame=requestAnimationFrame(()=>{this.frame=null;this.draw()});
 }
 pick(e){
  const rect=this.cv.getBoundingClientRect(),{width,height}=this.cv;
  const x=Math.floor((e.clientX-rect.left)*width/rect.width),y=Math.floor((e.clientY-rect.top)*height/rect.height);
  if(x<0||x>=width||y<0||y>=height)return;
  // Only the visible B ribbon can select a residue. Ignore heme and other chains.
  const hit=this.picks?.[y*width+x];
  if(hit)this.dispatchEvent(new CustomEvent('residue',{detail:hit}));
 }
 draw(){
  const cv=this.cv,W=cv.clientWidth,H=cv.clientHeight;
  if(!W||!H)return;
  const ids=this.whole?'ACDB':'B',model=dimensions[ids]??=centerOf(ids);
  const scale=this.zoom*Math.min(W,H)*(this.whole?.49:.50)/model.radius;
  const ratio=this.drag?.moved?1:Math.min(2.5,Math.max(2,devicePixelRatio));
  const w=Math.round(W*ratio),h=Math.round(H*ratio);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const ctx=cv.getContext('2d'),im=ctx.createImageData(w,h),z=new Float32Array(w*h).fill(-Infinity);
  const picks=this.picks=new Uint8Array(w*h);
  const ca=Math.cos(this.az),sa=Math.sin(this.az),ce=Math.cos(this.el),se=Math.sin(this.el);
  const rotate=([a,b,c])=>[ca*a+sa*c,ce*b-se*(ca*c-sa*a),se*b+ce*(ca*c-sa*a)];
  const proj=pt=>{
   const [a,b,c]=rotate(vsub(pt,model.center));
   return [W/2+scale*a,H/2-scale*b,c];
  };
  for(const id of ids){
   const mesh=meshes[id]??=makeMesh(chains[id]);
   const points=mesh.points.map(({pt,normal,tint,index})=>{
    const [x,y,d]=proj(pt),n=rotate(normal);
    const diffuse=Math.max(0,-.42*n[0]+.48*n[1]+.77*n[2]);
    const shine=Math.pow(Math.max(0,-.22*n[0]+.25*n[1]+.943*n[2]),18)*41;
    const fade=.93+.13*d/model.radius;
    const lit=(.68+.44*diffuse)*fade;
    let color=tint<0?[202,120,56]:id==='B'?(index===this.pos?[255,168,52]:mix([52,100,166],[39,150,163],(index-1)/145)):id==='D'?[121,157,192]:[184,197,217];
    if(this.whole&&id!=='B'&&tint<0)color=[189,155,128];
    return [x*ratio,y*ratio,d,...color.map(v=>v*lit+shine+10),id==='B'?index:0];
   });
   const f=mesh.faces;
   for(let i=0;i<f.length;i+=3)triangle(im.data,z,picks,w,h,points[f[i]],points[f[i+1]],points[f[i+2]]);
   if(mesh.iron){
    const [x,y,d]=proj(mesh.iron),r=scale*ratio*.81;
    for(let j=Math.max(0,Math.floor(y*ratio-r));j<=Math.min(h-1,y*ratio+r);j++)for(let i=Math.max(0,Math.floor(x*ratio-r));i<=Math.min(w-1,x*ratio+r);i++){
     const dst=((x*ratio-i)**2+(y*ratio-j)**2)/(r*r);
     if(dst<=1&&z[j*w+i]<d){z[j*w+i]=d;picks[j*w+i]=0;im.data.set([207-55*dst,91-35*dst,45,255],(j*w+i)*4)}
    }
   }
  }
  ctx.putImageData(im,0,0);
  const active=this.pos?proj(chains.B.ca[this.pos-1]):null;
  this.pin.hidden=!active||active[0]<3||active[1]<3||active[0]>W-3||active[1]>H-3;
  if(this.pin.hidden)return;
  const [x,y]=active;
  this.pin.style.left=x+'px';this.pin.style.top=y+'px';
  this.pin.classList.toggle('west',x>W-88);
  this.pin.classList.toggle('below',y<36);
  this.pin.textContent=this.label;
 }
});
})();
