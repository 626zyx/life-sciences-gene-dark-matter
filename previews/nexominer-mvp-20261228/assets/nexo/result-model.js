/* One verified result directory supplies the entire conversation. */
(function(root){
 'use strict';
 const F=root.NexoFields,D=F.readOnly(root.NEXO_DATA);
 const views=F.readOnly(root.NexoResultViews);
 const ends=['genomes','contigs','rdrps'];
 const names={preparation:'输入预处理',discovery:'候选序列',assembly:'组装序列',segmentDemo:'节段配对示例',annotation:'蛋白注释',labeling:'完整度评估记录',rdrpLabels:'RdRp 分类与新颖性',genomes:'基因组',contigs:'序列与蛋白注释',rdrps:'RdRp 位点'};
 const labels={preparation:'输入预处理',discovery:'候选发现',assembly:'组装与节段配对',annotation:'蛋白功能注释',labeling:'分类、新颖性与完整度评估',export:'最终结果'};
 const loading={preparation:'正在整理质控、组装与注释准备结果',discovery:'正在整理候选序列清单',assembly:'正在核对组装序列及其来源',annotation:'正在汇总蛋白记录和注释结果',labeling:'正在核对完整度记录',export:'正在核对交付清单和结果文件'};
 const catalog={
   real:['完整分析','案例回放','组装文件、注释表和质控读段','查看各步记录与三份最终结果','请分析样本 '+D.meta.sampleId+'，展示各阶段产物，并汇总最终结果。','nx-real-case'],
   ...(root.NexoExtraCaseUI?.catalog||{})
 };
 const col=(key,label,filter='',target='')=>({key,label,filter,target});
 const sets=F.real;
 const discoveryTable='候选序列表';
 const describe=(v,id,plots,available)=>{
   const rows=v.reports[id]?.rows||[],q=v.data.qc?.summary;
   const n=rows.length;
   const unique=new Set(rows.map(r=>r.contig_id)).size;
   const r=v.reports;
   if(id==='preparation')return '已完成质控与输入准备：全量组装 '+v.data.preparation.assembly_contigs.toLocaleString('zh-CN')+' 条序列。';
   if(id==='export'){
     if(v.finalState==='pending')return '尚未取得已核验的交付文件。';
     if(available.length===3)return '已核对 '+r.genomes.rows.length+' 条基因组记录、'+r.contigs.rows.length+' 条组装序列和 '+r.rdrps.rows.length+' 个 RdRp 位点。';
     return available.length?'已核对 '+available.length+' 份交付文件。':'暂未取得可核对的交付文件。';
   }
   if(id==='labeling'&&!r.labeling&&v.data.receipt)return '已提供 '+v.data.receipt.records+' 个评估对象、'+v.data.receipt.members+' 个 RdRp 成员的汇总；未附逐条明细。';
   if(id==='labeling'&&!r.labeling&&plots.length)return '完整度汇总包含 '+plots[0].total+' 条记录，本次未附明细。';
   if(!r[id])return id==='discovery'?'未附候选序列明细。':id==='annotation'?'未附蛋白注释明细。':'本次回放未附该阶段的结果文件。';
   if(!n)return '文件中没有记录。';
   if(id==='discovery')return '候选序列表共 '+n+' 条记录。';
   if(id==='assembly'){
     const coverage=plots.find(p=>p.figure==='coverage');
     const hasReads=v.data.inputs?.some(f=>/读段/.test(f.label));
     if(coverage&&unique===n&&coverage.points.length===n)return n+' 条组装序列均有覆盖率和平均深度记录。';
     return (unique===n?'共 '+n+' 条组装序列':'共 '+n+' 条映射，对应 '+unique+' 条组装序列')+
       (coverage?'，其中 '+coverage.points.length+' 条有覆盖汇总。':hasReads?'，本次未附覆盖汇总。':'，本次未提供读段。');
   }
   if(id==='annotation'){
     if(r.annotation.kind==='altAnnotation'){
       const hit=rows.filter(x=>Number(x.standard_interpro_hit_count)>0).length;
       return '共 '+n+' 条蛋白记录，'+hit+' 条标准 InterPro 命中大于 0；本包未附结构域坐标。';
     }
     const hit=rows.filter(x=>x.status==='annotated').length;
     const no=rows.filter(x=>x.status==='no_hit').length;
     return '共 '+n+' 条蛋白记录，'+hit+' 条已注释'+'，'+no+' 条无命中。';
   }
   if(id==='labeling')return '共 '+n+' 条完整度评估记录'+(r.rdrpLabels?'，'+r.rdrpLabels.rows.length+' 条 RdRp 分类与新颖性记录':'')+'。';
   return '共 '+n+' 条记录。';
 };
 function create(v,definition,key){
   const [entry,source,material,outcome,prompt,session]=definition;
   const {runId,sample}=v;
   const singleKey=v.scope==='all'?null:v.scope;
   const display=root.NexoMockCaseUI?.overlay(v,key)||{reports:v.reports,hasMock:false};
   const reports=display.reports;
   const rows=Object.fromEntries(Object.entries(reports).map(([id,t])=>[id,t.rows.map((raw,i)=>({id:raw[t.pk],raw,uiOrder:i+1}))]));
   const availableFinal=['complete','partial'].includes(v.finalState)||display.demoFinalState==='mock'?ends.filter(k=>reports[k]):[];
   const definitionInfo=root.NexoExtraCaseUI?.definitions[key];
   const stageSummaries=root.NexoExtraCaseUI?.summaries(key)||{};
   const model={key,runId,sample,reports,rows,singleKey,availableFinal,entry,source,material,outcome,prompt,session,
     title:entry+' · '+source,previousTitles:['完整主链 · 实跑回放','病毒暗物质挖掘 · 结果回放'],resultView:v,
     hasMock:display.hasMock,demoFinalState:display.demoFinalState,demoFinalReason:display.demoFinalReason,
     stageSummaries,sourceLabel:definitionInfo?.sourceLabel||'真实运行 · 完整结果',
     range:definitionInfo?.range||'五阶段结果与最终三份交付',provenanceNote:definitionInfo?.note||''};
   if(display.hasMock){
     model.sourceLabel+=(model.sourceLabel?' · ':'')+'含演示数据';
     if(display.demoFinalState==='mock')model.provenanceNote='来源：'+sample+' 原始双端 reads 运行。预处理与中间结果使用本次已保存数据；最终三份交付为目标 v2 接口演示，当前镜像最终导出待修复/复验。';
     model.provenanceNote+=' 缺失明细以明确标记的演示数据补充，仅展示交互，不代表本次真实运行结果。';
   }
   const inputKeys=singleKey?Object.keys(reports):[];
   model.inputs=singleKey?inputKeys.map(k=>({label:names[k]+'表',name:reports[k].filename.split('/').pop(),archived:true})):v.data.inputs||[];
   const ids=[...(stageSummaries.preparation?['preparation']:[]),'discovery','assembly','annotation','labeling','export'];
   model.stages=ids.map((id,index)=>{
     const plots=key==='real'?root.NexoReportFigures.extras(model,id):[];
     const hasTable=!!reports[id];
     const hasSummary=!!stageSummaries[id];
     const hasAction=hasTable||hasSummary||id==='export'&&!!availableFinal.length;
     const missing=!hasAction&&!plots.length&&id!=='preparation'&&id!=='export';
     const mockMode=root.NexoMockCaseUI?.stageMode(model,id)||'';
     let note=describe({...v,reports},id,plots,availableFinal);
     if(mockMode==='mock')note=id==='export'&&v.finalState==='pending'?display.demoFinalNotice+'。下方三份交付用于展示目标 v2 接口，不代表当前镜像已能真实导出。':'演示数据：'+note;
     else if(mockMode==='mixed')note+=id==='assembly'&&reports.segmentDemo?' 另附独立的节段配对示例及图片，均为演示数据。':' 图片或详情含单独标记的演示数据。';
     return {id,name:labels[id],order:index+1,running:loading[id],note,summary:note,hasTable,hasSummary,hasAction,missing,mockMode,pending:id==='export'&&v.finalState==='pending'};
   });
   model.timings=model.stages.map(st=>st.missing?0:singleKey?3050:4000);
   model.intro=singleKey?'以下是本次的'+names[singleKey]+(singleKey==='audit'?'记录。':'表。'):
     availableFinal.length===3?'样本 '+sample+(v.runComplete?' 已完成分析，以下是本次交付的三份结果。':' 已提供三份交付文件。'):
     availableFinal.length?'样本 '+sample+' 已核对以下交付文件。':v.finalState==='pending'?'可从上方步骤查看图片或导出已有阶段记录。':'当前可查看已保存的阶段结果。';
   if(display.demoFinalState==='mock')model.intro=display.demoFinalNotice+'。以下三张卡片为目标 v2 接口的演示数据，可查看、筛选和下载；不代表当前镜像已能真实导出。';
   return model;
 }
 const models=Object.fromEntries(Object.entries(catalog).map(([key,cfg])=>[key,create(views[key],cfg,key)]));
 const home=Object.values(models);
 const resolve=value=>{
   const key=typeof value==='string'?value:value?.exampleKey??value?.view?.exampleKey??'real';
   if(!models[key])throw new Error('未知案例 '+key);
   return models[key];
 };
 const forSession=id=>home.find(m=>m.session===id);
 const groupedTables={labeling:['labeling','rdrpLabels'],assembly:['assembly','segmentDemo']};
 const stageTables=v=>(groupedTables[v.stage]||[]).filter(key=>resolve(v).reports[key]);
 const keyOf=v=>stageTables(v).includes(v.table)?v.table:v.stage||v.table;
 const tableRows=v=>resolve(v).rows?.[keyOf(v)]||[];
 const stageIndex=(key,model=models.real)=>model.stages.findIndex(st=>st.id===(ends.includes(key)?'export':key==='rdrpLabels'?'labeling':key==='segmentDemo'?'assembly':key));
 function sheetColumns(v){
   const report=resolve(v).reports[keyOf(v)];
   if(!report)return [];
   const columns=sets[report.kind]||[];
   if(report.kind==='assembly'&&report.rows.some(r=>r.choice_key!==r.contig_id))return [col('choice_key','映射编号'),...columns];
   return columns;
 }
 function rowLinks(v,row,completed){
   const m=resolve(v),current=stageIndex(keyOf(v),m);
   if(current<0||current>=completed)return [];
   return sheetColumns(v).flatMap(({key,target})=>{
     if(!target||!m.rows[target])return [];
     const index=stageIndex(target,m);
     if(index<0||index>current||index>=completed)return [];
     const ids=F.referenceIds(key,F.atPath(row.raw,key));
     const found=ids.flatMap(id=>{
       const matches=m.rows[target].filter(r=>(target==='assembly'?r.raw.contig_id:r.id)===id);
       return matches.length===1?[matches[0].uiOrder]:[];
     });
     return found.length?[{key:target,field:key,rows:found}]:[];
   });
 }
 const archiveNames=Object.fromEntries(home.map(m=>[m.key,m.sample+'_'+m.entry+'_演示版.zip']));
 root.NexoScenarios={models,conversations:models,home,resolve,forSession,stageIndex,names,columns:sets,sheetColumns,ends,keyOf,stageTables,tableRows,rowLinks,archiveNames,discoveryTable,create};
})(window);
