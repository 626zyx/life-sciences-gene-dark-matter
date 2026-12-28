/* View-only adapters. Each call is confined to one validated results directory. */
(function(root){
 'use strict';
 const list=Array.isArray,own=(o,k)=>o!=null&&Object.hasOwn(o,k);
 const int=v=>Number.isSafeInteger(v)&&v>=0;
 const num=v=>typeof v==='number'?v:(typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)?Number(v):NaN);
 const valid=v=>Number.isFinite(v)&&v>=0;
 const unique=(rows,key)=>rows.every(r=>typeof r?.[key]==='string'&&r[key].trim().length>0)&&new Set(rows.map(r=>r[key])).size===rows.length;
 const clean=v=>typeof v==='string'&&/^[A-Za-z0-9_.:|-]{1,180}$/.test(v);
 const dbs=['Pfam','ProSiteProfiles','ProSitePatterns','PRINTS','NCBIfam','VFAM'];
 const colors=['#1C6682','#259889','#ED9E53','#7889AA','#B8778B','#5569A0'];
 const levels={COMPLETE:{name:'完整',color:'#168278'},NEAR_COMPLETE:{name:'接近完整',color:'#68B6A3'},
   PARTIAL:{name:'部分完整',color:'#4775A9'},UNKNOWN:{name:'未确定',color:'#C6D2E0'}};
 const fmt=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
 const pc=(x,n)=>(100*x/n).toFixed(1)+'%';
 function quality(v){
   const q=v.data.qc;
   if(!q||!v.sources.qc)return [];
   const lines=[];
   for(const [idx,k] of ['read1_before_filtering','read1_after_filtering','read2_before_filtering','read2_after_filtering'].entries()){
     const f=q[k];if(!f)continue;
     const values=f.quality_curves?.mean;
     if(!list(values)||!values.length||values.length!==f.total_cycles||!values.every(valid))continue;
     lines.push({name:['R1 质控前','R1 质控后','R2 质控前','R2 质控后'][idx],color:['#86A4C7','#1F557F','#9CCBC0','#147C6F'][idx],dash:idx%2?'solid':'dot',values});
   }
   if(!lines.length)return [];
   return [{figure:'quality',title:'逐周期平均质量',label:'平均质量',scope:'按测序周期对比各组读段的平均质量值。',lines,alt:lines.map(r=>r.name+' '+r.values.length+' 个周期').join('，')}];
 }
 function lengthChart(v,key){
   const rows=v.reports[key]?.rows;
   if(!rows?.length||!v.sources[key])return [];
   const seq=key==='assembly',id=seq?'contig_id':'header';
   if(!unique(rows,seq?'choice_key':id))return [];
   const lengths=new Map();
   for(const row of rows){
     const n=num(row.length),k=row[id];
     if(!int(n)||n<1||typeof k!=='string'||!k.trim()||lengths.has(k)&&lengths.get(k)!==n)return [];
     lengths.set(k,n);
   }
   const values=[...lengths.values()],total=values.length;
   const limits=[500,1000,2000,5000,10000,Infinity];
   const cats=['＜500','500–999','1,000–1,999','2,000–4,999','5,000–9,999','≥10,000'];
   const bins=cats.map(name=>({name,count:0}));
   for(const n of values)bins[limits.findIndex(t=>n<t)].count++;
   const scope=seq?(rows.length===total?'共 '+total+' 条组装序列，按长度区间计数。':'共 '+rows.length+' 条映射，按组装序列编号去重后统计 '+total+' 条序列。'):'按候选序列表中的 '+total+' 条记录统计，每条序列只计一次。';
   return [{figure:seq?'assemblyLength':'candidateLength',title:seq?'组装序列长度分布':'候选序列长度分布',label:'长度分布',scope,
    rows:bins,total,axis:'序列长度（nt）',unit:'序列数（条）',alt:bins.map(b=>b.name+' nt，'+b.count+' 条').join('；')}];
 }
 function coverage(v){
   const rows=v.reports.assembly?.rows,c=v.data.coverage;
   if(!v.sources.coverage||!v.sources.assembly||!rows?.length||!list(c)||!unique(rows,'choice_key'))return [];
   const byId=new Map(),lengths=new Map();
   for(const r of rows){
     const n=num(r.length),key=r.contig_id;
     if(!int(n)||!n||typeof key!=='string'||!key.trim()||lengths.has(key)&&lengths.get(key)!==n)lengths.set(key,null);
     else lengths.set(key,n);
   }
   for(const r of c)byId.set(r.contig_id,byId.has(r.contig_id)?null:r);
   const points=[];
   let order=0;for(const [id,n] of lengths){
     order++;
     const r=byId.get(id);if(!n||!r)continue;
     const pct=num(r.coverage_pct),mean=num(r.mean_depth);
     if(valid(pct)&&pct<=100&&valid(mean))points.push({id,pct,mean,order});
   }
   if(!points.length)return [];
   return [{figure:'coverage',title:'组装序列覆盖概况',label:'覆盖概况',points,size:lengths.size,
       scope:(points.length===lengths.size?'共 '+points.length+' 条组装序列。':lengths.size+' 条组装序列中有 '+points.length+' 条能匹配覆盖汇总。')+'上下两图的同一序号指同一条序列。',alt:points.length+' 条组装序列的覆盖率与平均深度'}];
 }
 function frequency(v,stage){
   const a=v.reports[stage];if(!a?.rows.length||!v.sources[stage]||!unique(a.rows,a.pk))return [];
   const alt=a.kind==='altAnnotation';
   const field=alt?'standard_interpro_hit_count':'hit_count';
   const map=new Map();
   for(const item of a.rows){const val=num(item[field]);if(!int(val))return [];map.set(val,(map.get(val)||0)+1)}
   const counts=[...map].sort((a,b)=>a[0]-b[0]).map(([n,count])=>({name:String(n),count}));
   const total=a.rows.length;
   return [{figure:'hitCounts',title:alt?'蛋白记录的 InterPro 命中次数分布':'蛋白记录的六库命中次数分布',
     label:'命中次数',scope:
      '共 '+total+' 条蛋白记录，按每条记录的'+(alt?'标准 InterPro ':'六库')+'命中次数分组。',rows:counts,total,
     axis:'每条蛋白的命中次数（次）',unit:'蛋白记录数（条）',
     alt:counts.map(c=>c.name+' 对应 '+c.count+' 条').join('，')}];
 }
 function databases(v){
   const a=v.reports.annotation,h=v.data.hits;
   if(!v.sources.hits||!v.sources.annotation||a?.kind!=='annotation'||!a.rows?.length||!unique(a.rows,'protein_id')||!list(h))return [];
   if(v.sources.hits.file!==v.sources.annotation.file.replace(/protein_annotation_status\.tsv$/,'annotation_hits.tsv'))return [];
   const hitMap=new Map(a.rows.map(r=>[r.protein_id,0]));
   const sums=dbs.map(name=>({name,hits:0,keys:new Set()}));
   for(const r of h){
     const j=dbs.indexOf(r.analysis);
     if(j===-1||!hitMap.has(r.protein_id))return [];
     hitMap.set(r.protein_id,hitMap.get(r.protein_id)+1);
     sums[j].hits++;sums[j].keys.add(r.protein_id);
   }
   if(!a.rows.every(r=>num(r.databases_completed)===6&&num(r.hit_count)===hitMap.get(r.protein_id)))return [];
   const rows=sums.map(s=>({name:s.name,hits:s.hits,proteins:s.keys.size}));
   return [{figure:'databases',title:'六库注释命中统计',label:'六库命中',rows,total:a.rows.length,
    scope:a.rows.length+' 条蛋白记录共 '+h.length+' 次命中。同一条蛋白可命中多个库。',alt:rows.map(r=>r.name+' '+r.hits+' 次，'+r.proteins+' 条蛋白').join('，')}];
 }
 function completeness(v){
   const rows=v.reports.labeling?.rows,r=v.data.receipt;
   let number={},total,origin;
   if(v.reports.labeling){
     if(!v.sources.labeling||!rows?.length||!unique(rows,'species_id')||rows.some(x=>!own(levels,x.level)))return [];
     total=rows.length;for(const row of rows)number[row.level]=(number[row.level]||0)+1;origin='明细表';
   }else{
     if(!v.sources.receipt||!r||r.status!=='complete'||!int(r.records)||!r.records||!r.completeness_counts)return [];
     const t=r.completeness_counts;
     if(!Object.keys(t).every(k=>own(levels,k)&&int(t[k]))||Object.values(t).reduce((a,b)=>a+b,0)!==r.records)return [];
     total=r.records;number=t;origin='阶段汇总';
   }
   const counts=Object.keys(levels).filter(k=>k!=='NEAR_COMPLETE'||number[k]).map(k=>({...levels[k],count:number[k]||0}));
   const top=counts.reduce((a,b)=>a.count>=b.count?a:b);
   return [{figure:'completeness',title:'候选基因组完整度分布',label:'完整度',total,counts,origin,
       scope:origin+'共 '+total+' 条。'+top.name+' '+top.count+' 条，占 '+pc(top.count,total)+'。',alt:counts.map(c=>c.name+' '+c.count+' 条').join('，')}];
 }
 function tracks(v){
   const g=v.reports.genomes?.rows,c=v.reports.contigs?.rows,domains=v.data.domains;
   if(!['complete','partial'].includes(v.finalState)||!v.sources.genomes||!v.sources.contigs||!v.sources.manifest||!g?.length||!c?.length||!list(domains))return [];
   const items=[];
   for(const row of g){
     const id=row.genome_id;
     if(!clean(id)||row.sample_id!==v.sample||g.filter(a=>a.genome_id===id).length!==1)continue;
     const cs=c.filter(t=>t.sample_id===v.sample&&t.genome_id===id);
     if(!cs.length||!unique(cs,'contig_id'))continue;
     const features=[];let ok=true;
     for(const seq of cs){
       const match=domains.filter(t=>t.sample_id===v.sample&&t.genome_id===id&&t.contig_id===seq.contig_id);
       if(match.length!==1||!clean(seq.contig_id)){ok=false;break}
       const ref=match[0];
       if(!list(ref.cds)||ref.n_cds!==seq.n_cds||ref.cds.length!==seq.n_cds||!unique(ref.cds,'cds_id')){ok=false;break}
       for(const [i,cds] of ref.cds.entries()){
         const hits=[];
         for(const [j,db] of dbs.entries()){
           const values=cds.annotation?.[db];if(!list(values))continue;
           for(const hit of values){
             const from=num(hit.aa_start),to=num(hit.aa_end);
             if(hit.coordinate_system!=='protein_1_based_closed'||!int(from)||from<1||!int(to)||from>to||!clean(hit.signature_acc))continue;
             hits.push({db,acc:hit.signature_acc,from,to,color:colors[j]});
           }
         }
         if(hits.length)features.push({contig:seq.contig_id,index:i+1,hits});
       }
     }
     if(ok&&features.length)items.push({id,features});
   }
   return items.length?[{figure:'tracks',title:'蛋白结构域分布',label:'蛋白结构域',selector:'选择基因组',items,
    scope:g.length+' 条交付基因组中，'+items.length+' 条有结构域位置记录。按蛋白分别展示。'}]:[];
 }
 function assembly(v){
   const result=coverage(v);
   return result.length?result:lengthChart(v,'assembly');
 }
 const providers={preparation:[quality],discovery:[v=>lengthChart(v,'discovery')],assembly:[assembly],
  annotation:[databases,v=>frequency(v,'annotation')],labeling:[completeness],export:[tracks]};
 function extras(m,stage){
   const v=m?.resultView;
   if(!v||v.schema!==2||!v.sample||!v.runId||m.sample!==v.sample||m.runId!==v.runId||!v.sources||!v.data||!v.reports||
     !own(providers,stage)||(v.scope!=='all'&&stage!==v.scope)||!clean(v.sample))return [];
   const result=[];
   const sources=Object.fromEntries(Object.entries(v.sources).filter(([key,f])=>
     f?.sample===v.sample&&f.runId===v.runId&&typeof f.file==='string'&&/^[a-f0-9]{64}$/.test(f.sha256)&&
     (!v.reports[key]||v.reports[key].filename===f.file)));
   const input={...v,sources};
   for(const get of providers[stage])try{for(const item of get(input))result.push({...item,sample:v.sample,runId:v.runId})}catch{ /* each independent view can be unavailable */ }
   return result;
 }
 const ink='#0f1f36',muted='#50627b',line='#dfe6ee',steel='#315b83',teal='#287f82';
 const family='"Microsoft YaHei","PingFang SC","Noto Sans SC",Arial,sans-serif';
 const text=(s,x,y,size=17,opts={})=>({text:s,x,y,xref:'paper',yref:'paper',xanchor:'center',yanchor:'middle',showarrow:false,
   font:{family,size,color:ink},...opts});
 const ax={fixedrange:true,ticks:'outside',ticklen:5,tickcolor:'#708298',linecolor:'#8090a2',showline:true,showgrid:true,
   gridcolor:line,griddash:'dash',zeroline:false,tickfont:{family,size:16,color:muted}};
 const label=t=>({text:t,font:{family,size:17,color:muted},standoff:12});
 const title=(w,h,titleText,sub,top=106,bottom=64)=>({
   width:w,height:h,margin:{l:20,r:20,t:top,b:bottom,pad:0,autoexpand:false},
   paper_bgcolor:'#fff',plot_bgcolor:'#fff',hovermode:false,showlegend:false,
   font:{family,size:17,color:ink},separators:'.,',
   annotations:[text('<b>'+titleText+'</b>',.5,1+(top-28)/(h-top-bottom),w>=1000?27:24),
      text(sub,.5,1+(top-65)/(h-top-bottom),w>=1000?17:16,{font:{family,size:w>=1000?17:16,color:muted}})]
 });
 function dbPlot(info,small){
   const layout=title(small?800:1200,small?640:554,info.title,info.sample+'　·　统计范围为 '+info.total+' 条蛋白记录',143,small?134:108);
   const rows=info.rows;
   const longest=Math.max(1,...rows.flatMap(r=>[r.hits,r.proteins]));
   const keys=rows.map(r=>r.name);
   layout.annotations.push(text('命中次数',.245,1.056,17,{xanchor:'left'}),text('命中蛋白数（去重）',.56,1.056,17,{xanchor:'left'}));
   const swatch=(x,c)=>({type:'rect',xref:'paper',yref:'paper',x0:x-.03,x1:x-.01,y0:1.039,y1:1.078,fillcolor:c,line:{width:0}});
   layout.shapes=[swatch(.245,'#286483'),swatch(.56,'#A0AFC1')];
   layout.xaxis={...ax,type:'category',domain:[.08,.986],showgrid:false,tickangle:small?-38:-22,tickfont:{family,size:small?15:16,color:ink},tickvals:keys,ticktext:keys};
   layout.yaxis={...ax,range:[0,Math.ceil(longest*1.2)],dtick:Math.max(1,Math.ceil(longest/5)),title:label('计数'),domain:[.01,.96]};
   layout.barmode='group';layout.bargap=.27;layout.bargroupgap=.07;
   const traces=['hits','proteins'].map((k,i)=>({type:'bar',x:keys,y:rows.map(r=>r[k]),text:rows.map(r=>String(r[k])),textposition:'outside',
     marker:{color:i?'#A0AFC1':'#286483'},textfont:{size:16,color:ink},constraintext:'none',hoverinfo:'skip'}));
   return {layout,traces};
 }
 function paperSheet(w,h){
   const layout={width:w,height:h,margin:{l:0,r:0,b:0,t:0,pad:0,autoexpand:false},font:{family,size:16,color:ink},
     paper_bgcolor:'#fff',plot_bgcolor:'#fff',hovermode:false,showlegend:false,
     annotations:[],shapes:[],xaxis:{visible:false,range:[0,1],fixedrange:true},yaxis:{visible:false,range:[0,1],fixedrange:true}};
   const put=(s,x,y,size=16,color=ink,anchor='left')=>layout.annotations.push(text(s,x/w,1-y/h,size,{xanchor:anchor,font:{family,size,color}}));
   const block=(l,t,r,b,fill)=>layout.shapes.push({type:'rect',xref:'paper',yref:'paper',x0:l/w,x1:r/w,y0:1-b/h,y1:1-t/h,fillcolor:fill,line:{width:0}});
   const traces=[{type:'scatter',mode:'markers',x:[0,1],y:[0,1],marker:{opacity:0},hoverinfo:'skip'}];
   return {traces,layout,put,block};
 }
 function levelPlot(info,small){
   const w=small?750:1120,h=small?315:346;
   const {traces,layout,put,block}=paperSheet(w,h);
   const pad=small?18:32,width=w-pad*2;
   put('<b>'+info.title+'</b>',pad,small?33:42,small?24:28);
   put(info.sample,w-pad,small?34:43,small?16:18,muted,'right');
   const total=info.total,discrete=total<=45;
   put(info.origin+'共 '+total+' 条'+(discrete?'　·　每格代表 1 条候选基因组记录':''),pad,small?74:86,small?17:19,muted);
   const step=width/total,top=small?109:127;
   const labels=info.counts;
   let offset=0;
   for(const row of labels){
     if(discrete){
       for(let j=0;j<row.count;j++){
         const x=pad+(offset+j)*step;
         block(x+1.7,top,x+step-1.7,top+(small?42:48),row.color);
       }
     }else if(row.count)block(pad+offset*step,top,pad+(offset+row.count)*step-2,top+45,row.color);
     offset+=row.count;
   }
   labels.forEach((row,i)=>{
     const x=pad+i*width/labels.length+(i?12:0);
     if(i)block(x-22,top+83,x-21,top+168,'#e0e7ee');
     block(x,top+89,x+13,top+102,row.color);
     put(row.name,x+21,top+95,small?18:20,muted);
     const cnt=fmt(row.count);
     put('<b>'+cnt+'</b>',x-2,top+142,small?33:37);
     put('条　'+pc(row.count,info.total),x+cnt.length*(small?21:24)+5,top+145,small?17:20,muted);
   });
   return {traces,layout};
 }

 function bars(info,small){
   const {rows,total}=info;
   const distribution=/Length$/.test(info.figure);
   const layout=title(small?750:1100,small?510:580,info.title,info.sample+'　·　共 '+fmt(total)+' 条',112,small?90:92);
   const max=Math.max(...rows.map(r=>r.count));
   layout.margin.l=small?88:100;layout.margin.r=35;
   layout.xaxis={...ax,showgrid:false,title:label(info.axis),tickfont:{family,size:small?15:18,color:muted},automargin:false,
     range:[-.6,rows.length-.4],tickvals:rows.map((_,i)=>i),ticktext:rows.map(r=>r.name),tickangle:0};
   layout.yaxis={...ax,title:label(info.unit),range:[0,max*1.17+.25],dtick:Math.max(1,Math.ceil(max/5)),tickformat:',d'};
   // Spacing reflects ordered categories. No density or interpolation is implied.
   const traces=[{type:'bar',x:rows.map((_,i)=>i),y:rows.map(r=>r.count),width:Math.min(.62,rows.length*.14),
     text:rows.map(r=>String(r.count)),textposition:'outside',textfont:{size:small?19:21,color:ink},constraintext:'none',
     marker:{color:distribution?'#316E8B':'#218A83'},hoverinfo:'skip',cliponaxis:false}];
   return {layout,traces};
 }
 function curve(info,small){
   const {lines}=info;
   const layout=title(small?760:1120,small?510:580,info.title,info.sample,137,84);
   layout.margin.l=90;layout.margin.r=40;layout.showlegend=true;
   layout.legend={orientation:'h',x:.5,xanchor:'center',y:1.03,yanchor:'bottom',font:{family,size:small?16:18}};
   const len=Math.max(...lines.map(l=>l.values.length));
   const ticks=[1];for(let k=10;k<=len;k+=Math.max(10,Math.ceil(len/60)*10))ticks.push(k);
   layout.xaxis={...ax,title:label('测序周期'),range:[1,Math.max(2,len)],tickvals:ticks,showgrid:false};
   layout.yaxis={...ax,title:label('平均质量值（Q）'),nticks:6};
   const traces=lines.map(l=>({type:'scatter',mode:l.values.length===1?'markers':'lines',name:l.name,
     x:l.values.map((_,i)=>i+1),y:l.values,line:{shape:'linear',simplify:false,color:l.color,dash:l.dash,width:3.1},hoverinfo:'skip'}));
   return {layout,traces};
 }
 function coveragePlot(info,small){
   const pts=info.points;
   const log=pts.every(r=>r.mean>0)&&Math.max(...pts.map(r=>r.mean))/Math.min(...pts.map(r=>r.mean))>=100;
   const layout=title(small?754:1120,small?594:670,info.title,info.sample+'　·　按组装表中序列首次出现的顺序排列',115,79);
   layout.margin.l=94;layout.margin.r=41;
   const ids=pts.map(r=>r.order),end=info.size;
   const xticks=[1];
   const jump=Math.max(2,Math.ceil(end/10));
   for(let n=jump;n<=end;n+=jump)xticks.push(n);
   const shared={...ax,range:[.3,end+.7],tickvals:xticks,showgrid:false};
   layout.xaxis={...shared,showticklabels:false,ticks:'',anchor:'y'};
   layout.xaxis2={...shared,title:label('组装序列序号'),anchor:'y2'};
   layout.yaxis={...ax,domain:[.64,.97],anchor:'x',title:label('覆盖率（%）'),range:[0,110],dtick:25};
   layout.yaxis2={...ax,domain:[0,.46],anchor:'x2',type:log?'log':'linear',nticks:5,rangemode:log?'normal':'tozero',title:label('平均深度（×）')};
   if(log){
     const mag=pts.map(r=>Math.log10(r.mean)),lo=Math.floor(Math.min(...mag)),hi=Math.ceil(Math.max(...mag));
     const ticks=[];for(let m=lo;m<=hi;m+=Math.max(1,Math.ceil((hi-lo)/6)))ticks.push(10**m);
     layout.yaxis2.range=[lo-.03,hi+.1];
     layout.yaxis2.tickvals=ticks;layout.yaxis2.ticktext=ticks.map(v=>v.toLocaleString('en-US',{maximumSignificantDigits:3}));
     layout.annotations.push(text('对数刻度',.005,.533,16,{xanchor:'left',font:{family,size:16,color:muted}}));
   }
   const traces=[
     {type:'bar',x:ids,y:pts.map(r=>r.pct),marker:{color:'#41998F'},width:.66,hoverinfo:'skip'},
     {type:'scatter',mode:'markers',xaxis:'x2',yaxis:'y2',x:ids,y:pts.map(r=>r.mean),marker:{color:'#2C638B',size:small?11:12},hoverinfo:'skip'}
   ];
   return {traces,layout};
 }
 function domainPlot(info,small){
   const {features,id}=info.item;
   const w=small?800:1160,p=small?20:36;
   const height=features.reduce((sum,f)=>sum+87+f.hits.length*34,0)+146;
   const {traces,layout,put,block}=paperSheet(w,height);
   put('<b>'+info.title+'</b>',p,32,small?25:29);
   put(info.sample,w-p,33,small?16:19,muted,'right');
   put(id,p,75,small?17:19,muted);
   put('命中区间（aa）',w-p,75,17,muted,'right');
   let top=103;
   const left=small?255:305,right=w-p-(small?121:156);
   for(const item of features){
     const max=Math.max(...item.hits.map(h=>h.to));
     block(p,top,w-p,top+1.3,'#DAE3ED');
     put('<b>'+item.contig+' · CDS '+item.index+'</b>',p,top+25,small?17:19);
     const mark=top+55;
     block(left,mark,right,mark+1.5,'#8FAFC1');
     put('1',left,mark-12,14,muted,'center');
     if(max>1)put(fmt(max),right,mark-12,14,muted,'center');
     const x=offset=>left+(right-left)*offset/max;
     item.hits.forEach((hit,j)=>{
       const y=top+82+j*34,name=hit.db+' · '+hit.acc;
       put(name,p,y,small&&name.length>21?14:16,muted);
       block(left,y-1,right,y+1,'#E1E9F0');
       // 1-based inclusive coordinates. The right limit is the last observed hit, not a protein length.
       block(x(hit.from-1),y-7,x(hit.to),y+7,hit.color);
       put(fmt(hit.from)+'–'+fmt(hit.to),w-p,y,small?16:18,ink,'right');
     });
     top+=87+item.hits.length*34;
   }
   put('每条蛋白独立标尺，右端为该蛋白最后一个命中位置。',p,height-22,small?15:17,muted);
   return {traces,layout};
 }
 function spec(info,small=false){
   const renderer={quality:curve,candidateLength:bars,assemblyLength:bars,coverage:coveragePlot,hitCounts:bars,
     databases:dbPlot,completeness:levelPlot,tracks:domainPlot}[info.figure];
   if(!renderer)throw Error('没有对应的图形');
   return renderer(info,small);
 }
 root.NexoReportFigures=Object.freeze({extras,spec});
})(typeof window==='undefined'?globalThis:window);
