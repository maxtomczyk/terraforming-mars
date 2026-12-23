<template>
  <div class="select_space_cont">
    <ConfirmDialog
      message="Place your tile here?"
      :enableDontShowAgainCheckbox="true"
      ref="confirmation"
      @accept="confirmPlacement"
      @dismiss="cancelPlacement"
      @cancel="onDialogCancel"
      @hide="hideDialog" />
    <div v-if="showtitle" class="wf-select-space">
      {{ $t(playerinput.title) }}
      <GoToMap :playerinput="playerinput" />
    </div>
    <div v-if="warning" class="nes-container is-rounded">
      <span class="nes-text is-warning" v-i18n>{{ warning }}</span>
      <GoToMap :playerinput="playerinput" />
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent, inject} from 'vue';
import {SelectSpaceModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';
import {SelectSpaceResponse} from '@/common/inputs/InputResponse';
import ConfirmDialog from '@/client/components/common/ConfirmDialog.vue';
import {MapSelection} from '@/client/components/desktop/MapSelection';
import GoToMap from '@/client/components/waitingFor/GoToMap.vue';
import {translateTextWithParams} from '@/client/directives/i18n';
import {SpaceId} from '@/common/Types';


type Refs = {
  confirmation: InstanceType<typeof ConfirmDialog>;
};

type DataModel = {
  spaces: Set<SpaceId>;
  selectedTile: HTMLElement | undefined,
  spaceId: SpaceId | undefined;
  warning: string | undefined;
  /** Takes the spaces off the desktop map. `undefined` in the old view. */
  withdraw: (() => void) | undefined;
};

export default defineComponent({
  name: 'SelectSpace',
  props: {
    playerView: {
      type: Object as () => PlayerViewModel,
      required: true,
    },
    playerinput: {
      type: Object as () => SelectSpaceModel,
      required: true,
    },
    onsave: {
      type: Function as unknown as () => (out: SelectSpaceResponse) => void,
      required: true,
    },
    showsave: {
      type: Boolean,
      required: true,
    },
    showtitle: {
      type: Boolean,
      required: true,
    },
  },
  setup() {
    return {
      /** The choice on the desktop map. `undefined` in the old view. */
      mapSelection: inject(MapSelection.KEY, undefined),
    };
  },
  data(): DataModel {
    return {
      spaces: new Set(this.playerinput.spaces),
      selectedTile: undefined,
      spaceId: undefined,
      warning: undefined,
      withdraw: undefined,
    };
  },
  components: {
    ConfirmDialog,
    GoToMap,
  },
  computed: {
    typedRefs(): Refs {
      return this.$refs as unknown as Refs;
    },
  },
  methods: {
    /** Lets the keyboard choose `tile`. The old view has never done that. */
    addKeyboard(tile: HTMLElement, spaceId: SpaceId) {
      tile.tabIndex = 0;
      tile.setAttribute('role', 'button');
      tile.setAttribute('aria-label', translateTextWithParams('Select space ${0}', [spaceId]));
      tile.onkeydown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          tile.click();
        }
      };
    },
    removeKeyboard(tile: HTMLElement) {
      // Without `tabindex` it can't have the focus, but the document may still say that it does.
      tile.blur();
      for (const name of ['tabindex', 'role', 'aria-label']) {
        tile.removeAttribute(name);
      }
      tile.onkeydown = null;
    },
    animateSpace(tile: Element, activate: boolean) {
      if (activate) {
        tile.classList.add('board-space--available');
      } else {
        tile.classList.remove('board-space--available');
      }
    },
    animateSpaces(tiles: Array<Element>) {
      tiles.forEach((tile: Element) => {
        const spaceId = tile.getAttribute('data_space_id') as SpaceId;
        if (spaceId !== null && this.spaces.has(spaceId)) {
          this.animateSpace(tile, true);
        }
      });
    },
    cancelPlacement() {
      if (this.mapSelection !== undefined && this.selectedTile === undefined) {
        this.mapSelection.selected = this.spaceId;
        return;
      }
      if (this.selectedTile === undefined) {
        throw new Error('unexpected, no tile selected!');
      }
      this.animateSpace(this.selectedTile, false);
      this.animateSpaces(this.getSelectableSpaces());
    },
    confirmPlacement() {
      if (this.mapSelection?.selected !== undefined) {
        // The spaces stay on offer, so the player can choose again if the server rejects this one.
        this.spaceId = this.mapSelection.selected;
        this.saveData();
        return;
      }
      const tiles = this.getSelectableSpaces();
      tiles.forEach((tile) => {
        tile.onclick = null;
      });

      if (this.selectedTile === undefined) {
        throw new Error('unexpected, no tile selected!');
      }
      const spaceId = this.selectedTile.getAttribute('data_space_id') as SpaceId;
      if (spaceId === null) {
        throw new Error('unexpected, space has no id');
      }
      this.spaceId = spaceId;
      this.selectedTile.classList.add('board-space--selected');
      this.saveData();
    },
    disableAnimation() {
      const tiles = this.getSelectableSpaces();
      tiles.forEach((tile) => {
        tile.classList.remove('board-space--available', 'board-space--selected');
      });
    },
    getSelectableSpaces(): Array<HTMLElement> {
      const spaces: Array<HTMLElement> = [];

      const regions = ['main_board', 'moon_board', 'colony_spaces', 'moon_board_outer_spaces'];
      for (const region of regions) {
        const board = document.getElementById(region);
        if (board !== null) {
          const array = board.getElementsByClassName('board-space-selectable');
          for (let i = 0, length = array.length; i < length; i++) {
            spaces.push(array[i] as HTMLElement);
          }
        }
      }

      return spaces;
    },
    hideDialog(hide: boolean) {
      PreferencesManager.INSTANCE.set('hide_tile_confirmation', hide);
    },
    /** Undoes the choice when Esc closes the dialog. The old view has never done that. */
    onDialogCancel() {
      if (this.mapSelection !== undefined) {
        this.cancelPlacement();
      }
    },
    /** Continues with the space that is now `mapSelection.selected`. */
    onMapSpaceSelected() {
      this.selectedTile = undefined;
      this.maybeConfirm();
    },
    onTileSelected(tile: HTMLElement) {
      this.selectedTile = tile;
      if (this.mapSelection !== undefined) {
        this.mapSelection.selected = undefined;
      }
      this.disableAnimation();
      this.animateSpace(tile, true);
      tile.classList.remove('board-space--available');
      this.maybeConfirm();
    },
    /** Asks for confirmation, unless the player turned that off. */
    maybeConfirm() {
      const hideTileConfirmation = getPreferences().hide_tile_confirmation;
      if (hideTileConfirmation) {
        this.confirmPlacement();
      } else {
        this.typedRefs.confirmation.show();
      }
    },
    saveData() {
      if (this.spaceId === undefined) {
        this.warning = 'Must select a space';
        return;
      }
      this.onsave({type: 'space', spaceId: this.spaceId});
    },
  },
  mounted() {
    this.withdraw = this.mapSelection?.offer(
      this.playerinput.spaces,
      () => this.onMapSpaceSelected(),
      this.playerinput.title);

    // Not only for the old view: the desktop screen has the old Moon board next to its own map.
    this.disableAnimation();
    const tiles = this.getSelectableSpaces();
    this.animateSpaces(tiles);
    for (let i = 0, length = tiles.length; i < length; i++) {
      const tile = tiles[i];
      const spaceId = tile.getAttribute('data_space_id') as SpaceId;

      if (spaceId === null || this.spaces.has(spaceId) === false) {
        continue;
      }

      tile.onclick = () => this.onTileSelected(tile);
      if (this.mapSelection !== undefined) {
        this.addKeyboard(tile, spaceId);
      }
    }
  },
  beforeUnmount() {
    this.withdraw?.();
    this.disableAnimation();
    for (const tile of this.getSelectableSpaces()) {
      tile.onclick = null;
      if (this.mapSelection !== undefined) {
        this.removeKeyboard(tile);
      }
    }
  },
});

</script>
