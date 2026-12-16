import { TIDAL_SIZE } from '@/engine/tidalBottle';
import type { TidalCrabStop } from '@/engine/tidalCrabRoute';
import { tidalVisitorMarkup } from './tidalVisitorArt';

const center = (n: number) => (n + .5)*100/TIDAL_SIZE+'%';
/** Expose a small optional path trace, without tinting other sightings or water. */
export function tidalCrabMarkup(path: TidalCrabStop[], trace: boolean, high = false): string {
  if (!path.length) return '';
  const start = path[0], end = path[path.length-1];
  const guide = trace ? '<svg class="bg-tidal-crab-trace' + (high ? ' is-high' : '') + '" viewBox="0 0 8 8" aria-hidden="true">' +
    '<polyline points="'+path.map(p => (p.x+.5)+','+(p.y+.5)).join(' ')+'"/>' +
    '<circle cx="'+(end.x+.5)+'" cy="'+(end.y+.5)+'" r=".32"/></svg>' : '';
  return '<div class="bg-tidal-crab-layer" aria-hidden="true">'+ guide +
    '<span class="bg-tidal-crab-walker" style="left:'+center(start.x)+';top:'+center(start.y)+'">' +
    tidalVisitorMarkup(['hermit'])+'</span></div>';
}

export function playTidalCrabWalk(root: ParentNode, path: TidalCrabStop[], elapsed: number): void {
  const crab = root.querySelector<HTMLElement>('.bg-tidal-crab-walker');
  if (!crab || !path.length) return;
  const frame = (p: TidalCrabStop, transform = 'translate(-50%, -50%)', opacity = 1) =>
    ({left:center(p.x),top:center(p.y),transform,opacity});
  const last = path[path.length-1], home = last.stop === 'wood';
  const rest = frame(last, home ? 'translate(-40%, -31%) scale(.64)' : undefined, home ? .87 : 1);
  Object.assign(crab.style, rest);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof crab.animate !== 'function') return;
  let time = 0;
  const timed: {time: number; pose: ReturnType<typeof frame>}[] = [{time,pose:frame(path[0])}];
  const push = (delta: number, pose: ReturnType<typeof frame>) => timed.push({time:time+=delta,pose});
  push(460,frame(path[0]));
  for (let i=1; i<path.length; i++) {
    const step = path[i], last = path[i-1];
    if (step.stop === 'stepping-rock' || last.stop === 'stepping-rock') {
      push(200,frame({x:(last.x+step.x)/2,y:(last.y+step.y)/2,stop:step.stop},'translate(-50%, -65%) rotate(-6deg)'));
      push(220,frame(step));
    } else push(470,frame(step));

    if (step.stop === 'shell') {
      push(165,frame(step,'translate(-50%, -56%) rotate(-13deg)'));
      push(210,frame(step,'translate(-50%, -49%) rotate(9deg)'));
      push(180,frame(step));
    } else if (step.stop === 'rock') push(240,frame(step));
  }
  if (!home) {
    push(350,frame(last,'translate(-50%, -56%)'));
    push(340,frame(last));
  } else push(460,rest);
  if (elapsed >= time) return;
  const animation = crab.animate(timed.map(entry => ({...entry.pose,offset:entry.time/time})), {duration:time,fill:'both'});
  animation.currentTime = Math.max(0,elapsed);
}
