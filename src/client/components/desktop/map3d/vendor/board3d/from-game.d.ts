import type { Marker, Space3D } from './board3d.js';
export function spacesFromGame(
  models: ReadonlyArray<{ id: string; spaceType: string; bonus: number[]; color?: string; tileType?: number; highlight?: 'noctis' | 'volcanic' }>,
  deps: { TileType: any; SpaceBonus: any; marker: (color: string) => Marker; rows?: ReadonlyArray<number> },
): Space3D[];
export function terraformProgress(p: { temperature: number; oxygenLevel: number; oceans: number }): number;
