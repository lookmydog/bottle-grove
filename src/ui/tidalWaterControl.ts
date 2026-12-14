import { TidalWaterMotion } from '@/engine/tidalWaterMotion';
import { TidalWaterSurface } from '@/ui/tidalWaterSurface';

type MotionAPI = typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

/** Sensor access is opt-in, session-only, and scoped to a visible tidal garden. */
export class TidalWaterControl {
  private readonly waves = new TidalWaterMotion();
  private readonly surface = new TidalWaterSurface();
  private enabled = false;
  private active = false;
  private open = false;
  private listening = false;
  private awaitingPermission = false;
  private counter = 0;
  private frameId?: number;
  private sampleTimeout?: number;
  private receivedSample = false;
  private message = '';

  constructor(private readonly el: HTMLDialogElement) {}

  enter(): void {
    this.open = true;
    document.addEventListener('visibilitychange', this.sync);
    this.setGarden(true);
  }

  leave(): void {
    this.open = false;
    this.counter++;
    if (this.awaitingPermission) this.message = '';
    this.awaitingPermission = false;
    document.removeEventListener('visibilitychange', this.sync);
    this.setGarden(false);
  }

  setGarden(active: boolean): void {
    this.active = active;
    this.surface.bind(active ? this.el.querySelector<HTMLElement>('.bg-tidal-grid') : null);
    this.sync();
    this.updateControls();
  }

  get markup(): string {
    return '<div class="bg-tidal-water-controls" role="group" aria-label="水面效果">' +
      '<button type="button" data-command="motion" aria-pressed="false">手機晃動</button>' +
      '<button type="button" data-command="ripple">輕拍水面</button>' +
      '</div><p class="bg-tidal-water-status" data-tidal-water-status role="status" hidden></p>';
  }

  async toggle(): Promise<void> {
    if (this.awaitingPermission || !this.active || !this.open) return;
    if (this.enabled) {
      this.enabled = false;
      this.message = '手機晃動已關閉，仍可輕拍水面。';
      this.sync();
      this.updateControls();
      return;
    }
    const api = window.DeviceMotionEvent as MotionAPI | undefined;
    if (!window.isSecureContext || !api) {
      this.message = '這個瀏覽器無法讀取手機晃動，仍可輕拍水面。';
      this.updateControls();
      return;
    }

    const request = ++this.counter;
    try {
      // Call within the click gesture, before any other asynchronous action (required by Safari).
      this.awaitingPermission = true;
      const permission = api.requestPermission?.();
      if (permission && await permission !== 'granted') {
        if (request === this.counter) this.message = '未開放動作感應，仍可輕拍水面。';
        return;
      }
      if (request !== this.counter || !this.open) return;
      this.enabled = true;
      this.message = '動作感應已開啟，輕輕晃一下手機。';
      this.sync();
    } catch {
      if (request === this.counter) this.message = '無法開啟動作感應，仍可輕拍水面。';
    } finally {
      if (request === this.counter) {
        this.awaitingPermission = false;
        this.updateControls();
      }
    }
  }

  tap(): void {
    if (!this.open || !this.active || document.hidden) return;
    const now = performance.now();
    this.waves.tap(now);
    this.surface.splash({ start: now, x: 0, y: 0, strength: 0.89, kind: 'tap' });
    this.requestFrame();
  }

  private readonly sync = () => {
    const visible = this.open && this.active && !document.hidden;
    const want = visible && this.enabled;
    if (want === this.listening) {
      if (!visible) this.clearWave();
      return;
    }
    this.listening = want;
    this.clearWave();
    this.receivedSample = false;
    if (want) {
      window.addEventListener('devicemotion', this.handleMotion, { passive: true });
      this.sampleTimeout = window.setTimeout(() => {
        if (this.listening && !this.receivedSample) {
          this.message = '目前沒有收到動作訊號；你也可以輕拍水面。';
          this.updateControls();
        }
      }, 2800);
    } else {
      window.removeEventListener('devicemotion', this.handleMotion);
      if (this.sampleTimeout !== undefined) window.clearTimeout(this.sampleTimeout);
      this.sampleTimeout = undefined;
    }
  };

  private readonly handleMotion = (event: DeviceMotionEvent) => {
    if (!this.listening || !this.open || !this.active || document.hidden) return;
    const angle = window.screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0;
    const now = performance.now();
    const sample = this.waves.sample(event.acceleration, event.accelerationIncludingGravity, now, angle);
    if (sample.available && !this.receivedSample) {
      this.receivedSample = true;
      this.message = '動作感應已開啟，輕輕晃一下手機。';
      this.updateControls();
    }
    if (sample.wave) {
      const wave = this.waves.frame(now);
      this.surface.splash({ start: now, x: wave.x, y: wave.y, strength: Math.min(0.85, wave.amount * 1.44), kind: 'shake' });
      this.requestFrame();
    }
  };

  private requestFrame(): void {
    if (this.frameId === undefined) this.frameId = requestAnimationFrame(this.animate);
  }

  private readonly animate = (time: number) => {
    this.frameId = undefined;
    if (!this.open || !this.active || document.hidden) return;
    const wave = this.waves.frame(time);
    const ripplesActive = this.surface.frame(time);
    if (wave.amount > 0) {
      this.el.style.setProperty('--bg-tidal-wave-x', (wave.x * 0.42).toFixed(2) + 'px');
      this.el.style.setProperty('--bg-tidal-wave-y', (wave.y * 0.42).toFixed(2) + 'px');
    } else this.clearStyle();
    if (ripplesActive || wave.amount > 0) this.requestFrame();
  };

  private clearStyle(): void {
    this.el.style.removeProperty('--bg-tidal-wave-x');
    this.el.style.removeProperty('--bg-tidal-wave-y');
  }

  private clearWave(): void {
    if (this.frameId !== undefined) cancelAnimationFrame(this.frameId);
    this.frameId = undefined;
    this.waves.reset();
    this.surface.reset();
    this.clearStyle();
  }

  private updateControls(): void {
    const toggle = this.el.querySelector<HTMLButtonElement>('[data-command="motion"]');
    const status = this.el.querySelector<HTMLElement>('[data-tidal-water-status]');
    if (!toggle || !status) return;
    const label = this.awaitingPermission ? '等待感應設定…' : '手機晃動：' + (this.enabled ? '開' : '關');
    if (toggle.textContent !== label) toggle.textContent = label;
    toggle.disabled = this.awaitingPermission;
    toggle.setAttribute('aria-pressed', String(this.enabled));
    if (status.textContent !== this.message) status.textContent = this.message;
    status.hidden = !this.message;
  }
}
