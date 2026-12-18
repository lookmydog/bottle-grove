import { FOX_INVITE_COST, FOX_INVITE_NAME, type FoxInvitationQuote, type FoxInvitePlace } from '@/engine/foxInvitation';

function el<K extends keyof HTMLElementTagNameMap>(tag:K,label?:string):HTMLElementTagNameMap[K] {
  const node=document.createElement(tag);
  if(label)node.textContent=label;
  return node;
}

export function makeFoxInvitationPanel(quote:FoxInvitationQuote,balance:number,play:(place:FoxInvitePlace)=>Promise<boolean>):HTMLElement {
  const box=el('section');box.className='bg-bird-invitation bg-fox-invitation';
  box.append(el('h3',FOX_INVITE_NAME),el('p','白狐走到你選的地方後，會在金葉間化為人形，稍坐片刻再變回白狐。不提供卡片、碎片或 BE 獎勵。'));
  if(!quote.ready) {
    box.append(el('p',quote.reason));
    return box;
  }
  const picker=el('select'),label=el('label','幻化地點');
  picker.setAttribute('aria-label','九尾狐幻化地點');
  for(const show of quote.performances) {
    const opt=el('option',show.place==='spring'?'泉邊':'暖燈下');
    opt.value=show.place;picker.append(opt);
  }
  label.append(picker);
  const hint=el('p');hint.setAttribute('role','status');
  const price=FOX_INVITE_COST.toLocaleString('zh-TW')+' BE';
  const submit=el('button','發出邀請 · '+price);
  submit.type='button';submit.dataset.foxInvitePlay='true';
  const describe=()=>{
    const show=quote.performances.find(item=>item.place===picker.value);
    if(!show)return;
    const {x,y}=show.destination;
    hint.textContent='確認地點：第 '+(y+1)+' 列、第 '+(x+1)+' 格。'+
      (quote.performances.length<2?'在泉眼附近擺暖燈，也能選燈下。':'')+
      (balance<FOX_INVITE_COST?'BE 不足，不會送出邀請。':'只有確認邀請才扣除 '+price+'。');
  };
  picker.onchange=describe;describe();
  submit.disabled=balance<FOX_INVITE_COST;
  submit.onclick=async()=>{
    if(submit.disabled || !window.confirm('用 '+price+' 邀請九尾狐幻化成人一次？'))return;
    submit.disabled=picker.disabled=true;
    try {
      if(!await play(picker.value as FoxInvitePlace))hint.textContent='本次未扣 BE。請確認天候、設施或上一次邀請是否已結束。';
    } catch {
      hint.textContent='邀請未完成，請稍後再試。';
    } finally {
      submit.disabled=balance<FOX_INVITE_COST;
      picker.disabled=false;
    }
  };
  box.append(label,hint,submit);
  return box;
}
