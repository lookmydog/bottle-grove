import { Assets, Rectangle, Sprite, Texture } from 'pixi.js';
import { VISITOR_ATLAS, visitorAtlasUrl, type VisitorArt } from './visitorAtlas';

export const SINGLE_VISITOR_ART = ['mist-seed-fairy','dewdrop-deer','lantern-sprite','dream-tapir','dream-tapir-awake'] as const;
type SingleVisitorArt = typeof SINGLE_VISITOR_ART[number];
const cache = new Map<VisitorArt | SingleVisitorArt, Promise<readonly Texture[]>>();

/** Share atlas textures between encounters; an unavailable atlas leaves the original art visible. */
export class VisitorSprite extends Sprite {
  private frames?: readonly Texture[];
  private widest = 1;

  constructor(art: Exclude<VisitorArt, 'eel'> | SingleVisitorArt) {
    super();
    this.visible = false;
    this.eventMode = 'none';
    let loading = cache.get(art);
    if (!loading) {
      const atlasArt=(art in VISITOR_ATLAS) ? art as VisitorArt : undefined;
      const url=atlasArt ? visitorAtlasUrl(atlasArt) : `/art/visitors/${art}.webp`;
      loading = Assets.load<Texture>(url).then(atlas => atlasArt ? VISITOR_ATLAS[atlasArt].map(([x,y,w,h]) =>
        new Texture({source:atlas.source,frame:new Rectangle(x,y,w,h)})) : [atlas]);
      cache.set(art,loading);
    }
    void loading.then(frames=>{
      if (this.destroyed) return;
      this.frames = frames;
      this.widest = Math.max(...frames.map(frame=>frame.width));
    }).catch(()=>{ /* Failed assets do not prevent rendering or observation. */ });
  }

  draw(frame:number, width:number, heightFactor = 1): boolean {
    this.visible = Boolean(this.frames);
    if (!this.frames) return false;
    this.texture = this.frames[frame] ?? this.frames[0];
    this.scale.set(width/this.widest,width/this.widest*heightFactor);
    return true;
  }
}
