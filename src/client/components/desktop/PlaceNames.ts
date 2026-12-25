import {BoardName} from '@/common/boards/BoardName';
import {SpaceModel} from '@/common/models/SpaceModel';

/** The names on each printed map, by the coordinate label of their space. */
const PLACES: Readonly<Record<BoardName, Readonly<Record<string, string>>>> = {
  [BoardName.THARSIS]: {
    B2: 'Tharsis Tholus',
    C1: 'Ascraeus Mons',
    D1: 'Pavonis Mons',
    E1: 'Arsia Mons',
    E3: 'Noctis City',
  },
  [BoardName.HELLAS]: {},
  [BoardName.ELYSIUM]: {
    B1: 'Hecates Tholus',
    C1: 'Elysium Mons',
    C7: 'Olympus Mons',
    E9: 'Arsia Mons',
  },
  [BoardName.UTOPIA_PLANITIA]: {},
  [BoardName.VASTITAS_BOREALIS]: {
    A3: 'Hecates Tholus',
    B6: 'Elysium Mons',
    D1: 'Alba Mons',
    D8: 'Viking 2',
    G1: 'Uranius Tholus',
    J1: 'Viking 1',
  },
  [BoardName.TERRA_CIMMERIA]: {
    A3: 'Albor Tholus',
    C3: 'MSL Curiosity',
    D1: 'Tyrrhenus Mons',
    D7: 'Apollinaris Mons',
    F1: 'Hadriacus Mons',
  },
  // The old board has no names on this map. These are from the comments in the server's `AmazonisPlanitiaBoard`.
  [BoardName.AMAZONIS_PLANITIA]: {
    E1: 'Hecates Tholus',
    H7: 'Olympus Mons',
    H9: 'Ascraeus Mons',
    J8: 'Pavonis Mons',
    K7: 'Arsia Mons',
  },
  [BoardName.ARABIA_TERRA]: {
    C7: 'Tikhonarov',
    H3: 'Ladon',
    H6: 'Flaugergues',
    J5: 'Charybdis',
  },
  [BoardName.VASTITAS_BOREALIS_FAN]: {
    A5: 'Elysium Mons',
    B5: 'Alba Fossae',
    D1: 'Ceranius Fossae',
    D2: 'Alba Mons',
  },
  [BoardName.AMAZONIS_PLANITIA_FAN]: {
    B2: 'Albor Tholus',
    E7: 'Anseris Mons',
    F6: 'Pindus Mons',
    G4: 'Ulysses Tholus',
  },
  [BoardName.TERRA_CIMMERIA_FAN]: {
    A3: 'Albor Tholus',
    D1: 'Tyrrhenus Mons',
    D7: 'Apollinaris Mons',
    F1: 'Hadriacus Mons',
  },
  [BoardName.HOLLANDIA]: {},
};

/**
 * The names of volcanoes and other places on the maps, as on the old board. They are the same in every language.
 *
 * The contract spec fails when a volcanic space of the server has no name here.
 */
export class PlaceNames {
  /** The name of the place on `space`. `undefined` for most spaces. */
  public static of(boardName: BoardName, space: SpaceModel): string | undefined {
    return space.a9 === undefined ? undefined : PLACES[boardName][space.a9];
  }

  /** The coordinate labels of all the spaces on `boardName` that have a name. */
  public static labels(boardName: BoardName): ReadonlyArray<string> {
    return Object.keys(PLACES[boardName]);
  }
}
