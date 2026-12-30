/** Photo spot helpers. Players collect snapshots at marked places. */

export type Snapshot = { spotId: string; day: number };

export function takePhoto(photos: Snapshot[], spotId: string, day: number): Snapshot[] {
  if (photos.some((p) => p.spotId === spotId)) return photos;
  return [...photos, { spotId, day }];
}

export function hasPhoto(photos: Snapshot[], spotId: string): boolean {
  return photos.some((p) => p.spotId === spotId);
}

export function photoCount(photos: Snapshot[], spotIds: string[]): number {
  return spotIds.filter((id) => hasPhoto(photos, id)).length;
}
