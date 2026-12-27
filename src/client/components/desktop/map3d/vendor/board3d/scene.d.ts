export const PLANET_RADIUS: number;
export const SHADOW_EXTENT: number;
/** The layer of three.js with only the clouds and the lights. */
export const CLOUD_LAYER: number;
/** Builds the three.js scene. Internal: use Board3D from board3d.js. */
export function buildScene(options: Record<string, unknown>): Record<string, unknown>;
