import { exportSaveToBase64, MAX_BACKUP_CHARS, summarizeSaveBackup, verifySaveBackup, type GameSaveData } from '@/storage/saveStorage';

export const SAVE_BACKUP_MARKUP = `
  <p class="bg-backup-help">備份瓶景、卡片、手札、照片及節氣收藏。換手機或移除主畫面圖示前，請先存到「檔案」。</p>
  <div class="bg-backup-actions">
    <button type="button" class="bg-btn-primary" data-ref="shareBackup" hidden>分享／儲存到檔案</button>
    <button type="button" class="bg-album-tab" data-ref="downloadBackup">下載備份檔</button>
    <button type="button" class="bg-album-tab" data-ref="exportSaveBtn">複製備份碼</button>
  </div>
  <p class="bg-backup-status" data-ref="exportStatus" role="status"></p>
  <textarea class="bg-backup-input bg-backup-output" data-ref="backupOutput"
    aria-label="已匯出的備份碼" readonly rows="2" hidden></textarea>
  <div class="bg-backup-verify">
    <label for="bg-backup-file">選擇備份檔以檢查</label>
    <input type="file" id="bg-backup-file" data-ref="backupFile" accept=".txt,text/plain" />
    <div class="bg-backup-row">
      <input type="text" class="bg-backup-input" data-ref="backupInput" aria-label="要檢查的備份碼"
        placeholder="或貼上備份碼" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="${MAX_BACKUP_CHARS}" />
      <button type="button" class="bg-album-tab" data-ref="checkBackup">檢查</button>
    </div>
    <p class="bg-backup-status" data-ref="verifyStatus" role="status">檢查不會更動目前的存檔。</p>
    <div class="bg-backup-summary" data-ref="backupSummary" hidden>
      <strong>備份有效</strong><p data-ref="backupDetails"></p>
      <button type="button" class="bg-btn-danger" data-ref="restoreBackup">還原這份備份…</button>
    </div>
  </div>`;

export function bindSaveBackup(
  root: HTMLElement, snapshot: () => GameSaveData | undefined,
  restore: (save: GameSaveData) => Promise<boolean | undefined>
): void {
  const by = <T extends HTMLElement>(ref: string) => root.querySelector<T>(`[data-ref="${ref}"]`)!;
  const output = by<HTMLTextAreaElement>('backupOutput');
  const pasted = by<HTMLInputElement>('backupInput');
  const file = by<HTMLInputElement>('backupFile');
  const status = by('exportStatus');
  const verifyStatus = by('verifyStatus');
  const summary = by('backupSummary');
  const details = by('backupDetails');
  const restoreButton = by<HTMLButtonElement>('restoreBackup');
  const shareButton = by<HTMLButtonElement>('shareBackup');
  const checkButton = by<HTMLButtonElement>('checkBackup');
  let validated: GameSaveData | undefined;
  let revision = 0;
  let restoring = false;

  function makeFile(): File {
    const save = snapshot();
    if (!save) throw new Error('遊戲尚未準備好。');
    const savedAt = Date.now();
    const name = 'bottle-grove-' + new Date(savedAt).toISOString().slice(0, 19).replace(/:/g, '-') + '.txt';
    return new File([exportSaveToBase64({ ...save, savedAt })], name, { type: 'text/plain' });
  }

  try {
    shareButton.hidden = !navigator.share ||
      !navigator.canShare?.({ files: [new File([''], 'bottle-grove.txt', { type: 'text/plain' })] });
  } catch {
    shareButton.hidden = true;
  }
  shareButton.addEventListener('click', async () => {
    try {
      const backup = makeFile();
      if (!navigator.canShare?.({ files: [backup] })) throw new Error();
      await navigator.share({ files: [backup], title: '瓶中微森備份' });
      status.textContent = '分享已完成。請到選擇的位置確認備份檔有存到。';
    } catch (err) {
      status.textContent = err instanceof DOMException && err.name === 'AbortError'
        ? '已取消分享，沒有自動下載。' : '無法分享，請改用「下載備份檔」。';
    }
  });
  by('downloadBackup').addEventListener('click', () => {
    try {
      const backup = makeFile();
      const url = URL.createObjectURL(backup);
      const link = document.createElement('a');
      link.href = url;
      link.download = backup.name;
      document.body.append(link);
      try { link.click(); } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }
      status.textContent = '已要求下載。請在「檔案」或下載項目確認備份檔。';
    } catch {
      status.textContent = '無法下載備份檔，請再試一次或使用備份碼。';
    }
  });
  by('exportSaveBtn').addEventListener('click', async () => {
    const save = snapshot();
    if (!save) return;
    try {
      const code = exportSaveToBase64({ ...save, savedAt: Date.now() });
      output.value = code;
      output.hidden = false;
      await navigator.clipboard.writeText(code);
      status.textContent = '已複製備份碼。內容很長時，建議改存備份檔。';
    } catch {
      status.textContent = '無法自動複製。可在下方全選，或改用下載。';
    }
  });

  function clear(message = '檢查不會更動目前的存檔。') {
    revision++;
    validated = undefined;
    summary.hidden = true;
    details.textContent = '';
    verifyStatus.textContent = message;
  }

  function verify(code: string) {
    try {
      validated = verifySaveBackup(code);
      const s = summarizeSaveBackup(validated);
      const time = new Date(s.savedAt).toLocaleString('zh-TW');
      const second = s.secondTiles === null ? '未開啟' : `${s.secondTiles} 座設施`;
      const tidal = s.tidalTiles === undefined ? '' : ` · 潮汐瓶 ${s.tidalTiles} 件造景、${s.tidalDiscoveries ?? 0} 項發現`;
      const seasonal = s.seasonalFrames === undefined ? '' : ` · 節氣外框 ${s.seasonalFrames}/24`;
      details.textContent = `${time} · ${s.balance.toLocaleString('zh-TW')} BE｜原始瓶 ${s.originalTiles} 座設施 · 第二瓶 ${second}${tidal}｜記憶卡 ${s.cards}${seasonal} · 奇遇明信片 ${s.postcards} · 瓶景明信片 ${s.photos}`;
      verifyStatus.textContent = '已驗證，尚未套用。';
      summary.hidden = false;
    } catch (err) {
      verifyStatus.textContent = err instanceof Error ? err.message : '無法讀取備份。';
    }
  }
  pasted.addEventListener('input', () => {
    file.value = '';
    clear();
  });
  checkButton.addEventListener('click', () => {
    file.value = '';
    clear();
    verify(pasted.value);
  });
  file.addEventListener('change', async () => {
    const selection = file.files?.[0];
    pasted.value = '';
    clear(selection ? '正在檢查備份檔…' : undefined);
    if (!selection) return;
    const current = revision;
    if (selection.size > MAX_BACKUP_CHARS) {
      verifyStatus.textContent = '檔案太大，請選擇瓶中微森匯出的備份。';
      return;
    }
    try {
      const code = await selection.text();
      if (current === revision) verify(code);
    } catch {
      if (current === revision) verifyStatus.textContent = '讀不到備份檔，請重新選擇。';
    }
  });
  restoreButton.addEventListener('click', async () => {
    if (!validated || restoring || !window.confirm('這份備份會取代目前的瓶景進度及收藏。確定還原？')) return;
    restoring = true;
    for (const control of [restoreButton, pasted, file, checkButton]) control.disabled = true;
    try {
      if (await restore(validated)) {
        pasted.value = '';
        file.value = '';
        clear('已還原這份備份。');
      } else {
        verifyStatus.textContent = '遊戲正忙，請再點一次還原。';
      }
    } catch {
      verifyStatus.textContent = '還原未完成，請再試一次。';
    } finally {
      restoring = false;
      for (const control of [restoreButton, pasted, file, checkButton]) control.disabled = false;
    }
  });
}
