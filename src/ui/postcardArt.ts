interface PostcardArt {
  slug: string;
  stamp: string;
  alt: string;
}

const illustrations = new Map<string, PostcardArt>([
  ['pc_firefly_lantern', {
    slug: 'firefly-lantern', stamp: '✦',
    alt: '雨夜森林裡的暖燈照著溪面，螢火蟲在倒影上畫出金色弧線。'
  }],
  ['pc_mist_brook_song', {
    slug: 'mist-brook-song', stamp: '≋',
    alt: '晨霧掩著蜿蜒的溪流，水面泛起銀色的漣漪。'
  }],
  ['pc_aurora_bottle_night', {
    slug: 'aurora-bottle-night', stamp: '✧',
    alt: '翡翠和紫羅蘭色的極光從玻璃瓶上方流過，瓶裡水岸被星光照亮。'
  }]
]);

export function postcardArtMarkup(id: string, owned: boolean, open: boolean): string {
  const art = illustrations.get(id);
  if (!art) return '';
  if (!owned) {
    return '<p class="bg-postcard-seal"><span aria-hidden="true">' + art.stamp +
      '</span> 取得這張明信片後，可翻到插畫面</p>';
  }
  return '<details class="bg-postcard-art" data-postcard-art="' + id + '"' + (open ? ' open' : '') + '>' +
    '<summary><span class="bg-postcard-art-closed">✉ 翻看插畫面</span>' +
    '<span class="bg-postcard-art-open">↩ 翻回文字面</span></summary>' +
    '<figure><img alt="' + art.alt + '" width="720" height="420" decoding="async"></figure></details>';
}

export function bindPostcardArt(section: HTMLElement): void {
  for (const details of section.querySelectorAll<HTMLDetailsElement>('[data-postcard-art]')) {
    const art = illustrations.get(details.dataset.postcardArt ?? '');
    const image = details.querySelector('img');
    if (!art || !image) continue;
    const reveal = () => {
      if (details.open && !image.hasAttribute('src')) {
        image.src = import.meta.env.BASE_URL + 'art/postcards/' + art.slug + '.svg';
      }
    };
    details.addEventListener('toggle', reveal);
    reveal();
  }
}
