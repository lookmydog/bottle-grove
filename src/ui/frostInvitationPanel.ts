import { FROST_INVITE_COST,FROST_INVITE_MOTIFS,FROST_INVITE_NAME,type FrostInviteChoice,type FrostInviteQuote,type FrostMotif } from '@/engine/frostInvitation';

const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string):HTMLElementTagNameMap[K]=>{
  const node=document.createElement(tag);if(text)node.textContent=text;return node;
};

export function makeFrostInvitationPanel(quote:FrostInviteQuote,balance:number,play:(choice:FrostInviteChoice)=>Promise<boolean>):HTMLElement {
  const box=el('section');box.className='bg-bird-invitation bg-frost-invitation';
  box.append(el('h3',FROST_INVITE_NAME),el('p','自然來訪照舊免費。邀請後，她會到你指定的窗邊畫冰花或星光，停一會再讓它慢慢散去。'));
  if(!quote.ready){box.append(el('p',quote.reason));return box;}
  const where=el('select'),motif=el('select');
  const option=(select:HTMLSelectElement,value:string,text:string)=>{
    const n=el('option',text);n.value=value;select.append(n);
  };
  where.setAttribute('aria-label','霜花要畫在哪扇窗');
  motif.setAttribute('aria-label','霜花圖樣');
  for(const {id,visit} of quote.windows)option(where,id,`第 ${visit.cottage.y+1} 列・第 ${visit.cottage.x+1} 格小屋`);
  for(const [value,name] of Object.entries(FROST_INVITE_MOTIFS))option(motif,value,name);
  const placeLabel=el('label','指定小屋'), designLabel=el('label','霜花圖樣');
  placeLabel.append(where);designLabel.append(motif);
  const info=el('p');info.setAttribute('role','status');
  const price=FROST_INVITE_COST.toLocaleString('zh-TW')+' BE';
  const send=el('button','發出邀請 · '+price);send.type='button';send.dataset.frostInvitePlay='true';
  const read=():FrostInviteChoice=>({window:where.value,motif:motif.value as FrostMotif});
  const render=()=>{
    info.textContent=FROST_INVITE_MOTIFS[read().motif]+(read().motif==='star'?'：窗上凝出星芒與沿邊的細碎星點。':'：從窗中央長出冰瓣和細霜。')+
      (balance<FROST_INVITE_COST?' BE 不足，不會扣費。':' 確認後才扣 '+price+'，只演出這一次。');
  };
  where.onchange=motif.onchange=render;render();send.disabled=balance<FROST_INVITE_COST;
  send.onclick=async()=>{
    if(send.disabled || !window.confirm('花 '+price+' 邀請冰晶小仙子到這扇窗畫「'+FROST_INVITE_MOTIFS[read().motif]+'」一次？'))return;
    send.disabled=where.disabled=motif.disabled=true;
    try{if(!await play(read()))info.textContent='這次未扣 BE。請確認天候、窗邊擺法，或等上一場邀請結束。';}
    catch{info.textContent='邀請未完成，請重試。';}
    finally{send.disabled=balance<FROST_INVITE_COST;where.disabled=motif.disabled=false;}
  };
  box.append(placeLabel,designLabel,info,send);return box;
}
