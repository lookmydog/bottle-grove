export type MaxStarArtState =
  | { status: 'locked' }
  | { status: 'ready'; title: string; imageUrl: string; alt: string };

const MAX_STAR_ART: Readonly<Partial<Record<string, Omit<Extract<MaxStarArtState, { status: 'ready' }>, 'status'>>>> = {
  frog_rain: {
    title: '葉傘下的雨歌',
    imageUrl: '/art/max-star/rain-frog-leaf-song.jpg',
    alt: '雨蛙蹲在葉傘下，望著滴入溪中的雨滴與漣漪'
  },
  moonshadow_cat_spirit: {
    title: '泉邊的月影',
    imageUrl: '/art/max-star/moonshadow-spring.jpg',
    alt: '月影貓靈蹲在苔石上，輕觸泉水裡的月亮倒影'
  }
};

export function getMaxStarArt(
  cardId: string, state?: { unlocked: boolean; stars: number }
): MaxStarArtState | undefined {
  if (!state?.unlocked || !Object.hasOwn(MAX_STAR_ART, cardId)) return undefined;
  const art = MAX_STAR_ART[cardId]!;
  return state.stars === 3 ? { status: 'ready', ...art } : { status: 'locked' };
}
