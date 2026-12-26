/**
 * Adapter: SpaceModel[] from the terraforming-mars client -> `spaces` for Board3D.
 * `rows` holds the number of spaces in each row; by default the standard 61-space hexagon. Enums are
 * passed in, so this file does not import anything from the game.
 */
const ROWS = [5, 6, 7, 8, 9, 8, 7, 6, 5];
const BONUS = { PLANT: 'plant', STEEL: 'steel', TITANIUM: 'titanium', DRAW_CARD: 'card' };

/** @param {(color: string) => {color: string, shape: string}} marker colour and shape shown in the players bar */
export function spacesFromGame(models, { TileType, SpaceBonus, marker, rows = ROWS }) {
  const onMars = models.filter((s) => s.spaceType !== 'colony' && /^\d+$/.test(s.id)).sort((a, b) => Number(a.id) - Number(b.id));
  const expected = rows.reduce((sum, length) => sum + length, 0);
  if (onMars.length !== expected) throw new Error(`Board3D expected ${expected} spaces, got ${onMars.length}`);
  let row = 0, col = 0;
  return onMars.map((s) => {
    const out = {
      id: s.id,
      row,
      col,
      tile: s.tileType === undefined ? undefined : TileType[s.tileType],
      owner: s.color ? marker(s.color) : undefined,
      bonuses: s.bonus.map((b) => BONUS[SpaceBonus[b]] || SpaceBonus[b].toLowerCase()),
      reserved: s.highlight || (s.spaceType === 'ocean' || s.spaceType === 'cove' ? 'ocean' : undefined),
    };
    if (++col === rows[row]) (row++, (col = 0));
    return out;
  });
}

/** 0 = untouched red planet, 1 = all three parameters at maximum. */
export function terraformProgress({ temperature, oxygenLevel, oceans }) {
  const part = (v, min, max) => Math.min(1, Math.max(0, (v - min) / (max - min)));
  return (part(temperature, -30, 8) + part(oxygenLevel, 0, 14) + part(oceans, 0, 9)) / 3;
}
