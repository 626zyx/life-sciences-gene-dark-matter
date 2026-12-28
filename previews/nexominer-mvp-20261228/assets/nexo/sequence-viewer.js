/* Read-only sequences from the current result record. Coordinates are 1-based. */
(function(root){
  'use strict';
  const valid=value=>typeof value==='string'&&value.length>0;
  function render(key,record,ui){
    if(!['genomes','contigs','rdrps'].includes(key))return '';
    const {html}=ui;
    const mock=record.metadata?.mode==='mock';
    const count=value=>value.toLocaleString('zh-CN');
    function block(title,sequence,unit,note=''){
      if(!valid(sequence))return '<div class="nxd-seq-block"><h5>'+html(title)+'</h5><p class="nxd-detail-empty">本条记录未提供序列正文。</p></div>';
      const lines=[];
      for(let offset=0;offset<sequence.length;offset+=60){
        const chunk=sequence.slice(offset,offset+60);
        lines.push('<div class="nxd-seq-line"><span class="nxd-seq-position">'+(offset+1)+
          '</span><code>'+html(chunk.match(/.{1,10}/g).join(' '))+'</code><span class="nxd-seq-position">'+(offset+chunk.length)+'</span></div>');
      }
      return '<div class="nxd-seq-block"><div class="nxd-seq-block-title"><h5>'+html(title)+'</h5><span>'+count(sequence.length)+' '+unit+'</span></div>'+
        (note?'<p class="nxd-detail-source">'+html(note)+'</p>':'')+
        '<div class="nxd-seq-scroll" tabindex="0" role="region" aria-label="'+html(title)+'，序列正文">'+lines.join('')+'</div></div>';
    }
    let content='',summary='';
    if(key==='genomes'){
      const sequence=record.nt_sequence;
      const segments=Array.isArray(record.segments)?record.segments:[];
      const joined=record.nt_sequence_representation==='artificial_100N_join_not_assembly';
      summary=(valid(sequence)?count(sequence.length)+' nt':'核酸序列')+(joined?' · 人工串联':'');
      if(joined&&valid(sequence)){
        content+='<p class="nxd-seq-note">以下按片段展示。导出序列在相邻片段之间插入 '+html(record.artificial_gap_nt)+
          ' 个 N；这些间隔不属于真实序列，也不表示连续组装。</p>';
        for(const segment of segments){
          const {start,end,nt_length}=segment;
          if(Number.isInteger(start)&&Number.isInteger(end)&&start>=1&&end>=start&&end<=sequence.length&&end-start+1===nt_length){
            content+=block(segment.contig_id,sequence.slice(start-1,end),'nt','片段内坐标从 1 开始；对应导出串联序列的 '+start+'–'+end+' nt。');
          }else{
            content+='<p class="nxd-detail-empty">'+html(segment.contig_id)+'：片段坐标不完整，暂不能单独展示。</p>';
          }
        }
        content+='<details class="nxd-seq-sub"><summary>导出串联序列 · 含人工间隔</summary>'+block('基因组核酸序列',sequence,'nt')+'</details>';
      }else content=block('基因组核酸序列',sequence,'nt');
    }
    if(key==='contigs'){
      summary=valid(record.nt_seq)?count(record.nt_seq.length)+' nt':'核酸与蛋白序列';
      content=block('组装核酸序列',record.nt_seq,'nt');
      for(const cds of record.cds||[]){
        content+='<details class="nxd-seq-sub"><summary>'+html(cds.cds_id)+' · CDS 与蛋白序列</summary>'+
          block('CDS 核酸序列',cds.nt_seq,'nt','按结果文件提供的 CDS 序列方向展示；正文坐标从 1 开始。')+
          block('蛋白氨基酸序列',cds.aa_seq,'aa')+'</details>';
      }
    }
    if(key==='rdrps'){
      summary=valid(record.rdrp_aa_seq)?count(record.rdrp_aa_seq.length)+' aa':'氨基酸序列';
      content=block('RdRp 氨基酸序列',record.rdrp_aa_seq,'aa','展示本条 RdRp 的氨基酸序列，坐标从 1 开始。');
    }
    const kind=key==='rdrps'?'AA':'NT';
    const kindLabel=key==='rdrps'?'氨基酸':key==='contigs'?'核酸与蛋白':'核酸';
    return '<details class="nxd-seq-panel"><summary><span class="nxd-seq-kind" aria-hidden="true">'+kind+'</span>'+
      '<span class="nxd-seq-heading"><span>序列正文</span><span class="nxd-seq-summary">'+kindLabel+' · '+html(summary)+
      '</span></span><span class="nxd-seq-toggle"><span class="nxd-seq-expand">展开</span><span class="nxd-seq-collapse">收起</span></span></summary>'+
      '<div class="nxd-seq-content">'+(mock?'<p class="nxd-seq-note nxd-seq-mock">演示占位序列：N／X 仅用于展示界面，不代表本次分析的真实核酸或蛋白序列。</p>':'')+content+'</div></details>';
  }
  root.NexoSequenceViewer={render};
})(window);
