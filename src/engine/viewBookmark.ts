type CameraPoint = Readonly<{ x: number; y: number }>;
export type ViewBookmark = Readonly<{ bottle: string; offset: CameraPoint }>;

export function rememberView(
  current: ViewBookmark | undefined, bottle: string, camera: CameraPoint, center: CameraPoint
): ViewBookmark {
  // Re-focusing a visitor in the same bottle is still part of the same excursion.
  if (current?.bottle === bottle) return current;
  return { bottle, offset: { x: camera.x - center.x, y: camera.y - center.y } };
}

export function recallView(bookmark: ViewBookmark | undefined, bottle: string, center: CameraPoint): CameraPoint | undefined {
  if (bookmark?.bottle !== bottle) return;
  return { x: center.x + bookmark.offset.x, y: center.y + bookmark.offset.y };
}
