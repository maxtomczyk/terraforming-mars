export type TileId = keyof typeof TILES;
export type MarkerShape = 'plus' | 'triangle' | 'diamond' | 'star' | 'circle' | 'square';
export type Marker = { color: string; shape: MarkerShape };

export type Space3D = {
  id?: string;
  /** 0-based, top to bottom. The board is centred on the middle row. */
  row: number;
  /** 0-based, left to right */
  col: number;
  tile?: TileId;
  owner?: Marker;
  /** Drawn only while the space has no tile. Unknown keys use `bonusIcons`, then a "?" plate. */
  bonuses?: Array<'plant' | 'steel' | 'titanium' | 'card' | string>;
  reserved?: 'ocean' | 'volcanic' | 'noctis';
};

export type BoardState = {
  spaces: Space3D[];
  /** 0..1, rounded to 1 / TERRAFORM_STEPS */
  terraform: number;
  /** Overrides cityStageFor(terraform) */
  cityStage?: 1 | 2 | 3;
};

export type QualitySettings = {
  samples: number;
  shadowMap: number;
  terrainRings: number;
  terrainSegments: number;
  tileDetail: number;
  foliageDetail: number;
};

/** CSS px inside the container: where the board centre lands and the length of one hex side there. */
export type View = { x: number; y: number; scale: number };

export const TILES: Record<string, { model: string; name: string; set: string; ground: 'land' | 'water' | 'dry' | 'moon'; board: 'mars' | 'moon' }>;
export const QUALITY: Record<'low' | 'medium' | 'high', QualitySettings>;
export const LOOK: { exposure: number; bloomThreshold: number; bloomStrength: number; rimEarly: number[]; rimLate: number[] };
export const TERRAFORM_STEPS: number;
export function cityStageFor(terraform: number): 1 | 2 | 3;
/** The cells that scene.js draws. `nb` holds the neighbour on each side, or null. */
export function toCells(spaces: Space3D[]): Array<{ id: string; r: number; i: number; x: number; z: number; nb: unknown[] }>;

export class Board3D {
  constructor(options: {
    container: HTMLElement;
    view?: View;
    quality?: 'low' | 'medium' | 'high' | QualitySettings;
    bonusIcons?: Record<string, CanvasImageSource>;
    /** Called when progressive rendering has converged. */
    onReady?: () => void;
    /** Called with every picture that replaces the last one. */
    onShow?: () => void;
  });
  update(state: BoardState): void;
  setHighlight(ids: string[], color?: string): void;
  pick(clientX: number, clientY: number): string | null;
  project(id: string, height?: number): { x: number; y: number } | null;
  /**
   * Draws the clouds on `canvas` instead of in the picture. It is wider by `margin` hex sides on the left and on the
   * right, and has the width 0 without clouds.
   */
  setCloudCanvas(canvas: HTMLCanvasElement | undefined, margin?: number): void;
  setView(view: View): void;
  /** Shows `view` at once with the last picture. Call `settle` when it stays. */
  moveView(view: View): void;
  settle(): void;
  /** The view of the picture on screen, before `moveView` moved it. */
  readonly shown?: View;
  copyPicture(canvas: HTMLCanvasElement, view: View): boolean;
  resize(): void;
  invalidate(): void;
  dispose(): void;
}
