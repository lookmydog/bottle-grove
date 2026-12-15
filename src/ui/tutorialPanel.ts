import './tutorialPanel.css';

export const TUTORIAL_BUTTON_MARKUP = `<button type="button" class="bg-tutorial-open" data-open-tutorial aria-haspopup="dialog">教學</button>`;

export const TUTORIAL_MARKUP = `
  <dialog class="bg-tutorial" data-tutorial aria-labelledby="bg-tutorial-title">
    <div class="bg-tutorial-head">
      <div>
        <p>瓶中微森 · 新手指南</p>
        <h2 id="bg-tutorial-title">怎麼玩？</h2>
      </div>
      <form method="dialog"><button class="bg-album-tab" autofocus>關閉</button></form>
    </div>
    <div class="bg-tutorial-body">
      <p>在瓶裡放設施、換天氣，看看哪些小生物會來訪。沒有固定的擺法，也不用一次把所有收藏集滿。</p>
      <details open>
        <summary>第一次玩：找雨蛙</summary>
        <ol>
          <li>讓古樹和泉眼上下或左右相鄰。剛開的原始瓶已經擺好了。</li>
          <li>把右上角的天氣切成「雨夜微光」，回瓶景看泉眼旁。泉眼旁有生態小屋時，雨蛙會跳去屋簷下。</li>
          <li>打開底部的卡冊 →「觀察手札」，就能回看雨蛙的記錄。</li>
        </ol>
      </details>
      <details>
        <summary>氣泡、BE 和記憶卡</summary>
        <p>BE（生態精華）會隨著瓶景慢慢累積，可拿來建造或升級。點瓶景上的氣泡，或按上方「收氣泡」收取。收氣泡會拿到 BE；符合卡片條件時，還會增加解鎖進度或取得碎片。</p>
        <p><strong>看到雨蛙和收到雨蛙卡是兩回事：</strong>看到小生物會記到「觀察手札」，收到的卡則在「記憶卡冊」。重遇同一張卡可以累積碎片，達到條件就能升星。</p>
      </details>
      <details>
        <summary>建造、搬動和撤回</summary>
        <p>從底部選一種設施，再點空格就能建造；點已建好的設施可查看、升級或移動。「整理」可交換位置，「草稿」可先試擺和預覽天氣，不會直接改到原瓶。改錯時可用「撤回」。</p>
      </details>
      <details>
        <summary>不知道下一步要做什麼？</summary>
        <p>打開「觀察手札」，從沒看過的一則按「追蹤這則觀察」。回瓶景看提示，一次只追一個目標。集到卡也能試試「卡片入瓶」，看看搭配會不會改變小生物的動作。</p>
      </details>
      <details>
        <summary>換手機前：備份存檔</summary>
        <p>從底部卡冊進入「存檔備份」，先下載備份檔，再換手機或移除主畫面圖示。在新裝置可匯入，確認備份摘要後才會覆蓋存檔。</p>
      </details>
      <p class="bg-tutorial-foot">隨時都可以從「工坊」和「拍照」旁邊的「教學」回來查。</p>
    </div>
  </dialog>`;

export function bindTutorial(root: HTMLElement): HTMLDialogElement {
  const dialog = root.querySelector<HTMLDialogElement>('[data-tutorial]')!;
  const trigger = root.querySelector<HTMLButtonElement>('[data-open-tutorial]')!;
  trigger.addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });
  dialog.addEventListener('close', () => trigger.focus({ preventScroll: true }));
  return dialog;
}
