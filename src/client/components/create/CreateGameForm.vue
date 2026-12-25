<template>
  <div id="create-game" class="create-game" :class="{'create-game--phone': isPhone}">
    <header class="create-game-header">
      <h1 v-i18n>Create New Game</h1>
      <nav class="create-game-links">
        <a :href="wikiUrls.changelog" class="tooltip tooltip-bottom" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">Read our changelog to get the latest updates.</a>
        <span><span v-i18n>Looking for people to play with</span>? <a :href="constants.DISCORD_INVITE" class="tooltip tooltip-bottom" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">Join us on Discord</a></span>
      </nav>
      <PreferencesIcon />
    </header>

    <div v-if="isPhone" class="phone-tabs" role="group" :aria-label="$t('Create New Game')">
      <button v-for="{name, title} in SECTIONS"
        :key="name"
        type="button"
        class="phone-tab"
        :aria-pressed="section === name"
        :data-test="'section-' + name"
        @click="openSection(name)">{{ $t(title) }}</button>
    </div>

    <div class="create-game-options">
      <div class="create-game-column">
        <section v-show="isShown('players')" class="create-game-panel create-game-players">
          <h2 v-i18n>№ of Players</h2>
          <div class="create-game-segments" role="group" :aria-label="$t('№ of Players')">
            <template v-for="pCount in [1,2,3,4,5,6]" :key="pCount">
              <input type="radio" :value="pCount" name="playersCount" v-model="playersCount" :id="pCount+'-radio'" :aria-label="getPlayersCountText(pCount)">
              <label :for="pCount+'-radio'" :title="getPlayersCountText(pCount)">{{ pCount }}</label>
            </template>
          </div>
          <div v-for="(newPlayer, index) in getPlayers" :key="index" class="create-game-player" :style="{'--c': `var(--player-${newPlayer.color})`}">
            <div class="create-game-player-main">
              <button v-if="isPhone"
                type="button"
                class="create-game-player-color"
                :aria-expanded="openColors === index"
                :aria-label="`${$t('Color')}: ${getColorName(newPlayer.color)}`"
                data-test="player-color"
                @click="openColors = openColors === index ? undefined : index">
                <PlayerShape :color="newPlayer.color" class="create-game-player-shape" />
              </button>
              <PlayerShape v-else :color="newPlayer.color" class="create-game-player-shape" />
              <input v-if="!requiresLogin" class="create-game-player-name" :placeholder="getPlayerNamePlaceholder(index)" :aria-label="getPlayerNamePlaceholder(index)" :maxlength="constants.MAX_PLAYER_NAME_LENGTH" v-model="newPlayer.name">
              <span v-else class="create-game-player-login">{{ getPlayerNamePlaceholder(index) }}</span>
              <label class="create-game-player-boost" v-if="!requiresLogin">
                <span v-i18n>TR Boost</span>&nbsp;<a :href="wikiUrls.trBoost" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                <input type="number" class="player-handicap" value="0" min="0" :max="10" v-model.number="newPlayer.handicap">
              </label>
            </div>
            <div v-show="!isPhone || openColors === index" class="create-game-page-color-row">
              <template v-for="color in PLAYER_COLORS" :key="color">
                <input type="radio" :value="color" :name="'playerColor' + (index + 1)" v-model="newPlayer.color" :id="'radioBox' + color + (index + 1)" :aria-label="getColorName(color)">
                <label :for="'radioBox' + color + (index + 1)" :title="getColorName(color)"><PlayerShape :color="color" /></label>
              </template>
            </div>
            <div v-if="isBeginnerToggleEnabled || !randomFirstPlayer" class="create-game-player-options">
              <label v-if="isBeginnerToggleEnabled" class="form-switch form-inline create-game-beginner-option-label">
                <input type="checkbox" v-model="newPlayer.beginner">
                <i class="form-icon"></i> <span v-i18n>Beginner?</span>&nbsp;<a :href="wikiUrls.beginnerCorporation" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
              <label class="form-radio form-inline" v-if="!randomFirstPlayer">
                <input type="radio" name="firstIndex" :value="index + 1" v-model="firstIndex">
                <i class="form-icon"></i> <span v-i18n>Goes First?</span>
              </label>
            </div>
          </div>
        </section>

        <section v-if="playersCount > 1" v-show="isShown('rules')" class="create-game-panel">
          <h2 v-i18n>Multiplayer Options</h2>
          <div class="create-game-list">
            <input type="checkbox" name="initialDraft" v-model="initialDraft" id="initialDraft-checkbox">
            <label for="initialDraft-checkbox">
              <span v-i18n>Initial Draft variant</span>&nbsp;<a :href="wikiUrls.initialDraft" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <template v-if="initialDraft && expansions.prelude">
              <input type="checkbox" name="preludeDraft" v-model="preludeDraftVariant" id="preludeDraft-checkbox">
              <label for="preludeDraft-checkbox">
                <span v-i18n>Prelude Draft</span>
              </label>
            </template>

            <template v-if="initialDraft && expansions.ceo">
              <input type="checkbox" name="ceosDraft" v-model="ceosDraftVariant" id="ceosDraft-checkbox">
              <label for="ceosDraft-checkbox">
                <span v-i18n>CEO Draft</span>
              </label>
            </template>

            <GoalButton v-model="goals" />

            <template v-if="expansions.venus">
              <input type="checkbox" v-model="requiresVenusTrackCompletion" id="requiresVenusTrackCompletion-checkbox">
              <label for="requiresVenusTrackCompletion-checkbox">
                <span v-i18n>Mandatory Venus Terraforming</span> &nbsp;<a :href="wikiUrls.venusTerraforming" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <input type="checkbox" v-model="fastModeOption" id="fastMode-checkbox">
            <label for="fastMode-checkbox">
              <span v-i18n>Fast mode</span>&nbsp;<a :href="wikiUrls.fastMode" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <div class="create-game-choice">
              <span><span v-i18n>Show real-time VP</span>&nbsp;<a :href="wikiUrls.showRealtimeVP" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a></span>
              <div class="create-game-segments" role="group" :aria-label="$t('Show real-time VP')">
                <input type="radio" name="showVP" v-model="showVP" value="none" id="showVP-none-radio">
                <label for="showVP-none-radio"><span v-i18n>None</span></label>
                <input type="radio" name="showVP" v-model="showVP" value="yours" id="showVP-yours-radio">
                <label for="showVP-yours-radio"><span v-i18n>Yours</span></label>
                <input type="radio" name="showVP" v-model="showVP" value="all" id="showVP-all-radio">
                <label for="showVP-all-radio"><span v-i18n>All</span></label>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div class="create-game-column">
        <section v-show="isShown('expansions')" class="create-game-panel">
          <h2 v-i18n>Expansions</h2>
          <div class="create-game-list">
            <input type="checkbox" name="allOfficialExpansions" id="allOfficialExpansions-checkbox" v-model="allOfficialExpansions">
            <label for="allOfficialExpansions-checkbox">
              <span v-i18n>All</span>
            </label>

            <input type="checkbox" name="corporateEra" id="corporateEra-checkbox" v-model="expansions.corpera">
            <label for="corporateEra-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-CE"></div>
              <span v-i18n>Corporate Era</span>
            </label>

            <input type="checkbox" name="prelude" id="prelude-checkbox" v-model="expansions.prelude">
            <label for="prelude-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-prelude"></div>
              <span class="create-game-text"><span v-i18n>Prelude</span><small v-i18n>A stronger start: two cards at the beginning</small></span>
            </label>

            <input type="checkbox" name="prelude2" id="prelude2-checkbox" v-model="expansions.prelude2">
            <label for="prelude2-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-prelude2"></div>
              <span v-i18n>Prelude 2</span>
            </label>

            <input type="checkbox" name="venusNext" id="venusNext-checkbox" v-model="expansions.venus">
            <label for="venusNext-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-venus"></div>
              <span class="create-game-text"><span v-i18n>Venus Next</span><small v-i18n>A fourth parameter to raise</small></span>
            </label>

            <input type="checkbox" name="colonies" id="colonies-checkbox" v-model="expansions.colonies">
            <label for="colonies-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-colony"></div>
              <span class="create-game-text"><span v-i18n>Colonies</span><small v-i18n>Trade and settlements on the moons</small></span>
            </label>

            <input type="checkbox" name="turmoil" id="turmoil-checkbox" v-model="expansions.turmoil">
            <label for="turmoil-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-turmoil"></div>
              <span class="create-game-text"><span v-i18n>Turmoil</span><small v-i18n>Parties, delegates and events</small></span>
            </label>

            <input type="checkbox" name="promo" id="promo-checkbox" v-model="expansions.promo">
            <label for="promo-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-promo"></div>
              <span v-i18n>Promos</span>&nbsp;<a :href="wikiUrls.promo" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>
          </div>
        </section>

        <section v-show="isShown('expansions')" class="create-game-panel">
          <div class="create-game-fan-heading">
            <h2 v-i18n>Fan-made</h2>
            <AppButton :title="showFanExpansions ? 'Hide' : 'Show'" size="small" :aria-expanded="showFanExpansions" @click="showFanExpansions = !showFanExpansions" />
          </div>
          <div v-show="showFanExpansions" class="create-game-list create-game-fan-expansions">
            <input type="checkbox" name="ares" id="ares-checkbox" v-model="expansions.ares">
            <label for="ares-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-ares"></div>
              <span v-i18n>Ares</span>&nbsp;<a :href="wikiUrls.ares" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <template v-if="expansions.ares">
              <input type="checkbox" v-model="aresExtremeVariant" id="aresExtremeVariantVariant-checkbox">
              <label for="aresExtremeVariantVariant-checkbox">
                <div class="create-game-expansion-icon expansion-icon-ares"></div>
                <span v-i18n>Extreme</span> &nbsp;<a :href="wikiUrls.aresExtreme" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <input type="checkbox" name="community" id="communityCards-checkbox" v-model="expansions.community">
            <label for="communityCards-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-community"></div>
              <span v-i18n>Community</span>&nbsp;<a :href="wikiUrls.community" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="themoon" id="themoon-checkbox" v-model="expansions.moon">
            <label for="themoon-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-themoon"></div>
              <span v-i18n>The Moon</span>&nbsp;<a :href="wikiUrls.moon" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <template v-if="expansions.moon">
              <input type="checkbox" v-model="requiresMoonTrackCompletion" id="requiresMoonTrackCompletion-checkbox">
              <label for="requiresMoonTrackCompletion-checkbox">
                <span v-i18n>Mandatory Moon Terraforming</span>
              </label>

              <input type="checkbox" v-model="moonStandardProjectVariant" id="moonStandardProjectVariant2-checkbox">
              <label for="moonStandardProjectVariant2-checkbox">
                <span v-i18n>Standard Project Variant #2</span>&nbsp;<a :href="wikiUrls.moonStandardProjectVariant" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" v-model="moonStandardProjectVariant1" id="moonStandardProjectVariant1-checkbox">
              <label for="moonStandardProjectVariant1-checkbox">
                <span v-i18n>Standard Project Variant #1</span>&nbsp;<a :href="wikiUrls.moonStandardProjectVariant" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <template v-if="expansions.turmoil">
              <input type="checkbox" name="politicalAgendas" id="politicalAgendas-checkbox" @change="politicalAgendasExtensionToggle()">
              <label for="politicalAgendas-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-agendas"></div>
                <span v-i18n>Agendas</span>&nbsp;<a href="https://www.notion.so/Political-Agendas-8c6b0b018a884692be29b3ef44b340a9" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <div class="create-game-segments" role="group" :aria-label="$t('Agendas')" v-if="isPoliticalAgendasExtensionEnabled">
                <input type="radio" name="agendaStyle" v-model="politicalAgendasExtension" :value="getPoliticalAgendasExtensionAgendaStyle('random')" id="randomAgendaStyle-radio">
                <label for="randomAgendaStyle-radio"><span v-i18n>{{ getPoliticalAgendasExtensionAgendaStyle('random') }}</span></label>
                <input type="radio" name="agendaStyle" v-model="politicalAgendasExtension" :value="getPoliticalAgendasExtensionAgendaStyle('chairman')" id="chairmanAgendaStyle-radio">
                <label for="chairmanAgendaStyle-radio"><span v-i18n>{{ getPoliticalAgendasExtensionAgendaStyle('chairman') }}</span></label>
              </div>
            </template>

            <input type="checkbox" name="pathfinders" id="pathfinders-checkbox" v-model="expansions.pathfinders">
            <label for="pathfinders-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-pathfinders"></div>
              <span v-i18n>Pathfinders</span>&nbsp;<a :href="wikiUrls.pathfinders" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <template v-if="expansions.venus">
              <input type="checkbox" v-model="altVenusBoard" id="altVenusBoard-checkbox">
              <label for="altVenusBoard-checkbox">
                <span v-i18n>Alt. Venus Board</span> &nbsp;<a :href="wikiUrls.alternativeVenusBoard" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <input type="checkbox" name="ceo" id="ceo-checkbox" v-model="expansions.ceo">
            <label for="ceo-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-ceo"></div>
              <span v-i18n>CEOs</span>&nbsp;<a :href="wikiUrls.ceo" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="starwars" id="starwars-checkbox" v-model="expansions.starwars">
            <label for="starwars-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-starwars"></div>
              <span v-i18n>Star Wars</span><span> </span>&nbsp;<a :href="wikiUrls.starwars" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="ceo" id="underworld-checkbox" v-model="expansions.underworld">
            <label for="underworld-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-underworld"></div>
              <span v-i18n>Underworld 2</span><span></span>&nbsp;<a :href="wikiUrls.underworld" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="deltaProject" id="deltaProject-checkbox" v-model="expansions.deltaProject">
            <label for="deltaProject-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-deltaproject"></div>
              <span v-i18n>Delta Project</span>&nbsp;<span title="Alpha — work in progress">(&#945;)</span><span></span>&nbsp;<a :href="wikiUrls.deltaProject" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="extras" id="extras-checkbox" v-model="expansions.extras">
            <label for="extras-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-extras"></div>
              <span v-i18n>Extras</span>&nbsp;<a :href="wikiUrls.extras" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>
          </div>
        </section>
      </div>

      <div class="create-game-column">
        <section v-show="isShown('rules')" class="create-game-panel create-game-board-and-rules">
          <h2 v-i18n>Board and rules</h2>
          <div class="create-game-list">
            <BoardSelector v-model:boards="boards" v-model:shuffleMap="shuffleMapOption" />

            <template v-if="playersCount > 1">
              <input type="checkbox" name="draftVariant" v-model="draftVariant" id="draft-checkbox">
              <label for="draft-checkbox">
                <span class="create-game-text"><span v-i18n>Draft variant</span><small v-i18n>You keep one card and pass the rest on</small></span>
              </label>

              <input type="checkbox" v-model="randomFirstPlayer" id="randomFirstPlayer-checkbox">
              <label for="randomFirstPlayer-checkbox">
                <span class="create-game-text"><span v-i18n>Random first player</span><small v-i18n>The game decides the order</small></span>
              </label>
            </template>

            <input type="checkbox" v-model="undoOption" id="undo-checkbox">
            <label for="undo-checkbox">
              <span v-i18n>Allow undo</span>&nbsp;<a :href="wikiUrls.allowUndo" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>
            <div v-if="undoOption" class="create-game-note">
              <span v-i18n>Undo is now in best effort support.</span>
              <a href="https://github.com/terraforming-mars/terraforming-mars/discussions/7647" target="_blank">&#9432;</a>
              <br>
              <span v-i18n>No effort will be spent to fix it.</span>
            </div>

            <input type="checkbox" v-model="showTimers" id="timer-checkbox">
            <label for="timer-checkbox">
              <span class="create-game-text"><span v-i18n>Show timers</span><small v-i18n>They only show the time and never stop the game</small></span>
            </label>
          </div>
        </section>

        <section v-show="isShown('rules')" class="create-game-panel">
          <h2 v-i18n>Options</h2>
          <div class="create-game-list">
            <label for="startingCorpNum-checkbox">
              <input type="number" class="create-game-corporations-count" value="2" min="1" :max="6" v-model="startingCorporations" id="startingCorpNum-checkbox">
              <span v-i18n>Starting Corporations</span>
            </label>

            <template v-if="expansions.prelude">
              <label for="startingPreludeNum-checkbox">
                <div class="create-game-expansion-icon expansion-icon-prelude"></div>
                <input type="number" class="create-game-corporations-count" value="4" min="4" :max="8" v-model="startingPreludes" id="startingPreludeNum-checkbox">
                <span v-i18n>Starting Preludes</span>
              </label>
            </template>

            <template v-if="expansions.ceo">
              <label for="startingCEONum-checkbox">
                <div class="create-game-expansion-icon expansion-icon-ceo"></div>
                <input type="number" class="create-game-corporations-count" value="3" min="1" :max="6" v-model="startingCeos" id="startingCEONum-checkbox">
                <span v-i18n>Starting CEOs</span>
              </label>
            </template>

            <input type="checkbox" v-model="solarPhaseOption" id="WGT-checkbox">
            <label for="WGT-checkbox">
              <span v-i18n>World Government Terraforming</span>&nbsp;<a :href="wikiUrls.worldGovernmentTerraforming" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <template v-if="playersCount === 1">
              <input type="checkbox" v-model="soloTR" id="soloTR-checkbox">
              <label for="soloTR-checkbox">
                <span v-i18n>63 TR solo mode</span>&nbsp;<a :href="wikiUrls.trSoloMode" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <input type="checkbox" v-model="escapeVelocityMode" id="escapevelocity-checkbox">
            <label for="escapevelocity-checkbox">
              <div class="create-game-expansion-icon expansion-icon-escape-velocity"></div>
              <span v-i18n>Escape Velocity</span>&nbsp;<a :href="wikiUrls.escapeVelocity" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <label for="escapeThreshold-checkbox" v-show="escapeVelocityMode">
              <span v-i18n>After</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="30" step="5" min="0" :max="180" v-model="escapeVelocityThreshold" id="escapeThreshold-checkbox">
              <span v-i18n>min</span>
            </label>

            <label for="escapeBonusSeconds-checkbox" v-show="escapeVelocityMode">
              <span v-i18n>Plus</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="2" step="1" min="1" :max="10" v-model="escapeVelocityBonusSeconds" id="escapeBonusSeconds-checkbox">
              <span v-i18n>seconds per action</span>
            </label>

            <label for="escapePeriod-checkbox" v-show="escapeVelocityMode">
              <span v-i18n>Reduce</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="1" min="1" :max="10" v-model="escapeVelocityPenalty" id="escapePeriod-checkbox">
              <span v-i18n>VP every</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="2" min="1" :max="10" v-model="escapeVelocityPeriod" id="escapePeriod-checkbox">
              <span v-i18n>min</span>
            </label>

            <template v-if="expansions.prelude">
              <input type="checkbox" v-model="twoCorpsVariant" id="twoCorps-checkbox">
              <label for="twoCorps-checkbox" title="Always gain the Merger Prelude card (will be given post-draft)">
                <div class="create-game-expansion-icon expansion-icon-prelude"></div>
                <span v-i18n>Merger</span>&nbsp;<a :href="wikiUrls.merger" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <template v-if="expansions.turmoil">
              <input type="checkbox" v-model="removeNegativeGlobalEventsOption" id="removeNegativeEvent-checkbox">
              <label for="removeNegativeEvent-checkbox">
                <span v-i18n>Remove negative Global Events</span>&nbsp;<a :href="wikiUrls.removeNegativeGlobalEvents" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <input type="checkbox" v-model="seededGame" id="seeded-checkbox">
            <label for="seeded-checkbox">
              <span v-i18n>Set Predefined Game</span>&nbsp;<a :href="wikiUrls.setPredefinedGame" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <div v-if="seededGame">
              <input type="text" name="clonedGamedId" v-model="clonedGameId">
            </div>
          </div>
        </section>

        <section v-show="isShown('rules')" class="create-game-panel">
          <h2 v-i18n>Filter</h2>
          <div class="create-game-list">
            <input type="checkbox" v-model="showCorporationList" id="customCorps-checkbox">
            <label for="customCorps-checkbox" class="create-game-opens">
              <span v-i18n>Custom Corporation list</span>
              <span v-if="customCorporations.length">&nbsp;({{ customCorporations.length }})</span>
            </label>

            <template v-if="expansions.prelude">
              <input type="checkbox" v-model="showPreludesList" id="customPreludes-checkbox">
              <label for="customPreludes-checkbox" class="create-game-opens">
                <span v-i18n>Custom Preludes list</span>
                <span v-if="customPreludes.length">&nbsp;({{ customPreludes.length }})</span>
              </label>
            </template>

            <template v-if="expansions.ceo">
              <input type="checkbox" v-model="showCeosList" id="customCeos-checkbox">
              <label for="customCeos-checkbox" class="create-game-opens">
                <span v-i18n>Custom CEOs list</span>
                <span v-if="customCeos.length">&nbsp;({{ customCeos.length }})</span>
              </label>
            </template>

            <input type="checkbox" v-model="showBannedCards" id="bannedCards-checkbox">
            <label for="bannedCards-checkbox" class="create-game-opens">
              <span v-i18n>Exclude some cards</span>
              <span v-if="bannedCards.length">&nbsp;({{ bannedCards.length }})</span>
            </label>

            <input type="checkbox" v-model="showIncludedCards" id="includedCards-checkbox">
            <label for="includedCards-checkbox" class="create-game-opens">
              <span v-i18n>Include some cards</span>
              <span v-if="includedCards.length">&nbsp;({{ includedCards.length }})</span>
            </label>

            <template v-if="expansions.colonies">
              <input type="checkbox" v-model="showColoniesList" id="customColonies-checkbox">
              <label for="customColonies-checkbox" class="create-game-opens">
                <span v-i18n>Custom Colonies list</span>
                <span v-if="customColonies.length">&nbsp;({{ customColonies.length }})</span>
              </label>
            </template>
          </div>
        </section>

        <section v-if="requireLoginEnabled" v-show="isShown('rules')" class="create-game-panel">
          <h2 v-i18n>Experiment</h2>
          <div class="create-game-list">
            <input type="checkbox" v-model="experiment.auth" id="requireLogin-checkbox">
            <label for="requireLogin-checkbox">
              <span v-i18n>Require login</span>&nbsp;<a :href="wikiUrls.requireLogin" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>
            <div v-if="experiment.auth" class="create-game-note">
              <template v-if="loggedInUser !== undefined">
                <span v-i18n>Logged in as</span>&nbsp;{{ loggedInUser.name }}
              </template>
              <template v-else>
                <a :href="paths.LOGIN" target="_blank" v-i18n>Log in</a>
                <AppButton title="Retry" size="small" @click="testLogin" />
              </template>
            </div>
          </div>
        </section>
      </div>
    </div>

    <footer class="create-game-action-row">
      <span class="create-game-summary" data-test="summary">{{ summary }}</span>
      <div class="create-game-action">
        <label class="create-game-tool" :title="$t('Upload settings')">
          <i class="icon icon-upload"></i>
          <input type="file" accept=".json" id="settings-file" ref="file" :aria-label="$t('Upload settings')" @change="uploadSettings()">
        </label>
        <button type="button" class="create-game-tool" :title="$t('Download settings')" :aria-label="$t('Download settings')" @click="downloadSettings()"><i class="icon icon-download"></i></button>
        <label class="form-checkbox form-inline create-game-remember">
          <input type="checkbox" v-model="rememberSettings" data-test="remember-settings">
          <i class="form-icon"></i> <span v-i18n>Remember</span>
        </label>
        <AppButton title="Reset" size="big" @click="resetSettings" />
        <span v-if="hasBlockingValidationErrors" class="create-game-custom-preludes-warning create-game-validation-blocker" @click="showValidationErrors = true">&#9888;&#xFE0E;</span>
        <span v-else-if="hasValidationProblems" class="create-game-validation-warning" @click="showValidationErrors = true">&#9888;&#xFE0F;</span>
        <AppButton class="create-game-submit" title="Create game" size="big" @click="createGame" :disabled="hasBlockingValidationErrors || needsLogin" />
      </div>
    </footer>

    <CorporationsFilter
      ref="corporationsFilter"
      v-show="showCorporationList"
      v-if="showCorporationList"
      @corporation-list-changed="updateCustomCorporations"
      :expansions="expansions"
      :selected="customCorporations"
      @close="showCorporationList = false"
    />

    <PreludesFilter
      ref="preludesFilter"
      v-show="showPreludesList"
      v-if="showPreludesList"
      @prelude-list-changed="updateCustomPreludes"
      :expansions="expansions"
      :selected="customPreludes"
      @close="showPreludesList = false"
    />

    <ColoniesFilter
      ref="coloniesFilter"
      v-show="showColoniesList"
      v-if="showColoniesList"
      @colonies-list-changed="updateCustomColonies"
      :expansions="expansions"
      :selected="customColonies"
      @close="showColoniesList = false"
    />

    <CeosFilter
      ref="ceosFilter"
      v-show="showCeosList"
      v-if="showCeosList"
      @ceo-list-changed="updateCustomCeos"
      :expansions="expansions"
      :selected="customCeos"
      @close="showCeosList = false"
    />

    <CardsFilter
      v-if="showBannedCards"
      @cards-list-changed="updateBannedCards"
      :title="'Cards to exclude from the game'"
      :hint="'Start typing the card name to exclude'"
      :selected="bannedCards"
      @close="showBannedCards = false"
    />

    <CardsFilter
      v-if="showIncludedCards"
      @cards-list-changed="updateIncludedCards"
      :title="'Cards to include in the game'"
      :hint="'Start typing the card name to include'"
      :selected="includedCards"
      @close="showIncludedCards = false"
    />
    <ValidationErrorsPopup v-if="showValidationErrors" :errors="validationErrors" @close="showValidationErrors = false" />
  </div>
</template>

<script lang="ts">
import * as constants from '@/common/constants';

import {defineComponent, nextTick} from 'vue';
import {Color, PLAYER_COLORS} from '@/common/Color';
import {CardName} from '@/common/cards/CardName';
import CeosFilter from '@/client/components/create/CeosFilter.vue';
import BoardSelector from '@/client/components/create/BoardSelector.vue';
import CorporationsFilter from '@/client/components/create/CorporationsFilter.vue';
import PreludesFilter from '@/client/components/create/PreludesFilter.vue';
import {translateText, translateTextWithParams} from '@/client/directives/i18n';
import ColoniesFilter from '@/client/components/create/ColoniesFilter.vue';
import GoalButton from '@/client/components/create/goals/GoalButton.vue';
import {toGameOptions} from '@/client/components/create/goals/conversions';
import {ColonyName} from '@/common/colonies/ColonyName';
import CardsFilter from '@/client/components/create/CardsFilter.vue';
import AppButton from '@/client/components/common/AppButton.vue';
import {boardNameToString} from '@/common/boards/BoardName';
import {RandomMAOptionType} from '@/common/ma/RandomMAOptionType';
import {GameId, JSONObject} from '@/common/Types';
import {EXPANSIONS, Expansion, MODULE_NAMES} from '@/common/cards/GameModule';
import {AgendaStyle} from '@/common/turmoil/Types';
import PreferencesIcon from '@/client/components/PreferencesIcon.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {useScreenLayout} from '@/client/components/desktop/ScreenLayout';
import {getCard} from '@/client/cards/ClientCardManifest';
import {NewGameConfig, NewPlayerModel} from '@/common/game/NewGameConfig';
import {SimpleGameModel} from '@/common/models/SimpleGameModel';
import {vueRoot} from '@/client/components/vueRoot';
import {CreateGameModel} from './CreateGameModel';
import {paths} from '@/common/app/paths';
import {JSONProcessor} from './JSONProcessor';
import {defaultCreateGameModel} from './defaultCreateGameModel';
import {createGameSettingsStorage} from './createGameSettingsStorage';
import {getColony} from '@/client/colonies/ClientColonyManifest';
import {getAward, getMilestone} from '@/client/MilestoneAwardManifest';
import {RULEBOOK_URLS, WIKI_URLS} from '@/client/utils/WikiLinks';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import {sanitizeEscapeVelocityOptions} from '@/common/game/escapeVelocity';
import {validateNewGameConfig, validationDetails, ValidationErrors} from '@/common/game/validateNewGameConfig';
import ValidationErrorsPopup from './ValidationErrorsPopup.vue';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';
import {ProfileResponse, ProfileUser} from '@/common/app/ProfileResponse';

type Refs = {
  file: HTMLInputElement;
};

/** A part of the settings. On a phone, only one is on screen. */
type Section = 'players' | 'expansions' | 'rules';

/** `title` is in English. */
const SECTIONS: ReadonlyArray<{name: Section, title: string}> = [
  {name: 'players', title: 'Players'},
  {name: 'expansions', title: 'Expansions'},
  {name: 'rules', title: 'Rules'},
];

type FormModel = {
  /** The part that is open on a phone. */
  section: Section;
  /** The index of the player whose colors are open on a phone. */
  openColors: number | undefined;
  showValidationErrors: boolean;
  preludeToggled: boolean;
  uploading: boolean;
  /** True when the Fan-made expansions section is visible. */
  showFanExpansions: boolean;
  /** The logged-in user, or undefined when not logged in or not yet checked. */
  loggedInUser: ProfileUser | undefined;
  /** True when this server has Require Login turned on. */
  requireLoginEnabled: boolean;
};

const OFFICIAL_EXPANSIONS: ReadonlyArray<Expansion> = ['corpera', 'promo', 'venus', 'colonies', 'prelude', 'prelude2', 'turmoil'];

export default defineComponent({
  name: 'CreateGameForm',
  setup() {
    const {isPhone} = useScreenLayout('both');
    return {isPhone};
  },
  data(): CreateGameModel & FormModel {
    return {
      ...defaultCreateGameModel(),
      section: 'players',
      openColors: undefined,
      showValidationErrors: false,
      preludeToggled: false,
      uploading: false,
      showFanExpansions: true,
      loggedInUser: undefined,
      requireLoginEnabled: false,
    };
  },
  components: {
    AppButton,
    CardsFilter,
    CeosFilter,
    ColoniesFilter,
    BoardSelector,
    GoalButton,
    PlayerShape,
    CorporationsFilter,
    PreludesFilter,
    PreferencesIcon,
    ValidationErrorsPopup,
  },
  watch: {
    allOfficialExpansions(value: boolean) {
      this.expansions.corpera = value;
      this.expansions.prelude = value;
      this.expansions.venus = value;
      this.expansions.colonies = value;
      this.expansions.turmoil = value;
      this.expansions.prelude2 = value;
      this.expansions.promo = value;
      this.solarPhaseOption = value;
    },
    'expansions.venus': function(value: boolean) {
      this.solarPhaseOption = value;
    },
    'expansions.turmoil': function(value: boolean) {
      if (value === false) {
        this.politicalAgendasExtension = 'Standard';
      }
    },
    initialDraft(value: boolean) {
      if (value === true && this.preludeDraftVariant === undefined) {
        this.preludeDraftVariant = true;
      }
      if (value === true && this.ceosDraftVariant === undefined) {
        this.ceosDraftVariant = true;
      }
    },
    'expansions.prelude': function(value: boolean) {
      if (value === true && this.preludeDraftVariant === undefined) {
        this.preludeDraftVariant = true;
      }
    },
    'expansions.prelude2': function(value: boolean) {
      if (value === true && this.preludeToggled === false && this.uploading === false) {
        this.expansions.prelude = true;
        this.preludeToggled = true;
      }
    },
    playersCount(value: number) {
      if (value === 1) {
        this.expansions.corpera = true;
      }
    },
    'experiment.auth': function(value: boolean) {
      if (this.requireLoginEnabled && value === true && this.loggedInUser === undefined) {
        this.testLogin();
      }
    },
  },
  mounted() {
    setDocumentTitle('Create New Game');
    this.restoreLastSettings();
    this.testLogin();
  },
  computed: {
    rememberSettings: {
      get(): boolean {
        return getPreferences().remember_create_game_settings;
      },
      set(value: boolean) {
        PreferencesManager.INSTANCE.set('remember_create_game_settings', value);
      },
    },
    wikiUrls(): typeof RULEBOOK_URLS & typeof WIKI_URLS {
      return {...RULEBOOK_URLS, ...WIKI_URLS};
    },
    /**
     * The game settings, as they'd be sent to the server.
     *
     * serializeSettings finishes the players and the escape velocity values, and checks the cloned game.
     */
    newGameConfig(): NewGameConfig {
      return {
        ...toGameOptions(this.goals),
        players: this.players.slice(0, this.playersCount),
        expansions: this.expansions,
        draftVariant: this.draftVariant,
        showVP: this.showVP,
        customCorporationsList: this.customCorporations,
        customColoniesList: this.customColonies,
        customCeos: this.customCeos,
        customPreludes: this.customPreludes,
        bannedCards: this.bannedCards,
        includedCards: this.includedCards,
        boards: this.boards,
        seed: this.seed,
        solarPhaseOption: this.solarPhaseOption,
        aresExtremeVariant: this.aresExtremeVariant,
        politicalAgendasExtension: this.politicalAgendasExtension,
        undoOption: this.undoOption,
        showTimers: this.showTimers,
        fastModeOption: this.fastModeOption,
        removeNegativeGlobalEventsOption: this.removeNegativeGlobalEventsOption,
        startingCorporations: this.startingCorporations,
        soloTR: this.soloTR,
        clonedGamedId: this.seededGame ? this.clonedGameId : undefined,
        initialDraft: this.initialDraft,
        preludeDraftVariant: this.preludeDraftVariant ?? false,
        ceosDraftVariant: this.ceosDraftVariant ?? false,
        shuffleMapOption: this.shuffleMapOption,
        randomFirstPlayer: this.randomFirstPlayer,
        requiresVenusTrackCompletion: this.requiresVenusTrackCompletion,
        requiresMoonTrackCompletion: this.requiresMoonTrackCompletion,
        moonStandardProjectVariant: this.moonStandardProjectVariant,
        moonStandardProjectVariant1: this.moonStandardProjectVariant1,
        altVenusBoard: this.altVenusBoard,
        // Not sanitized, so validation can catch negative values.
        escapeVelocity: this.escapeVelocityMode ? {
          thresholdMinutes: this.escapeVelocityThreshold,
          bonusSectionsPerAction: this.escapeVelocityBonusSeconds,
          penaltyPeriodMinutes: this.escapeVelocityPeriod,
          penaltyVPPerPeriod: this.escapeVelocityPenalty,
        } : undefined,
        twoCorpsVariant: this.twoCorpsVariant,
        startingCeos: this.startingCeos,
        startingPreludes: this.startingPreludes,
        experiment: {...this.experiment},
      };
    },
    validationErrors(): ValidationErrors {
      return validateNewGameConfig(this.newGameConfig, {
        getCardCompatibility: (name) => getCard(name)?.compatibility ?? [],
        getColonyExpansion: (name) => {
          return getColony(name)?.expansion;
        },
        getMilestoneExpansion: (name) => getMilestone(name)?.requirements,
        getAwardExpansion: (name) => getAward(name)?.requirements,
      });
    },
    hasValidationProblems(): boolean {
      return Object.values(this.validationErrors).some((value) => Array.isArray(value) ? value.length > 0 : Boolean(value));
    },
    hasBlockingValidationErrors(): boolean {
      return (Object.keys(validationDetails) as Array<keyof ValidationErrors>).some((key) => {
        const value = this.validationErrors[key];
        return validationDetails[key].blocking && (Array.isArray(value) ? value.length > 0 : Boolean(value));
      });
    },
    typedRefs(): Refs {
      return this.$refs as Refs;
    },
    constants(): typeof constants {
      return constants;
    },
    paths(): typeof paths {
      return paths;
    },
    /** True when the server has Require Login turned on, the game requires it, and the creator isn't logged in. */
    needsLogin(): boolean {
      return this.requireLoginEnabled && this.experiment.auth === true && this.loggedInUser === undefined;
    },
    /** True when the game requires login, so players get their names from their logins and have no handicap. */
    requiresLogin(): boolean {
      return this.requireLoginEnabled && this.experiment.auth === true;
    },
    SECTIONS(): typeof SECTIONS {
      return SECTIONS;
    },
    PLAYER_COLORS(): typeof PLAYER_COLORS {
      return PLAYER_COLORS;
    },
    /** The main settings in brief, such as "4 players, Tharsis, expansions: Colonies, Turmoil". */
    summary(): string {
      const players = this.playersCount === 1 ? translateText('Solo') : translateTextWithParams('${0} players', [String(this.playersCount)]);
      const board = this.boards.length === 1 ? translateText(boardNameToString(this.boards[0])) : translateText('random board');
      const expansions = EXPANSIONS.filter((expansion) => this.expansions[expansion]).map((expansion) => translateText(MODULE_NAMES[expansion]));
      return translateTextWithParams('${0}, ${1}, expansions: ${2}', [players, board, expansions.join(', ') || translateText('none')]);
    },
    getPlayers(): Array<NewPlayerModel> {
      return this.players.slice(0, this.playersCount);
    },
    isPoliticalAgendasExtensionEnabled(): Boolean {
      return this.politicalAgendasExtension !== 'Standard';
    },
    isBeginnerToggleEnabled(): Boolean {
      return !(this.initialDraft || this.expansions.prelude || this.expansions.venus || this.expansions.colonies || this.expansions.turmoil);
    },
    /** True when anything in the Fan-made section is selected. */
    hasFanSettings(): boolean {
      return EXPANSIONS.some((expansion) => !OFFICIAL_EXPANSIONS.includes(expansion) && this.expansions[expansion]) ||
        this.altVenusBoard ||
        this.politicalAgendasExtension !== 'Standard';
    },
  },
  methods: {
    isShown(section: Section): boolean {
      return !this.isPhone || this.section === section;
    },
    openSection(section: Section) {
      this.section = section;
      document.documentElement.scrollTop = 0;
    },
    restoreLastSettings() {
      if (!this.rememberSettings) {
        return;
      }
      const settings = createGameSettingsStorage.load();
      if (settings === undefined) {
        return;
      }
      try {
        const processor = this.applySettings(settings);
        if (processor.warnings.length > 0) {
          this.showSettingsLoadResult('Restore settings', processor);
        }
      } catch (e) {
        console.warn('Could not restore create game settings:', e);
        vueRoot(this).showAlert('Restore settings', 'Error restoring settings ' + e);
      }
    },
    applySettings(json: JSONObject): JSONProcessor {
      const component: CreateGameModel = this;
      const processor = new JSONProcessor(component);
      this.uploading = true;
      try {
        processor.applyJSON(json);
      } catch (e) {
        this.uploading = false;
        throw e;
      }
      if (this.hasFanSettings) {
        this.showFanExpansions = true;
      }
      nextTick(() => {
        try {
          if (!component.seededGame) {
            component.seed = Math.random();
          }
          component.solarPhaseOption = Boolean(processor.solarPhaseOption);
        } finally {
          this.uploading = false;
        }
      });
      return processor;
    },
    showSettingsLoadResult(title: string, processor: JSONProcessor) {
      const root = vueRoot(this);
      if (processor.warnings.length > 0) {
        root.showAlert(title, 'Settings loaded with these warnings: \n' + processor.warnings.join('\n'));
      } else {
        root.showAlert(title, 'Settings loaded.');
      }
    },
    resetSettings() {
      createGameSettingsStorage.clear();
      Object.assign(this, defaultCreateGameModel(), {
        preludeToggled: false,
        uploading: false,
        showFanExpansions: true,
      });
    },
    async downloadSettings() {
      const newGameConfig = await this.serializeSettings();

      if (newGameConfig) {
        const a = document.createElement('a');
        const blob = new Blob([JSON.stringify(newGameConfig, undefined, 2)], {'type': 'application/json'});
        a.href = window.URL.createObjectURL(blob);
        a.download = 'tm_settings.json';
        a.click();
      }
    },
    uploadSettings() {
      const refs = this.typedRefs;
      const file = refs.file.files !== null ? refs.file.files[0] : undefined;
      const reader = new FileReader();

      reader.addEventListener('load', () => {
        try {
          const readerResults = reader.result;
          if (typeof(readerResults) === 'string') {
            const processor = this.applySettings(JSON.parse(readerResults));
            this.showSettingsLoadResult('Upload settings', processor);
          }
        } catch (e) {
          const root = vueRoot(this);
          root.showAlert('Upload settings', 'Error loading settings ' + e);
        }
      }, false);
      if (file) {
        if (/\.json$/i.test(file.name)) {
          reader.readAsText(file);
        }
      }
    },
    getPlayerNamePlaceholder(index: number): string {
      return translateTextWithParams('Player ${0} name', [String(index + 1)]);
    },
    updateCustomCorporations(customCorporations: Array<CardName>) {
      this.customCorporations = customCorporations;
    },
    updateCustomPreludes(customPreludes: Array<CardName>) {
      this.customPreludes = customPreludes;
    },
    updateBannedCards(bannedCards: Array<CardName>) {
      this.bannedCards = bannedCards;
    },
    updateIncludedCards(includedCards: Array<CardName>) {
      this.includedCards = includedCards;
    },
    updateCustomColonies(customColonies: Array<ColonyName>) {
      this.customColonies = customColonies;
    },
    updateCustomCeos(customCeos: Array<CardName>) {
      this.customCeos = customCeos;
    },
    politicalAgendasExtensionToggle() {
      if (this.politicalAgendasExtension === 'Standard') {
        this.politicalAgendasExtension = 'Random';
      } else {
        this.politicalAgendasExtension = 'Standard';
      }
    },
    getPoliticalAgendasExtensionAgendaStyle(type: 'random' | 'chairman'): AgendaStyle {
      if (type === 'random') {
        return 'Random';
      } else if (type === 'chairman') {
        return 'Chairman';
      } else {
        console.warn('AgendaStyle not found');
        return 'Standard';
      }
    },
    getPlayersCountText(count: number): string {
      if (count === 1) {
        return translateText('Solo');
      }
      return count.toString();
    },
    deselectVenusCompletion() {
      if (this.expansions.venus === false) {
        this.requiresVenusTrackCompletion = false;
      }
    },
    deselectMoonCompletion() {
      if (this.expansions.moon === false) {
        this.requiresMoonTrackCompletion = false;
        this.moonStandardProjectVariant = false;
        this.moonStandardProjectVariant1 = false;
      }
    },
    getColorName(color: Color): string {
      return translateText(color.charAt(0).toUpperCase() + color.slice(1));
    },
    async serializeSettings(): Promise<NewGameConfig | undefined> {
      let players = this.players.slice(0, this.playersCount);

      if (this.randomFirstPlayer) {
        // Shuffle players array to assign each player a random seat around the table
        players = players.map((a) => ({sort: Math.random(), value: a}))
          .sort((a, b) => a.sort - b.sort)
          .map((a) => a.value);
        this.firstIndex = Math.floor(this.seed * this.playersCount) + 1;
      }

      // Auto assign an available color if there are duplicates
      const uniqueColors = new Set(players.map((player) => player.color));
      if (uniqueColors.size !== players.length) {
        const usedColors: Set<Color> = new Set();
        // This filter retains the default player color order.
        const unusedColors = PLAYER_COLORS.filter((c) => !uniqueColors.has(c));
        for (const player of players) {
          const color = player.color;
          if (usedColors.has(color)) {
            // Pulling off the front of the list also helps retain the default player color order.
            player.color = unusedColors.shift() as Color;
            usedColors.add(color);
          } else {
            usedColors.add(color);
          }
        }
      }

      // Set player name automatically if not entered
      const isSoloMode = this.playersCount === 1;

      this.players.forEach((player) => {
        if (player.name === '') {
          if (isSoloMode) {
            player.name = this.$t('You');
          } else {
            player.name = this.getColorName(player.color);
          }
        }
      });

      players.map((player, index) => {
        player.first = (this.firstIndex === index + 1);
        return player;
      });

      let clonedGamedId: undefined | GameId = undefined;

      // Clone game checks
      if (this.clonedGameId !== undefined && this.seededGame) {
        const gameData = await fetch(paths.API_CLONEABLEGAME + '?id=' + this.clonedGameId)
          .then((response) => {
            if (response.ok) {
              return response.json();
            }
            if (response.status === 404) {
              return undefined;
            }
            return response.text().then((res) => new Error(res));
          });
        if (gameData === undefined) {
          alert(this.$t('Game id ' + this.clonedGameId + ' not found'));
          return undefined;
        }
        if (gameData instanceof Error) {
          alert(this.$t('Error looking for predefined game ' + gameData.message));
          return undefined;
        }
        clonedGamedId = this.clonedGameId;
        if (gameData.playerCount !== players.length) {
          alert(this.$t('Player count mismatch'));
          this.playersCount = gameData.playerCount;
          return undefined;
        }
      } else if (!this.seededGame) {
        clonedGamedId = undefined;
      }

      const config = this.newGameConfig;
      const isSolo = players.length === 1;
      return {
        ...config,
        // Solo games have no milestones and awards, and the form hides their settings.
        randomMA: isSolo ? RandomMAOptionType.NONE : config.randomMA,
        customMA: isSolo ? undefined : config.customMA,
        players,
        clonedGamedId,
        escapeVelocity: config.escapeVelocity === undefined ? undefined : sanitizeEscapeVelocityOptions(config.escapeVelocity),
      };
    },
    /** Checks whether the creator is logged in, and whether this server has Require Login turned on. */
    async testLogin() {
      try {
        const response = await fetch(paths.API_PROFILE);
        if (!response.ok) {
          console.error('Unexpected server response: ' + response.statusText);
          return;
        }
        const data: ProfileResponse = await response.json();
        this.requireLoginEnabled = data.requireLoginEnabled === true;
        this.loggedInUser = data.user;
      } catch (err) {
        console.error('Error getting session profile data', err);
      }
    },
    async createGame() {
      if (this.hasBlockingValidationErrors || this.needsLogin) {
        return;
      }
      const newGameConfig = await this.serializeSettings();

      if (newGameConfig === undefined) {
        return;
      }
      if (this.rememberSettings) {
        createGameSettingsStorage.save(newGameConfig);
      }
      const onSuccess = (json: SimpleGameModel) => {
        if (json.players.length === 1) {
          window.location.href = 'player?id=' + json.players[0].id;
          return;
        } else {
          window.history.replaceState(json, `${constants.APP_NAME} - Game`, 'game?id=' + json.id);
          vueRoot(this).game = json;
          vueRoot(this).screen = 'game-home';
        }
      };

      fetch(paths.API_CREATEGAME, {'method': 'POST', 'body': JSON.stringify(newGameConfig), 'headers': {'Content-Type': 'application/json'}})
        .then((response) => response.text())
        .then((text) => {
          try {
            const json = JSON.parse(text);
            onSuccess(json);
          } catch (err) {
            throw new Error(text);
          }
        })
        .catch((error: Error) => {
          alert(error.message);
        });
    },
  },
});

</script>
