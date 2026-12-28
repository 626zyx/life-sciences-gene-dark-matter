/* Offline image drawer. Local scientific figures share the existing Plotly viewer. */
(function(){
  'use strict';
  const plotURL=new URL('plotly.min.js',document.currentScript.src).href;
  const manifestScript=[...document.scripts].find(script=>/(?:^|\/)main-case-figures\.js(?:[?#]|$)/.test(script.src));
  const manifestDirectory=new URL('.',manifestScript?.src||document.currentScript.src).href;
  function assetURL(info,field){
    const value=info.item?.[field]||info[field];
    if(typeof value!=='string'||!value.trim())throw Error('Missing image '+field);
    const url=new URL(value,new URL(info._baseUrl||'.',manifestDirectory));
    if(info._assetVersion)url.searchParams.set('v',info._assetVersion);
    return url.href;
  }
  function loadImage(url){
    return new Promise((resolve,reject)=>{
      const probe=new Image();
      const finish=error=>{
        clearTimeout(timer);probe.onload=null;probe.onerror=null;
        if(error)reject(error);else resolve(url);
      };
      const timer=setTimeout(()=>finish(Error('Image load timed out')),15000);
      probe.onload=()=>finish();
      probe.onerror=()=>finish(Error('Image file unavailable'));
      probe.src=url;
    });
  }
   let loading;
  function plotter(){
    if(window.Plotly?.toImage)return Promise.resolve(window.Plotly);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');tag.src=plotURL;
      tag.onload=()=>window.Plotly?.toImage ? resolve(window.Plotly) : reject(Error('Plotly unavailable'));
      tag.onerror=()=>{loading=null;tag.remove();reject(Error('Plotly asset not found'))};
      document.head.append(tag);
    });
    return loading;
  }
  async function png(info,stack){
    const plot=await plotter();
    const {traces,layout}=window.NexoReportFigures.spec(info,stack);
    // Avoid a 2999.99999999999 width when canvas dimensions are converted to integers.
    const scale=(3000+1e-6)/layout.width;
    const node=document.createElement('div');
    node.style.cssText='position:fixed;top:0;left:-5000px;pointer-events:none;width:1200px;opacity:0';
    document.body.append(node);
    try{
      await plot.newPlot(node,traces,layout,{staticPlot:true,displayModeBar:false,responsive:false});
      return await plot.toImage(node,{format:'png',width:layout.width,height:layout.height,scale});
    }finally{plot.purge(node);node.remove()}
  }
  const cache=new Map();
  function render(info,stack){
    if(info._static)return loadImage(assetURL(info,'preview'));
    const key=JSON.stringify([info,stack]);
    if(!cache.has(key)){
      const promise=png(info,stack).catch(err=>{cache.delete(key);throw err});
      cache.set(key,promise);
      if(cache.size>28)cache.delete(cache.keys().next().value);
    }
    return cache.get(key);
  }
  const lastImage=new Map();
  function chartGroups(model,stage){
    if(model?.key==='raw'&&stage==='preparation')return [];
    const manifests=[window.NexoMainCaseFigures,...(window.NexoExtraCaseFigures||[]),...(window.NexoMockCaseFigures||[])].filter(item=>
      item&&model&&item.sample===model.sample&&item.runId===model.runId&&
      (item===window.NexoMainCaseFigures?model.key==='real':!item.exampleKey||item.exampleKey===model.key));
    if(manifests.length){
      // An empty or absent stage deliberately hides the previous main-case figures.
      const stageTableKey=stage==='annotation'?'annotation':stage==='export'?'genomes':null;
      return manifests.flatMap(manifest=>{
        const groups=manifest.stages?.[stage];
        return Array.isArray(groups)?groups.filter(group=>group&&typeof group==='object'&&
          !(model.key==='noreads'&&/coverage|depth|reads/i.test(group.figure||''))).map(group=>{
        const tableKey=group.tableKey&&model.rows?.[group.tableKey]?group.tableKey:stageTableKey;
        const order=new Map((model.rows?.[tableKey]||[]).map((row,index)=>[row.id,index]));
        return {
        ...group,
        ...(tableKey&&Array.isArray(group.items)?{items:group.items.map(item=>({...item,label:item.id}))
          .sort((a,b)=>(order.get(a.id)??Number.MAX_SAFE_INTEGER)-(order.get(b.id)??Number.MAX_SAFE_INTEGER))}:{}),
        sample:manifest.sample,runId:manifest.runId,mock:!!(group.mock||manifest.mock),_static:true,_baseUrl:manifest.baseUrl||'.',_assetVersion:manifest.assetVersion
      };}):[];});
    }
    if(model?.key!=='real')return [];
    return window.NexoReportFigures?.extras(model,stage)||[];
  }
  async function show(model,stage,owner){
    const groups=chartGroups(model,stage);if(!groups.length)return;
    const drawer=window.NexoDrawer;
    const view=document.createElement('section');view.className='nxd-picture';
    view.dataset.picture=stage;view.dataset.owner=owner;
    const key=JSON.stringify([owner,model.runId,model.sample,stage]);
    const saved=lastImage.get(key)||{tab:0,rows:{}};
    let current=Math.min(saved.tab,groups.length-1),request=0;
    const tabs=groups.length>1?'<div class="nxd-image-tabs" role="tablist" aria-label="图片类型">'+
      groups.map((g,i)=>'<button type="button" role="tab" data-figure="'+(g.figure||'overview')+'" id="nx-fig-'+i+'" aria-controls="nx-img-panel">'+(g.mock?g.label.replace(/\s*[·｜|]\s*演示数据\s*$/,''):g.label)+(g.items?'<small>'+g.items.length+'</small>':'')+(g.mock?'<span class="nxd-mock-badge">演示数据</span>':'')+'</button>').join('')+'</div>':'';
    view.innerHTML='<header class="nxd-head"><b></b>'+
      '<a hidden><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>下载图片</a></header>'+tabs+
      '<div id="nx-img-panel"'+(groups.length>1?' role="tabpanel"':'')+'><p class="nxd-scope"></p>'+
      '<p class="nxd-mock-notice" hidden></p>'+
      '<div class="nxd-image-pick" hidden><select></select><div>'+
      '<button type="button" aria-label="上一张" title="上一张">‹</button><output></output>'+
      '<button type="button" aria-label="下一张" title="下一张">›</button></div></div>'+
      '<div class="nxd-picture-body"><span role="status">正在生成图片…</span><img hidden></div></div>';
    const one=sel=>view.querySelector(sel);
    const a=one('a'),img=one('img'),note=one('[role=status]'),picker=one('.nxd-image-pick'),sel=one('select'),panel=one('#nx-img-panel');
    const choices=[...view.querySelectorAll('[role=tab]')],[back,next]=picker.querySelectorAll('button');
    one('b').textContent=stage==='export'?'最终结果':model.stages.find(st=>st.id===stage)?.name||'材料准备';
    drawer.show({key:'image-'+key,title:groups[current].title,node:view,kind:'picture'});
    async function switchTo(tab,index=saved.rows[tab]||0,resize=false){
      const token=++request;
      const active=()=>view.isConnected&&token===request;
      current=tab;
      const group=groups[tab],items=group.items||[];
      index=Math.max(0,Math.min(index,items.length-1));
      const item=items[index]||null;
      const info={...group,item};delete info.items;
      saved.tab=tab;saved.rows[tab]=index;lastImage.set(key,saved);
      choices.forEach((b,i)=>{
        b.setAttribute('aria-selected',String(tab===i));b.tabIndex=tab===i?0:-1;
        if(tab===i)panel.setAttribute('aria-labelledby',b.id);
      });
      panel.dataset.chart=info.figure||'overview';
      panel.dataset.static=String(!!info._static);
      panel.dataset.source=info.mock?'mock':'saved';
      if(!resize){
        drawer.body.scrollTop=0;
        a.hidden=true;a.removeAttribute('href');img.hidden=true;note.hidden=false;
        picker.hidden=items.length<2;
        note.textContent=info._static?'正在加载图片…':'正在生成图片…';
        if(item){
          if(sel.dataset.page!==String(tab)){
            sel.replaceChildren(...items.map((r,i)=>new Option(r.label||r.id,String(i))));
            sel.dataset.page=String(tab);
          }
          sel.setAttribute('aria-label',info.selector);sel.title=item.id;
          sel.selectedIndex=index;back.disabled=index===0;next.disabled=index===items.length-1;
          one('output').value=(index+1)+' / '+items.length;
        }
        one('.nxd-scope').textContent=group.scope;
        const provenance=one('.nxd-mock-notice');
        provenance.hidden=!info.mock;
        provenance.textContent=info.mock?'演示数据：'+(item?.sourceNote||group.sourceNote||'本次测试包未保存相关数据，以下图片用于演示，不是本次运行的科研结论。').replace(/^演示数据[：:]\s*/,''):'';
        drawer.body.closest('aside')?.setAttribute('aria-label','图片预览，'+info.title);
      }
      const compact=view.clientWidth<840;
      try{
        const url=await render(info,compact);
        if(!active())return;
        const alt=info._static?(item?.description||item?.alt||info.description||info.alt||info.title):
          info.alt||(item?item.id+' · '+(item.type||'结构域分布'):info.title);
        img.alt=info._static?alt:info.title+'。'+alt;
        img.src=url;
        if(!info._static)await img.decode();
        if(!active())return;
        note.hidden=true;img.hidden=false;img.dataset.figure=info.figure||'overview';
        const basename=[info.mock?'演示数据':'',info.sample,info.runId===info.sample?'':info.runId,info.title,item?.id].filter(Boolean).join('_').replace(/[\\/:*?"<>|]/g,'-');
        a.download=basename+'.png';
        const link=info._static?await loadImage(assetURL(info,'download')):(compact?await render(info,false):url);
        const extension=info._static?(/\.(png|svg|jpe?g|webp)$/i.exec(new URL(link).pathname)?.[1].toLowerCase()||'png'):'png';
        if(active()){
          a.download=basename+'.'+extension;
          a.href=link;a.hidden=false;
        }
      }catch(error){
        if(!active())return;
        if(info._static){
          a.hidden=true;a.removeAttribute('href');note.hidden=false;
          note.textContent=img.hidden?'无法加载图片。请确认 Demo 已完整解压，图片文件保留在原目录。':
            '图片已显示，但下载文件暂时无法读取。请确认 Demo 的图片文件已完整解压。';
        }else if(img.hidden)note.textContent='暂时无法显示这张图片。';
        else {a.href=img.src;a.hidden=false}
        console.error(error);
      }
    }
    choices.forEach((b,i)=>{
      b.onclick=()=>{if(current!==i)switchTo(i)};
      b.onkeydown=e=>{
        const to=({ArrowLeft:(i+choices.length-1)%choices.length,ArrowRight:(i+1)%choices.length,Home:0,End:choices.length-1})[e.key];
        if(typeof to==='number'){e.preventDefault();choices[to].focus();choices[to].click()}
      };
    });
    sel.onchange=()=>switchTo(current,sel.selectedIndex);
    back.onclick=()=>{if(sel.selectedIndex>0)switchTo(current,sel.selectedIndex-1)};
    next.onclick=()=>{if(sel.selectedIndex+1<sel.length)switchTo(current,sel.selectedIndex+1)};
    let compact=view.clientWidth<840;
    const watch=new ResizeObserver(()=>{
      if(!view.isConnected){watch.disconnect();return}
      if(!view.clientWidth||compact===(view.clientWidth<840))return;
      compact=!compact;
      switchTo(current,saved.rows[current],true);
    });
    watch.observe(view);
    await switchTo(current);
  }
  window.NexoStagePictures=Object.freeze({available:(model,stage)=>chartGroups(model,stage).length>0,titles:(model,stage)=>chartGroups(model,stage).map(group=>group.title),show});
})();
