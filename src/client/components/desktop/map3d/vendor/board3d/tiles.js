/**
 * Tile catalogue: game TileType name -> 3D model.
 * `ground`: 'land' | 'water' (sits on an ocean space) | 'dry' (stays red Mars even late in the game) | 'moon'.
 * `board`: 'mars' tiles are drawn by Board3D; 'moon' tiles exist as GLB only (no Moon board was designed).
 */
export const TILES = {
  GREENERY: { model: 'F', name: 'Greenery', set: 'base', ground: 'land', board: 'mars' },
  OCEAN: { model: 'O', name: 'Ocean', set: 'base', ground: 'water', board: 'mars' },
  CITY: { model: 'C', name: 'City', set: 'base', ground: 'land', board: 'mars' },
  CAPITAL: { model: 'K', name: 'Capital', set: 'base', ground: 'land', board: 'mars' },
  NOCTIS_CITY: { model: 'noctis', name: 'Noctis City', set: 'base', ground: 'land', board: 'mars' },
  COMMERCIAL_DISTRICT: { model: 'comm', name: 'Commercial District', set: 'base', ground: 'land', board: 'mars' },
  INDUSTRIAL_CENTER: { model: 'ind', name: 'Industrial Center', set: 'base', ground: 'land', board: 'mars' },
  MINING_AREA: { model: 'mine', name: 'Mining Area', set: 'base', ground: 'land', board: 'mars' },
  MINING_RIGHTS: { model: 'rights', name: 'Mining Rights', set: 'base', ground: 'land', board: 'mars' },
  MOHOLE_AREA: { model: 'mohole', name: 'Mohole Area', set: 'base', ground: 'land', board: 'mars' },
  ECOLOGICAL_ZONE: { model: 'paw', name: 'Ecological Zone', set: 'base', ground: 'land', board: 'mars' },
  NATURAL_PRESERVE: { model: 'mars', name: 'Natural Preserve', set: 'base', ground: 'dry', board: 'mars' },
  NUCLEAR_ZONE: { model: 'nuke', name: 'Nuclear Zone', set: 'base', ground: 'land', board: 'mars' },
  RESTRICTED_AREA: { model: 'restr', name: 'Restricted Area', set: 'base', ground: 'land', board: 'mars' },
  LAVA_FLOWS: { model: 'volc', name: 'Lava Flows', set: 'base', ground: 'land', board: 'mars' },

  BIOFERTILIZER_FACILITY: { model: 'bio', name: 'Biofertilizer Facility', set: 'ares', ground: 'land', board: 'mars' },
  METALLIC_ASTEROID: { model: 'metast', name: 'Metallic Asteroid', set: 'ares', ground: 'dry', board: 'mars' },
  SOLAR_FARM: { model: 'solar', name: 'Solar Farm', set: 'ares', ground: 'land', board: 'mars' },
  OCEAN_FARM: { model: 'ofarm', name: 'Ocean Farm', set: 'ares', ground: 'water', board: 'mars' },
  OCEAN_SANCTUARY: { model: 'osanct', name: 'Ocean Sanctuary', set: 'ares', ground: 'water', board: 'mars' },
  DUST_STORM_MILD: { model: 'dust1', name: 'Mild Dust Storm', set: 'ares', ground: 'dry', board: 'mars' },
  DUST_STORM_SEVERE: { model: 'dust2', name: 'Severe Dust Storm', set: 'ares', ground: 'dry', board: 'mars' },
  EROSION_MILD: { model: 'ero1', name: 'Mild Erosion', set: 'ares', ground: 'dry', board: 'mars' },
  EROSION_SEVERE: { model: 'ero2', name: 'Severe Erosion', set: 'ares', ground: 'dry', board: 'mars' },
  MINING_STEEL_BONUS: { model: 'msteel', name: 'Mining (Steel)', set: 'ares', ground: 'land', board: 'mars' },
  MINING_TITANIUM_BONUS: { model: 'mtit', name: 'Mining (Titanium)', set: 'ares', ground: 'land', board: 'mars' },

  WETLANDS: { model: 'wet', name: 'Wetlands', set: 'pathfinders', ground: 'land', board: 'mars' },
  RED_CITY: { model: 'redcity', name: 'Red City', set: 'pathfinders', ground: 'dry', board: 'mars' },
  CRASHLANDING: { model: 'crash', name: 'Crashlanding', set: 'pathfinders', ground: 'dry', board: 'mars' },
  OCEAN_CITY: { model: 'ocity', name: 'Ocean City', set: 'pathfinders', ground: 'water', board: 'mars' },

  DEIMOS_DOWN: { model: 'deimos', name: 'Deimos Down', set: 'promo', ground: 'dry', board: 'mars' },
  GREAT_DAM: { model: 'dam', name: 'Great Dam', set: 'promo', ground: 'land', board: 'mars' },
  MAGNETIC_FIELD_GENERATORS: { model: 'mag', name: 'Magnetic Field Generators', set: 'promo', ground: 'land', board: 'mars' },
  NEW_HOLLAND: { model: 'holland', name: 'New Holland', set: 'promo', ground: 'water', board: 'mars' },
  NEURAL_INSTANCE: { model: 'neural', name: 'Neural Instance', set: 'promo', ground: 'land', board: 'mars' },
  MAN_MADE_VOLCANO: { model: 'mmv', name: 'Man-Made Volcano', set: 'underworld', ground: 'land', board: 'mars' },

  MOON_MINE: { model: 'mmine', name: 'Mine', set: 'moon', ground: 'moon', board: 'moon' },
  MOON_HABITAT: { model: 'mhab', name: 'Habitat', set: 'moon', ground: 'moon', board: 'moon' },
  MOON_ROAD: { model: 'mroad', name: 'Road', set: 'moon', ground: 'moon', board: 'moon' },
  LUNA_TRADE_STATION: { model: 'mtrade', name: 'Luna Trade Station', set: 'moon', ground: 'moon', board: 'moon' },
  LUNA_MINING_HUB: { model: 'mhub', name: 'Luna Mining Hub', set: 'moon', ground: 'moon', board: 'moon' },
  LUNA_TRAIN_STATION: { model: 'mtrain', name: 'Luna Train Station', set: 'moon', ground: 'moon', board: 'moon' },
  LUNAR_MINE_URBANIZATION: { model: 'murban', name: 'Lunar Mine Urbanization', set: 'moon', ground: 'moon', board: 'moon' },
};
