/* Explicit display-only fixtures. Archived views, status and downloads stay unchanged. */
(function(root){
  'use strict';
  const data=root.NexoMockCaseData,extra=root.NexoExtraCaseUI;
  if(!data||!extra)return;
  for(const fixture of Object.values(data)){
    if(fixture.fieldContracts?.segmentDemo)root.NexoFields.real.segmentDemo=fixture.fieldContracts.segmentDemo;
    if(fixture.detailKeys?.segmentDemo)root.NexoFields.detailKeys.segmentDemo=fixture.detailKeys.segmentDemo;
    for(const [key,label] of Object.entries(fixture.fieldLabels||{}))if(!(key in root.NexoFields.labels))root.NexoFields.labels[key]=label;
  }
  const ends=['genomes','contigs','rdrps'];
  function binding(model){
    const fixture=data[model?.key];
    return model?.key!=='real'&&extra.binding(model)&&fixture&&fixture.runId===model.runId&&fixture.sample===model.sample?fixture:null;
  }
  function overlay(view,key){
    const fixture=binding({key,runId:view.runId,sample:view.sample});
    if(!fixture)return {reports:view.reports,hasMock:false};
    const reports={...view.reports};
    for(const [name,report] of Object.entries(fixture.reports||{})){
      if(!reports[name]&&report.mock===true)reports[name]=report;
    }
    return {reports,hasMock:true,demoFinalState:fixture.demoFinalState==='mock'?'mock':undefined,
      demoFinalNotice:fixture.demoFinalState==='mock'?'目标接口演示 · 当前镜像最终导出待修复/复验':'',
      demoFinalReason:reports.genomes?.metadata?.reason||fixture.finalMetadata?.reason||reports.genomes?.sourceNote||''};
  }
  function tableNote(model,key){
    const report=model.reports?.[key];
    if(report?.mock)return '演示数据：'+(report.sourceNote||'本次测试包未保存该明细；以下记录用于演示产品交互，不是本次运行结果。').replace(/^演示数据[：:]\s*/, '');
    if(key==='annotation'&&binding(model)?.annotationMockDetails)return '本表为真实状态记录；详情和图片中的结构域位置另以演示数据补充，不改变本表的命中数。';
    return '';
  }
  function stageMode(model,id){
    const fixture=binding(model);if(!fixture)return '';
    const keys=id==='export'?ends:id==='labeling'?['labeling','rdrpLabels']:id==='assembly'?['assembly','segmentDemo']:[id];
    const mocked=keys.some(key=>model.reports[key]?.mock);
    const real=keys.some(key=>model.reports[key]&&!model.reports[key].mock);
    const figureMock=(root.NexoMockCaseFigures||[]).some(m=>m.exampleKey===model.key&&m.runId===model.runId&&m.sample===model.sample&&m.stages?.[id]?.length);
    const detailMock=id==='annotation'&&!!fixture.annotationMockDetails;
    return mocked&&!real?'mock':mocked||figureMock||detailMock?'mixed':'';
  }
  const realRecord=extra.record,realDetails=extra.renderDetails;
  extra.record=(model,key,id)=>realRecord(model,key,id)||
    (model.reports?.[key]?.mock?binding(model)?.records?.[key]?.[id]:undefined);
  extra.renderDetails=(model,key,item,ui)=>{
    const base=realDetails(model,key,item,ui);
    if(key==='segmentDemo'&&model.reports[key]?.mock&&binding(model)){
      const {html,rawFields}=ui;
      const columns=[['member_id','演示成员编号'],['contig_id','演示序列编号'],['segment_slot','示意节段'],
        ['contig_length','示意序列长度 / nt'],['reference_accession','演示参考编号'],['reference_protein','演示参考蛋白'],['product','参考蛋白说明'],
        ['ref_start','参考起点 / aa'],['ref_end','参考终点 / aa'],['ref_locus_length','参考长度 / aa'],
        ['coverage','参考覆盖比例 / %'],['coordinate_system','坐标系']].map(([key,label])=>({key,label}));
      let count=base?.fieldCount||0;
      const members=(item.members||[]).map((member,index)=>{
        const values=Object.fromEntries(columns.filter(col=>member[col.key]!==undefined).map(col=>[col.key,member[col.key]]));
        count+=Object.keys(values).length;
        return '<details class="nxd-cds-detail"'+(index===0?' open':'')+'><summary>'+html(member.segment_slot)+' 节段 · '+html(member.member_id)+'</summary>'+
          '<section class="nxd-detail-section"><h4>示意成员与参考区间 <span class="nxd-mock-badge">演示数据</span></h4>'+
          '<p class="nxd-detail-source">参考区间使用氨基酸坐标；覆盖比例仅指参考蛋白区间，不表示 reads 覆盖或测序深度。</p>'+
          rawFields(values,columns,values)+'</section></details>';
      }).join('');
      return {html:(base?.html||'')+members,fieldCount:count};
    }
    const mock=key==='annotation'?binding(model)?.annotationMockDetails?.[item.original_sequence_id]:null;
    if(!mock)return base;
    const {html,valueSpan}=ui;
    const columns=[['analysis','注释来源'],['signature_acc','结构域编号'],['signature_desc','描述'],['aa_start','起点 / aa'],['aa_end','终点 / aa']];
    const hits=mock.annotation_hits||[];
    const table=hits.length?'<div class="nxd-detail-table-scroll"><table><thead><tr>'+columns.map(([key,label])=>'<th title="'+html(key)+'">'+html(label)+'</th>').join('')+'</tr></thead><tbody>'+hits.map(hit=>'<tr>'+columns.map(([key])=>'<td>'+valueSpan('nxd-raw-value',key,hit[key])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':
      '<p class="nxd-detail-empty">标准 InterPro 命中数为 0，本条不模拟结构域位置；不据此判断六库无命中。</p>';
    const section='<section class="nxd-detail-section nxd-mock-detail"><h4>结构域位置示意 <span class="nxd-mock-badge">演示数据</span></h4>'+ 
      '<div data-detail-field="mock_annotation_hits" data-label="演示数据 结构域位置" data-key-name="mock_annotation_hits aa_start aa_end">'+
      '<p class="nxd-detail-source">'+html(mock.sourceNote)+'</p>'+table+'</div></section>';
    return {html:(base?.html||'')+section,fieldCount:(base?.fieldCount||0)+1};
  };
  // Small uncompressed ZIP writer; every entry retains explicit mock provenance.
  function zip(files){
    const encoder=new TextEncoder(),chunks=[],central=[];let offset=0;
    const crc=bytes=>{let n=0xffffffff;for(const b of bytes){n^=b;for(let bit=0;bit<8;bit++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
    const header=n=>({bytes:new Uint8Array(n),view:null});
    for(const [filename,text] of Object.entries(files)){
      const name=encoder.encode(filename),body=encoder.encode(text),checksum=crc(body),h=header(30),c=header(46);
      h.view=new DataView(h.bytes.buffer);c.view=new DataView(c.bytes.buffer);
      h.view.setUint32(0,0x04034b50,true);h.view.setUint16(4,20,true);h.view.setUint16(6,0x800,true);
      h.view.setUint16(12,33,true);
      h.view.setUint32(14,checksum,true);h.view.setUint32(18,body.length,true);h.view.setUint32(22,body.length,true);h.view.setUint16(26,name.length,true);
      c.view.setUint32(0,0x02014b50,true);c.view.setUint16(4,20,true);c.view.setUint16(6,20,true);c.view.setUint16(8,0x800,true);
      c.view.setUint16(14,33,true);
      c.view.setUint32(16,checksum,true);c.view.setUint32(20,body.length,true);c.view.setUint32(24,body.length,true);c.view.setUint16(28,name.length,true);c.view.setUint32(42,offset,true);
      chunks.push(h.bytes,name,body);central.push(c.bytes,name);offset+=h.bytes.length+name.length+body.length;
    }
    const length=central.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),v=new DataView(end.buffer),count=Object.keys(files).length;
    v.setUint32(0,0x06054b50,true);v.setUint16(8,count,true);v.setUint16(10,count,true);v.setUint32(12,length,true);v.setUint32(16,offset,true);
    return new Blob([...chunks,...central,end],{type:'application/zip'});
  }
  function archive(model){
    const fixture=binding(model);if(!fixture)throw Error('No mock fixture for this task');
    const files={'演示数据_README.txt':'演示数据 / DEMO ONLY\n样本：'+model.sample+'\n目标任务：'+model.runId+
      '\n本压缩包仅含补充的演示记录，不属于该任务的真实分析产物。\n真实文件仍从“已保存结果字段”下载。\n实际最终状态：'+model.resultView.finalState+
      (model.demoFinalReason?'\n最终接口说明：'+model.demoFinalReason:'')+
      '\n各记录中的 metadata 和 sourceNote 说明真实字段与模拟字段；不得作为科研结论。\n'};
    for(const [key,report] of Object.entries(fixture.reports||{})){
      if(model.reports[key]!==report)continue;
      files['演示数据/'+key+'.json']=JSON.stringify({mock:true,sample:model.sample,runId:model.runId,sourceNote:report.sourceNote,
        metadata:report.metadata,report,records:fixture.records?.[key]||{}},null,2)+'\n';
    }
    if(fixture.annotationMockDetails)files['演示数据/annotation_mock_details.json']=JSON.stringify({mock:true,sourceNote:'真实蛋白状态不变；域位置为演示数据。',records:fixture.annotationMockDetails},null,2)+'\n';
    return {name:model.sample+'_'+model.runId+'_补充演示数据.zip',blob:zip(files)};
  }
  root.NexoMockCaseUI={binding,overlay,tableNote,stageMode,archive};
})(window);
