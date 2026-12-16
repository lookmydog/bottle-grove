import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';

/** A non-interactive plaque outside the playable diamond. */
export class PostcardFrameLayer extends Container {
  private readonly wood = new Graphics();
  private readonly deck = new Graphics();
  private readonly picture = new Sprite();
  private readExhibit?: () => void;
  private url?: string;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.picture.anchor.set(.5);
    this.addChild(this.deck,this.wood,this.picture);
    this.deck
      .roundRect(-38,-18,79,44,5).fill(0x5d4c2e).stroke({color:0xcaa965,width:1})
      .roundRect(-35,-21,73,45,5).fill(0xc2a878).stroke({color:0xffe0a0,width:1});
    this.deck.visible = false;
    this.hitArea = new Rectangle(-38,-24,79,50);
    this.on('pointertap', event => {
      if (!this.readExhibit) return;
      event.stopPropagation();
      this.readExhibit();
    });
    this.wood
      .roundRect(-34,-22,68,47,5).fill({color:0x120c09,alpha:.57})
      .roundRect(-34,-24,68,46,5).fill(0x694735).stroke({color:0xc48d59,width:1.4})
      .roundRect(-29,-19,58,36,2).fill(0xead7af).stroke({color:0x38251a,width:1.1})
      .moveTo(-30,19).lineTo(30,19).stroke({color:0xa67852,width:.8})
      .circle(-31,-22,1).circle(31,-22,1).fill(0xf1c887);
  }

  setPicture(url: string | undefined, readExhibit?: () => void): void {
    this.readExhibit = readExhibit;
    this.deck.visible = Boolean(readExhibit);
    this.eventMode = readExhibit ? 'static' : 'none';
    this.cursor = readExhibit ? 'pointer' : 'default';
    if (url === this.url) return;
    this.url = url;
    // A purchased but empty frame stays in the workshop, not in the scene.
    this.visible = this.picture.visible = false;
    if (!url) return;
    void Assets.load<Texture>(url).then(texture => {
      if (this.destroyed || this.url !== url) return;
      this.picture.texture = texture;
      const fit = Math.min(56 / texture.width, 34 / texture.height);
      this.picture.scale.set(fit);
      this.picture.y = -1;
      this.visible = this.picture.visible = true;
    }).catch(() => { /* A missing image should not show a stale picture. */ });
  }
}
