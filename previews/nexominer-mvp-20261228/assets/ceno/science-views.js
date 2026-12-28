/* Reference and comparison results use the same table and coordinate viewer. */
const cnSequenceName=i=>'序列 '+String(i+1).padStart(2,'0');
function cnVariantContent(k){
 return '<section data-output-type="variant-sequence">'+cnGeneViewer({sequence:CE.reference_sequence,variant:CE.result.variants[0],viewKey:k})+'</section>';
}
// Both columns show the archived full-sequence values, independent of the visible window.
function cnScoreColumns(change){
 const score=cnNum(change?change.variant_score:CE.result.reference_score);
 const delta=change?cnSign(change.delta_score):'—';
 return '<div class="cn-row-scores">'+
  '<span class="cn-full-score" aria-label="全序列评分 '+score+'">'+score+'</span>'+
  '<span class="cn-score-delta" aria-label="'+(change?'分差 '+delta:'参考基准')+'">'+delta+'</span></div>';
}
function cnScoreNote(multi){
 return '<div class="cn-comparison-note"><span class="cn-change-key"><i></i>'+(multi?'各行独立替换':'替换位置')+'</span>'+
  '<span>'+CE.result.scored_bases+' 个位置参与评分</span><span>Δ = 变异评分 − 参考评分</span></div>';
}
function cnScienceCard(k){
 return '<div class="cn cn-answer-card"><div class="mini-fig">'+cnVariantContent(k)+'</div><span class="reply-tool-tag">'+toolIcon('resist')+toolNameMarkup(dnaTool)+'</span></div>';
}
