/* Structured, read-only views of verified source records. List exports stay independent. */
(function(root){
  'use strict';
  function render(key,record,ui){
    const {fields,rawFields,html,valueSpan}=ui;
    let fieldCount=0;
    const label=path=>fields.labels[path]||fields.labels[path.split('.').at(-1)]||path;
    const pick=(source,keys)=>Object.fromEntries(keys.filter(path=>fields.atPath(source,path)!==undefined)
      .map(path=>[path,fields.atPath(source,path)]));
    function section(title,source,keys,note=''){
      if(!source||typeof source!=='object')return '';
      const values=pick(source,keys),columns=Object.keys(values).map(path=>({key:path,label:label(path)}));
      if(!columns.length)return '';
      fieldCount+=columns.length;
      return '<section class="nxd-detail-section"><h4>'+html(title)+'</h4>'+
        (note?'<p class="nxd-detail-source">'+html(note)+'</p>':'')+rawFields(values,columns,values)+'</section>';
    }
    function table(title,rows,columns,field,note='',empty='暂无记录'){
      fieldCount++;
      const names=columns.map(([path,name])=>name||label(path));
      const head=columns.map(([path],i)=>'<th title="'+html(path)+'">'+html(names[i])+'</th>').join('');
      const body=rows.length?'<div class="nxd-detail-table-scroll"><table><thead><tr>'+head+'</tr></thead><tbody>'+
        rows.map(row=>'<tr>'+columns.map(([path])=>'<td>'+valueSpan('nxd-raw-value',path,fields.atPath(row,path))+'</td>').join('')+'</tr>').join('')+
        '</tbody></table></div>':'<p class="nxd-detail-empty">'+html(empty)+'</p>';
      return '<section class="nxd-detail-section"><h4>'+html(title)+'</h4><div data-detail-field="'+html(field)+
        '" data-label="'+html([title,...names].join(' '))+'" data-key-name="'+html([field,...columns.map(row=>row[0])].join(' '))+'">'+
        (note?'<p class="nxd-detail-source">'+html(note)+'</p>':'')+body+'</div></section>';
    }
    const hitColumns=[['analysis','数据库'],['signature_acc','结构域编号'],['signature_desc','描述'],
      ['aa_start','起点 / aa'],['aa_end','终点 / aa'],['score_or_evalue','得分 / E-value'],['score_type','得分类型'],
      ['query_coverage','查询覆盖比例'],['coordinate_system','坐标系']];
    function classification(source){
      const one=source.layer1,two=source.layer2;
      const scopeNote='评估对象为 RdRp 序列；物种簇的分类与新颖性是否评估，以各项标记为准。';
      return section('参考分类',one,['status','scope','phylum_like','family_like','genus_like','species_like','layer1_assignment_case',
        'passes_family_threshold','passes_species_threshold','cluster_assignment_evaluated','reason'],scopeNote)+
        section('分类参考命中',one,['top_hit_matched_accession','top_hit_reference_id','top_hit_ncbi_taxid','top_hit_virus_name',
          'top_hit_pident','top_hit_alignment_length','top_hit_query_coverage_pct','top_hit_subject_coverage_pct','top_hit_evalue','top_hit_bitscore'])+
        section('新颖性评估',two,['status','scope','layer2_novelty_code','layer2_novelty_label','layer2_best_source_group',
          'layer2_public_core_source_groups','cluster_novelty_evaluated','reason'])+
        section('新颖性参考命中',two,['layer2_best_hit_ref_id','layer2_best_hit_pident','layer2_best_hit_alignment_length',
          'layer2_best_hit_query_coverage_pct','layer2_best_hit_subject_coverage_pct','layer2_best_hit_evalue','layer2_best_hit_bitscore']);
    }
    function completeness(source){
      return section('完整度与判断依据',source,['level','status','method','completeness_reason','assessment_basis','observed_length',
        'observed_segments','expected_segments','rdrp_locus_count','rdrp_final_contig_ids','rdrp_gate_pass','gate_reason',
        'length_value','length_denominator_source','family_used_for_denominator','structural_blockers']);
    }
    let output='';
    if(key==='assembly'){
      output=section('读段回贴支持',record.reads_back_mapping,['num_reads','coverage_pct','mean_depth','depth_status'],
        '覆盖率表示被读段覆盖的序列比例，平均深度以倍数表示。深度状态按本次结果记录展示。');
    }
    if(key==='rdrpLabels'||key==='rdrps')output+=classification(record);
    if(key==='rdrps'){
      output+=table('核酸位置',record.nt_locations||[],[['start','起点 / nt'],['end','终点 / nt'],['strand','链方向'],
        ['coordinate_system','坐标系']],'nt_locations');
      output+=completeness(record.completeness);
    }
    if(key==='genomes'){
      const segments=Array.isArray(record.segments)?record.segments:[];
      const hasNumber=value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value));
      output+='<section class="nxd-detail-section"><h4>包含的序列</h4>'+
        (record.nt_sequence_representation==='artificial_100N_join_not_assembly'?'<p class="nxd-detail-source">位置使用导出串联序列的坐标；片段之间的人工间隔不代表实际组装结果。</p>':'')+
        (segments.length?'<ul class="nxd-sequence-list">'+segments.map(segment=>
          '<li><div class="nxd-sequence-id">'+valueSpan('nxd-raw-value','contig_id',segment.contig_id)+'</div>'+
          '<p class="nxd-sequence-meta">长度 '+valueSpan('nxd-raw-value','nt_length',segment.nt_length)+(hasNumber(segment.nt_length)?' nt':'')+
          ' · 位置 '+valueSpan('nxd-raw-value','start',segment.start)+'–'+valueSpan('nxd-raw-value','end',segment.end)+
          (hasNumber(segment.start)&&hasNumber(segment.end)?' nt':'')+'</p></li>').join('')+'</ul>':
          '<p class="nxd-detail-empty">'+html(fields.display('segments',record.segments))+'</p>')+'</section>';
      output+=completeness(record.completeness);
    }
    if(key==='contigs'){
      const cds=Array.isArray(record.cds)?record.cds:[];
      if(!cds.length)output+=table('CDS 与蛋白注释',[],[],'cds','','未提供 CDS 记录');
      for(const [index,item] of cds.entries()){
        const domains=Object.entries(item.annotation||{}).flatMap(([database,hits])=>Array.isArray(hits)?hits.map(hit=>({...hit,analysis:database})):[]);
        output+='<details class="nxd-cds-detail" open><summary>CDS '+(index+1)+' · '+html(item.cds_id)+'</summary>'+
          section('CDS 位置与状态',item,['start','end','strand','aa_length','annotation_status.status','annotation_status.databases_completed','translation_validation'],
            '蛋白长度单位为氨基酸；CDS 位置使用核酸坐标。')+
          table('蛋白结构域',domains,hitColumns,'cds.annotation','','未检出结构域命中')+'</details>';
      }
    }
    return {html:output,fieldCount};
  }
  root.NexoStructuredDetails={render};
})(window);
