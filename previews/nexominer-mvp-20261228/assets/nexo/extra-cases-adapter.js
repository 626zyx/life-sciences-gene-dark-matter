/* Extra cases retain independent task data and reuse the result UI. */
(function(root){
  'use strict';
  const data=root.NexoExtraCaseData,F=root.NexoFields;
  if(!data||!F||!root.NexoResultViews)return;
  Object.assign(root.NexoResultViews,data.views);
  F.real.altAnnotation=data.fieldContracts.altAnnotation;
  F.detailKeys.altAnnotation=['original_sequence_id','accession','aa_length','standard_interpro_hit_count',
    'standard_hallmark_categories','cluster_representative_id','cluster_member_count','fallback_candidate',
    'fallback_applied','fallback_sources','fallback_labels','merge_outcome','structure_lane_candidate','notes'];
  Object.assign(F.labels,{
    original_sequence_id:'蛋白编号',accession:'注释目录标识',standard_interpro_hit_count:'标准 InterPro 命中数',
    standard_hallmark_categories:'标志类别',cluster_representative_id:'代表蛋白编号',cluster_member_count:'成员数',
    fallback_candidate:'补充注释候选',fallback_applied:'补充注释已应用',fallback_sources:'补充注释来源',
    fallback_labels:'补充注释标签',merge_outcome:'序列保留方式',structure_lane_candidate:'结构分析候选',notes:'说明',
    records:'评估对象数',members:'RdRp 成员数',clustering_performed:'已执行聚类',cluster_labels_evaluated:'已评估物种簇标签',
    'completeness_counts.COMPLETE':'完整','completeness_counts.NEAR_COMPLETE':'接近完整',
    'completeness_counts.PARTIAL':'部分完整','completeness_counts.UNKNOWN':'未确定',
    'raw_read_validation.read_pairs':'原始读段对数','qc_read_validation.read_pairs':'质控后读段对数',
    assembly_contigs:'全量组装序列数','taxonomy.hit_rows':'DIAMOND 命中行数',
    'taxonomy.queries_with_hits':'有命中的组装序列数',read_support:'读段支持',sequence_integrity:'序列完整性检查',
    assembly_confidence:'组装置信度',viral_confidence:'病毒置信度',tier:'综合等级',risk_flags:'风险标记',
    mapped_contig_id:'所属组装序列',mapping_choice_keys:'对应映射编号'
  });
  const previous=F.display;
  const words={helicase:'解旋酶',capsid:'衣壳蛋白',envelope_glycoprotein:'包膜糖蛋白',RdRp:'RdRp',
    protease:'蛋白酶',methyltransferase:'甲基转移酶',full_length_retained:'保留全长',standard_interpro_split:'按标准 InterPro 注释拆分',
    no_standard_interpro_or_pfam_hit:'无标准 InterPro/Pfam 命中',standard_interpro_or_pfam_hit:'有标准 InterPro/Pfam 命中',
    no_sequence_level_fallback:'未应用序列级补充注释',vogdb_vfam_hit_attached:'附有 VOGDB/VFAM 命中记录',
    UNVERIFIED_NO_READS:'未提供 reads，读段支持未验证'};
  F.display=(key,value)=>{
    const field=key.split('.').at(-1);
    if(field==='status'&&value==='complete')return '已完成';
    if(['fallback_candidate','fallback_applied','structure_lane_candidate'].includes(field)&&['0','1',0,1].includes(value))return String(value)==='1'?'是':'否';
    if(['standard_hallmark_categories','merge_outcome','notes','read_support'].includes(field)&&typeof value==='string'&&value){
      return value.split(/[;,]/).map(part=>words[part]||part).join('；');
    }
    return previous(key,value);
  };
  const definitions={
    noreads:{sourceLabel:'同一样本 · 未提供 reads',range:'27 条组装记录；最终 8 / 12 / 8',
      note:'来源：主案例同一样本的无 reads 独立运行。可查看组装与最终三表；候选、阶段蛋白及逐条评估明细未随包提供。'},
    raw:{sourceLabel:'真实运行 · 最终结果待验证',range:'预处理、60 候选、63 映射、65 蛋白',
      note:'来源：SRR6051182 原始双端 reads 运行。可查看预处理与中间结果；本包尚未提供最终交付。'}
  };
  function binding(model){
    const meta=data.metadata[model?.key];
    return meta&&meta.runId===model.runId&&meta.sample===model.sample?meta:null;
  }
  function record(model,key,id){return binding(model)?data.recordsByCase[model.key]?.[key]?.[id]:undefined;}
  function summaries(key){
    const view=data.views[key];if(!view)return {};
    const result={};
    if(view.data.receipt)result.labeling={title:'分类与完整度评估摘要',source:view.sources.receipt,
      data:view.data.receipt,fields:['status','records','members','completeness_counts.COMPLETE','completeness_counts.NEAR_COMPLETE',
        'completeness_counts.PARTIAL','completeness_counts.UNKNOWN','clustering_performed','cluster_labels_evaluated'],
      note:'本包仅提供评估汇总，未附完整度和 RdRp 成员的逐条明细。'};
    if(view.data.preparation)result.preparation={title:'输入预处理结果',source:view.sources.preparation,
      data:view.data.preparation,fields:['status','raw_read_validation.read_pairs','qc_read_validation.read_pairs','assembly_contigs',
        'taxonomy.hit_rows','taxonomy.queries_with_hits'],
      note:'双端 reads 已完成质控、全量组装和 DIAMOND 注释准备。以下是本次清单中的实际统计。',
      files:view.data.preparedInputs};
    return result;
  }
  function renderDetails(model,key,item,ui){
    if(!binding(model))return null;
    const {rawFields,fields,html}=ui;
    let body='',fieldCount=0;
    function section(title,values,note=''){
      if(!Object.keys(values).length)return;
      fieldCount+=Object.keys(values).length;
      body+='<section class="nxd-detail-section"><h4>'+html(title)+'</h4>'+
        (note?'<p class="nxd-detail-source">'+html(note)+'</p>':'')+rawFields(values,[],values)+'</section>';
    }
    if(model.reports[key]?.kind==='altAnnotation'){
      const match=data.metadata[model.key].relationships.annotationToAssembly.find(row=>row.proteinId===item.original_sequence_id);
      if(match)section('组装来源',{mapped_contig_id:match.contigId,mapping_choice_keys:match.choiceKeys});
      body+='<p class="nxd-detail-source">本包未提供逐结构域命中坐标；标准 InterPro 命中为 0 不等于六库无命中。</p>';
    }else{
      const displayRecord=key==='contigs'?{...item,cds:item.cds?.map(cds=>({...cds,aa_length:typeof cds.aa_seq==='string'?cds.aa_seq.length:cds.aa_length}))}:item;
      const base=root.NexoStructuredDetails?.render(key,displayRecord,ui);
      if(base){body+=base.html;fieldCount+=base.fieldCount;}
    }
    if(model.key==='noreads'&&key==='assembly')body+='<p class="nxd-detail-source">本次未提供 reads，因此没有覆盖率或平均深度。序列来源标签不表示有读段支持。</p>';
    if(key==='contigs'&&item.contig_qc)section('序列与读段支持',Object.fromEntries(['read_support','sequence_integrity'].filter(k=>item.contig_qc[k]!==undefined).map(k=>[k,item.contig_qc[k]])));
    return {html:body,fieldCount};
  }
  root.NexoExtraCaseUI={catalog:data.catalog,definitions,binding,record,summaries,renderDetails};
})(window);
