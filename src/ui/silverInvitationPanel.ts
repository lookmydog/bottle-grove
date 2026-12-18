import { SILVER_INVITE_COST,SILVER_INVITE_NAME,type SilverPlace,type SilverQuote } from '@/engine/silverInvitation';

function el<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string):HTMLElementTagNameMap[K] {
  const node=document.createElement(tag);
  if(label)node.textContent=label;
  return node;
}

export function makeSilverInvitationPanel(quote:SilverQuote,balance:number,play:(p:SilverPlace)=>Promise<boolean>):HTMLElement {
  const box=el('section');box.className='bg-bird-invitation bg-silver-invitation';
  box.append(el('h3',SILVER_INVITE_NAME),el('p','她會化為人形，親手鬆開腕上的銀絲，再變回雪狼。只演出一次；自然巡行仍免費，不給卡片或獎勵。'));
  if(!quote.ready) { box.append(el('p',quote.reason));return box; }
  const label=el('label','解開銀絲的地點');
  const picker=el('select');picker.setAttribute('aria-label','芬里爾解開銀絲的地點');
  const spot=(place:SilverPlace)=>place==='spring'?'泉邊':'暖燈下';
  for(const show of quote.performances){
    const opt=el('option',spot(show.place));opt.value=show.place;picker.append(opt);
  }
  const hint=el('p');hint.setAttribute('role','status');
  const cost=SILVER_INVITE_COST.toLocaleString('zh-TW')+' BE';
  const submit=el('button','發出邀請 · '+cost);submit.type='button';submit.dataset.silverInvitePlay='true';
  const current=()=>quote.performances.find(show=>show.place===picker.value);
  const refresh=()=>{
    const show=current();if(!show)return;
    const {x,y}=show.patrol.destination;
    hint.textContent=spot(show.place)+'，第 '+(y+1)+' 列、第 '+(x+1)+' 格。'+
      (show.place==='spring'?'銀絲鬆開後，泉面會映出銀色漣漪。':'銀絲鬆開後，暖燈會照亮飄落的細霜。')+
      (quote.performances.length===1?'暖燈移到泉眼兩格內，就能選燈下。':'')+
      (balance<SILVER_INVITE_COST?'BE 不足。':'確認才扣 '+cost+'。');
  };
  picker.onchange=refresh;refresh();
  submit.disabled=balance<SILVER_INVITE_COST;
  submit.onclick=async()=>{
    const show=current();if(submit.disabled||!show||!window.confirm('用 '+cost+' 邀請芬里爾到'+spot(show.place)+'解開銀絲一次？')) return;
    submit.disabled=picker.disabled=true;
    try {
      if(!await play(show.place))hint.textContent='這次未扣 BE。請確認天候、地點或上一次訪客邀請是否已結束。';
    } catch { hint.textContent='邀請未完成，請稍後再試。'; }
    finally { submit.disabled=balance<SILVER_INVITE_COST;picker.disabled=false; }
  };
  label.append(picker);box.append(label,hint,submit);return box;
}
