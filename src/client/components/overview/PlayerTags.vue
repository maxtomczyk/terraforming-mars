<template>
  <div class="player-tags">
    <div class="player-tags-main">
      <TagCount tag="vp" :count="showVpCount ? player.victoryPointsBreakdown.total : '?'" :size="'big'" :type="'main'" />
      <div v-if="isEscapeVelocityOn" :class="tooltipCss" :data-tooltip="$t('Escape Velocity penalty')">
        <TagCount tag="escape" :count="escapeVelocityPenalty" :size="'big'" :type="'main'" :showWhenZero="true" />
      </div>
      <TagCount tag="tr" :count="player.terraformRating" :size="'big'" :type="'main'" />
      <TagCount v-if="player.handicap !== undefined" :tag="'handicap'" :count="player.handicap" :size="'big'" :type="'main'" :showWhenZero="true" />
      <div class="tag-and-discount">
        <HandDiscount v-if="allDiscount || conditionalDiscounts.length > 0" :amount="allDiscount" :conditional="conditionalDiscounts" :data-test="'discount-all'" />
        <TagCount tag="cards" :count="cardsInHandCount" :size="'big'" :type="'main'" />
      </div>
    </div>
    <div class="player-tags-secondary">
      <div class="tag-count-container" v-for="tagDetail in tags" :key="tagDetail.name">
        <template v-if="tagDetail.name === SpecialTags.UNDERGROUND_TOKEN_COUNT">
          <div class="tag-and-discount">
            <TagCount :tag="tagDetail.name" :undergroundToken="player.underworldData.activeBonus" :count="tagDetail.count" :size="'big'" :type="'secondary'" />
          </div>
        </template>
        <div v-else-if="tagDetail.name === 'separator'" class="tag-separator"></div>
        <div v-else class="tag-and-discount">
          <PlayerTagDiscount v-if="tagDetail.discount > 0" :color="player.color" :amount="tagDetail.discount" :data-test="'discount-' + tagDetail.name" />
          <PointsPerTag :points="tagDetail" />
          <PlayerTagSubstitution v-if="tagDetail.substitution !== undefined" :tag="tagDetail.substitution" :data-test="'substitution-' + tagDetail.name" />
          <TagCount :tag="tagDetail.name" :count="tagDetail.count" :size="'big'" :type="'secondary'" />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import TagCount from '@/client/components/TagCount.vue';
import {ViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {SpecialTags} from '@/client/cards/SpecialTags';
import PlayerTagDiscount from '@/client/components/overview/PlayerTagDiscount.vue';
import PointsPerTag from '@/client/components/overview/PointsPerTag.vue';
import PlayerTagSubstitution from '@/client/components/overview/PlayerTagSubstitution.vue';
import HandDiscount from '@/client/components/overview/HandDiscount.vue';
import {DiscountSource, getConditionalDiscounts} from '@/client/components/overview/discounts';
import {TagDetail, TagDetails} from '@/client/components/overview/TagDetails';
import {vueRoot} from '@/client/components/vueRoot';

export default defineComponent({
  name: 'PlayerTags',
  props: {
    playerView: {
      type: Object as () => ViewModel,
      required: true,
    },
    player: {
      type: Object as () => PublicPlayerModel,
      required: true,
    },
    hideZeroTags: {
      type: Boolean,
    },
    isTopBar: {
      type: Boolean,
      default: false,
    },
    conciseTagsViewDefaultValue: {
      type: Boolean,
      required: false,
      default: true,
    },
  },
  components: {
    TagCount,
    PlayerTagDiscount,
    PointsPerTag,
    PlayerTagSubstitution,
    HandDiscount,
  },
  computed: {
    /** The discount that applies to every card, regardless of its tags. */
    allDiscount(): number {
      return TagDetails.discountForAll(this.player);
    },
    tagsInOrder(): Array<TagDetail> {
      return TagDetails.inOrder(this.player, this.playerView.game);
    },
    conditionalDiscounts(): Array<DiscountSource> {
      return getConditionalDiscounts(this.player);
    },
    isThisPlayer(): boolean {
      return this.player.color === this.playerView.thisPlayer?.color;
    },
    cardsInHandCount(): number {
      return this.player.cardsInHandNbr ?? 0;
    },
    showVpCount(): boolean {
      const showVP = this.playerView.game.gameOptions.showVP;
      return showVP === 'all' || (showVP === 'yours' && this.isThisPlayer);
    },
    isEscapeVelocityOn(): boolean {
      return this.playerView.game.gameOptions.escapeVelocity !== undefined;
    },
    escapeVelocityPenalty(): number {
      return this.player.victoryPointsBreakdown.escapeVelocity;
    },
    tooltipCss(): string {
      return 'tooltip tooltip-' + (this.isTopBar ? 'bottom' : 'top');
    },
    tags(): Array<TagDetail> {
      // In tests this one call to vueRoot uses `?.` because for some reason it this doesn't pass tests.
      const concise = vueRoot(this).componentsVisibility?.['tags_concise'] ?? this.conciseTagsViewDefaultValue;
      return this.tagsInOrder.filter((entry) => {
        if (!TagDetails.isInGame(entry.name, this.playerView.game)) {
          return false;
        }

        if (entry.count === 0 && entry.discount === 0 && entry.substitution === undefined) {
          if (this.hideZeroTags || concise) {
            return false;
          }
        }
        return true;
      });
    },
    SpecialTags() {
      return SpecialTags;
    },
  },
});

</script>
