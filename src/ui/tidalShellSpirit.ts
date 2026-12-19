import { TIDAL_SIZE, type TidalPoint } from '@/engine/tidalBottle';
import type { ShellSpiritScene } from '@/engine/tidalShellSpirit';

const point = ({ x, y }: TidalPoint) =>
  'left:' + ((x + .5) * 100 / TIDAL_SIZE) + '%;top:' + ((y + .5) * 100 / TIDAL_SIZE) + '%';

const net = '<svg class="bg-tidal-shell-net" viewBox="0 0 100 70">' +
  '<path d="M10 26L55 43M34 36l20 28 26-11 1-18M43 44l21 16m-12-22 16 18m4-19L61 62m2-24L51 56" fill="none" stroke="#ead7aa" stroke-width="3" stroke-linecap="round"/>' +
  '<ellipse cx="58" cy="39" rx="24" ry="7" fill="none" stroke="#895832" stroke-width="5" transform="rotate(9 58 39)"/>' +
  '<path class="bg-tidal-shell-fish" d="M48 36q10-12 21-4l7-4-2 9 3 5-8-4q-13 6-21-2Z" fill="#defff4" stroke="#34777a" stroke-width="2"/>' +
  '</svg>';

export function tidalShellSpiritMarkup(scene: ShellSpiritScene): string {
  return '<div class="bg-tidal-shell-layer" data-shell-action="' + scene.action + '" aria-hidden="true">' +
    (scene.naturalLedge ? '<i class="bg-tidal-shell-ledge" style="' + point(scene.to) + '"></i>' : '') +
    '<div class="bg-tidal-shell-walker" style="' + point(scene.from) + '">' +
    '<img class="bg-tidal-shell-snail" src="/art/visitors/luoji-tide.webp" alt="" draggable="false">' +
    (scene.action === 'fish' ? '<img class="bg-tidal-shell-fisher" src="/art/visitors/luoji-fisher.webp" alt="" draggable="false">' + net : '') + '</div>' +
    (scene.action === 'fish' ? '<i class="bg-tidal-shell-rings" style="' + point(scene.pool) + '"></i>' : '') +
    '</div>';
}

export const shellSpiritHint = (stage: number, high: boolean, scene?: ShellSpiritScene): string => {
  if (!scene) return high && stage === 1
    ? '螺姬需要一處露出水面的落腳處。試著在她的潮痕石旁留一格乾岸，或放一塊較高的潮痕石。'
    : '螺姬線索：讓一塊低潮時露出的潮痕石貼著潮水池。';
  if (scene.action === 'climb') return '水位升高了，螺姬正背著螺殼往乾岸爬。看過後再退潮，池裡會有小魚。';
  if (scene.action === 'fish') return stage >= 3
    ? '退潮露出淺灘，螺姬又化成人形來提網撈魚了。'
    : '潮水退去，螺姬化成人形在淺灘提網。看她撈起小魚，就會收錄三星立繪。';
  return '螺姬在潮痕石旁探頭。看過初見後，切到高水位看看她把家搬去哪。';
};

/** Observe the real rendered visitor, not the tide button, before recording any card step. */
export class TidalShellSpiritPlayer {
  private job = 0;
  private signature = '';
  private readonly done = new Set<string>();
  private activeTime = 0;
  private timestamp = 0;

  stop(reset = true): void {
    cancelAnimationFrame(this.job);
    this.job = 0;
    this.timestamp = 0;
    if (reset) {
      this.signature = '';
      this.activeTime = 0;
      this.done.clear();
    }
  }

  bind(panel: HTMLDialogElement, scene: ShellSpiritScene, witness: (stage: 1 | 2 | 3) => void): void {
    this.stop(false);
    const sig = JSON.stringify(scene);
    if (sig !== this.signature) {
      this.signature = sig;
      this.activeTime = 0;
    }
    const layer = panel.querySelector<HTMLElement>('.bg-tidal-shell-layer');
    const walker = layer?.querySelector<HTMLElement>('.bg-tidal-shell-walker');
    const sprite = walker?.querySelector<HTMLImageElement>('.bg-tidal-shell-snail');
    const fisher = walker?.querySelector<HTMLImageElement>('.bg-tidal-shell-fisher');
    if (!layer || !walker || !sprite) return;
    const art = fisher ? [sprite, fisher] : [sprite];
    const duration = scene.action === 'first' ? 1050 : scene.action === 'climb' ? 1500 : 1850;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = (progress: number, reveal: boolean) => {
      const travel = reduced ? 1 : Math.min(1, progress * (scene.action === 'fish' ? 2.8 : 1.3));
      const x = scene.from.x + (scene.to.x - scene.from.x) * travel;
      const y = scene.from.y + (scene.to.y - scene.from.y) * travel;
      walker.style.left = ((x + .5) * 100 / TIDAL_SIZE) + '%';
      walker.style.top = ((y + .5) * 100 / TIDAL_SIZE) + '%';
      if (!reduced && !reveal) walker.style.translate = '0 ' + (-Math.sin(travel * Math.PI) * (scene.action === 'climb' ? 6 : 2)) + 'px';
      else walker.style.removeProperty('translate');
      if (reveal && scene.action === 'fish') layer.classList.add('is-fishing');
    };
    const tick = (now: number) => {
      if (!panel.open || !walker.isConnected) return;
      const rect = walker.getBoundingClientRect(), bounds = panel.getBoundingClientRect();
      const visibleHeight = Math.min(rect.bottom, bounds.bottom, window.innerHeight) - Math.max(rect.top, bounds.top, 0);
      const visibleWidth = Math.min(rect.right, bounds.right, window.innerWidth) - Math.max(rect.left, bounds.left, 0);
      const visible = !document.hidden && rect.height > 0 && visibleHeight >= rect.height * .68 &&
        visibleWidth >= rect.width * .68 && art.every(image => image.complete && image.naturalWidth > 0);
      if (!visible) {
        this.timestamp = 0;
      } else {
        if (this.timestamp) this.activeTime += Math.min(50, Math.max(0, now - this.timestamp));
        this.timestamp = now;
      }
      const progress = Math.min(1, this.activeTime / (reduced ? 500 : duration));
      frame(progress, progress >= (reduced ? 0 : .62));
      if (visible && progress === 1) {
        if (scene.witness && !this.done.has(sig)) {
          this.done.add(sig);
          witness(scene.witness);
        }
        return;
      }
      if (art.some(image => image.complete && !image.naturalWidth)) return;
      this.job = requestAnimationFrame(tick);
    };
    frame(Math.min(1, this.activeTime / duration), this.activeTime >= duration * .62);
    this.job = requestAnimationFrame(tick);
  }
}
