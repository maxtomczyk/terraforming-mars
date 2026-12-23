# Implementation-planning handoff: desktop game screen (A2)

**For:** an AI planning agent. **Output expected from you:** an implementation plan, not code.

Path conventions: all paths are relative to the repository root, unless stated otherwise. `docs/design/a2-desktop/` holds the mockup, the reference layouts and both handoffs. **New** means nothing equivalent exists in the repo. Statements about the code come from reading it; nothing was run.

## 1. Goal and scope

- **Build:** the approved v2 desktop game view (4 players, action phase) as a Vue 3 screen on real game data, replacing the long scrolling page in `src/client/components/PlayerHome.vue`.
- **Must keep working:** every game that can be played today, including prompts, phases and expansions the mockup does not draw (see R1, R2).
- **Out of scope:** phone layout, 5-player variant, card illustrations, Firefox and Safari validation, start / lobby / end-of-game screens, new game rules.
- **Do not ship:** the "Makieta" menu, the review query parameters (`?terra=`, `?go=`, ...), the mockup's sample data.

## 2. Source of truth

| File | Authoritative for | Not authoritative for |
|---|---|---|
| `docs/design/a2-desktop/HANDOFF.md` | Layout, tokens, component states, behaviour, greening and animation specs | Game state field names (marked †), game rules |
| `docs/design/a2-desktop/INFO-CHECKLIST.md` | Information that must stay visible | Information the current UI shows but the reference design never had (see R3) |
| `docs/design/a2-desktop/game-a2-desktop.html` | Exact structure, CSS, Polish UI text, interaction details | Data, card names, rules: all sample content |
| `docs/design/a2-desktop/reference/A2-komputer.dc.html` | Background only; superseded by v2 | Anything that conflicts with v2 |
| `src/common/models/`, `src/server/` | Data and rules. **The code wins over the mockup on game behaviour** | Visual design |
| `CLAUDE.md`, `STYLE.md` | Code conventions: `<script setup>` preferred for new components, `@/` imports, no `!`, a spec for every new component | |

## 3. Current codebase mapping

### Screen and shared plumbing

| Concern | Existing files | Note |
|---|---|---|
| Screen host | `src/client/components/App.vue` | Loads `PlayerHome` / `SpectatorHome`, wrapped in `.main-container` (60px left margin in `src/styles/common.less`) |
| Main view | `src/client/components/PlayerHome.vue` | Vertical page; most data is already available here |
| Spectator view | `src/client/components/SpectatorHome.vue` | Shares `GameBoardView`, `Sidebar`, `LogPanel`, `PlayersOverview`; not in the design |
| Setup before the first corporation | `src/client/components/PlayerSetupView.vue` | Shown when `tableau` is empty; not in the design |
| Submitting and polling | `src/client/components/WaitingFor.vue` | Owns POST, `requestId`, polling and errors. Reuse this logic, do not duplicate it |
| Prompt rendering | `src/client/components/PlayerInputFactory.vue` | Maps 20 input types to components; the natural fallback |
| Preferences | `src/client/utils/PreferencesManager.ts`, `src/client/components/PreferencesDialog.vue` | Existing `experimental_ui` flag |
| Hotkeys, tile view | `src/client/mixins/HomeMixin.ts`, `src/client/components/KeyboardNavigation.ts` | Hotkeys scroll the page; meaningless without page scroll |
| Styles | `src/styles/common.less`, `src/styles/variables.less`, `src/styles/player_home.less` | Less, global; includes spectre.css |
| Translations | `src/client/directives/i18n.ts`, `src/locales/pl/` | English source text is the key |

### Design regions

| Design region | Existing files | Note |
|---|---|---|
| Game info (name, generation, deck) | `src/client/components/Sidebar.vue`, `src/client/components/InfoPanel.vue` | Data present, layout **new** |
| Parameters | `src/client/components/GlobalParameterValue.vue`, scales in `src/client/components/Board.vue` | Segmented bar and next bonus are **new** |
| Players | `src/client/components/overview/PlayersOverview.vue`, `src/client/components/overview/PlayerInfo.vue`, `src/client/components/overview/PlayerStatus.vue`, `src/client/components/overview/PlayerTimer.vue` | `PlayerTimer` reusable; compact chip is **new** |
| Current top bar | `src/client/components/TopBar.vue` | Despite its name, it shows only this player's info. Also hosts `TerraformedBanner.vue` |
| Resources | `src/client/components/overview/PlayerResources.vue`, `src/client/components/overview/PlayerResource.vue` | Also shows resource protection, which the design omits |
| Map | `src/client/components/GameBoardView.vue`, `src/client/components/Board.vue`, `src/client/components/BoardSpace.vue`, `src/client/components/board/BoardSpaceTile.vue`, `src/client/components/Bonus.vue`; `src/styles/board.less`, `src/styles/board_items_positions.less` | HTML elements at fixed pixel positions. The design is one scalable SVG |
| Tile placement | `src/client/components/SelectSpace.vue`, `src/client/components/waitingFor/GoToMap.vue` | Finds DOM nodes by id (`main_board`, `colony_spaces`) and class, assigns `onclick`. Mouse only |
| "Pokaż premie" | `src/client/components/board/TileView.ts` | Cycles views including `show`, `hide`, `coords`; the design has two states |
| Mars greening | none | **New** |
| Background animation | none | **New.** `remove_background` exists as a preference; the search found no use of it outside the preferences files |
| Navigation rail, tabbed panel | `src/client/components/Sidebar.vue` (anchor links) | Rail and panel are **new** |
| Panel: Teraz | none | **New**, derived data |
| Panel: Karty | `src/client/components/SortableCards.vue`, `src/client/components/StackedCards.vue`, `src/client/utils/CardUtils.ts` | Type filtering logic is in `PlayerHome.vue` |
| Card detail and play | `src/client/components/SelectProjectCardToPlay.vue`, `src/client/components/PaymentForm.vue`, `src/client/components/PaymentLedger.ts`, `src/client/mixins/PaymentWidgetMixin.ts` | Payment rules cover 13 spendable resources; reuse them |
| Panel: Akcje | `src/client/components/OrOptions.vue`, `src/client/components/SelectCard.vue`, `src/client/components/SelectOption.vue` | Today one radio list; tabs are **new** |
| Panel: Kolonie | `src/client/components/colonies/Colony.vue`, `src/client/components/SelectColony.vue`, `src/client/colonies/ClientColonyManifest.ts` | |
| Panel: Polityka | `src/client/components/turmoil/Turmoil.vue`, `src/client/components/Party.vue`, `src/client/components/SelectParty.vue`, `src/client/turmoil/ClientGlobalEventManifest.ts` | |
| Panel: Cele | `src/client/components/Milestones.vue`, `src/client/components/Milestone.vue`, `src/client/MilestoneAwardManifest.ts` | Two separate sections in one tab: **Tytuły** (milestones) and **Nagrody** (awards, `src/client/components/Awards.vue`). Awards have no place in the mockup yet (R3) |
| Panel: Gracze | `src/client/components/overview/PlayerTags.vue`, `src/client/components/logpanel/LogPanel.vue`, `src/client/components/logpanel/LogMessageComponent.vue` | Comparison tables are **new**; log rendering reusable |
| Hand | `src/client/components/SortableCards.vue`, `src/client/components/CardSortButtons.vue`, `src/client/utils/SortOrder.ts`, `src/client/utils/CardOrderStorage.ts` | Wraps today; sideways scroll, cues and folding are **new**. Has drag reordering, which the design omits |
| Card face | `src/client/components/card/Card.vue`, `src/client/components/card/CardRenderData.vue`, `src/client/cards/ClientCardManifest.ts` | Compact card is **new** (R5) |
| Turn controls | `End Turn` and `Undo` options inside `OrOptions.vue` | Fixed buttons are **new** |
| Windows | `src/client/components/common/PopupPanel.vue`, `src/client/components/common/ConfirmDialog.vue` | Whether `PopupPanel` suits a modal with focus trapping was not checked; the design uses native `<dialog>` |

## 4. Data contract

The client receives `PlayerViewModel` (`src/common/models/PlayerModel.ts`), built by `Server.getPlayerModel` in `src/server/models/ServerModel.ts`. `game` = `GameModel` (`src/common/models/GameModel.ts`).

### † fields from the design: all confirmed in the models

| Design name | Actual field | Note |
|---|---|---|
| `generation`, `deckSize` | `game.generation`, `game.deckSize` | Discards: `game.discardPileSize` |
| `temperature`, `oxygenLevel`, `oceans`, `venusScaleLevel` | Same names on `game` | |
| `terraformRating` | `players[].terraformRating` | |
| `timer` | `players[].timer` (`src/common/models/TimerModel.ts`) | Elapsed time, not a countdown. Hide when `game.gameOptions.showTimers` is false |
| `spaces` | `game.spaces` (`src/common/models/SpaceModel.ts`) | |
| `colonies`, `turmoil`, `milestones` | Same names on `game` | `turmoil` is undefined and `colonies` can be empty when the expansion is off |

### Per component

| Component | Fields | Gaps |
|---|---|---|
| Game info | `game.name`, `generation`, `deckSize`, `discardPileSize`; active player = `players[].isActive` | |
| Parameters | The four values; maxima from `src/common/boards/GlobalParameterMaximums.ts` | Bonus thresholds are in `src/server/boards/GlobalParameterTracks.ts`, **server only**. Move the data to `src/common` or send it |
| Players | `color`, `name`, `terraformRating`, `timer`, `isActive`; the array is already in generation order | Passed state (`game.passedPlayers`) exists but is not in the design |
| Resources | On `thisPlayer`: `megacredits`, `steel`, `titanium`, `plants`, `energy`, `heat`, plus `megacreditProduction`, `steelProduction`, `titaniumProduction`, `plantProduction`, `energyProduction`, `heatProduction` | The asset is named `power.png`, the field `energy` |
| Map | `spaces[]`: `id`, `spaceType`, `bonus`, `tileType`, `color`, `highlight` (`'volcanic'`, `'noctis'`); `game.gameOptions.boardName` | No x/y coordinates in the model. More overlays exist: `cube`, `coOwner`, `rotated`, `gagarin`, `cathedral`, `nomads`, `undergroundResource`, `excavator` |
| Fobos, Orbita | Off-board ids in `src/common/boards/SpaceName.ts`; Fobos = `PHOBOS_SPACE_HAVEN` | **"Orbita" is not in the repo.** `Board.vue` renders 11 off-board spaces |
| Legal fields | `waitingFor.type === 'space'`, then `waitingFor.spaces` | May be nested inside other inputs |
| Greening | `temperature`, `oxygenLevel`, `oceans`, maxima | The CSS divisors 38 / 14 / 9 fit standard maps only (see section 5) |
| Hand card | `cardsInHand[]`: `name`, `calculatedCost`. Static data from `ClientCardManifest.ts`: `cost`, `tags`, `type`, `victoryPoints`, `requirements`, `metadata`, `productionBox` | **No blocked reason. No structured effect list.** `victoryPoints` can be non-numeric. `preludeCardsInHand` and `ceoCardsInHand` are shown in today's hand too |
| Playable or not | `isDisabled` on the cards of the `projectCard` option in `waitingFor` | Sent only on your turn and only if at least one card is playable |
| Actions left | `thisPlayer.actionsTakenThisRound` | **`availableActionsThisRound` is not in the model** (server `Player.ts`). Usually 2; Mars Maths and others change it |
| Karty → Zagrane | `thisPlayer.tableau`; used actions in `actionsThisGeneration` | |
| Akcje | Options inside `waitingFor`; unused count = `availableBlueCardActionCount` | No reason text for disabled projects |
| Kolonie | `colonies[]`: `colonies` (owners), `trackPosition`, `visitors`, `isActive`; ships = `fleetSize - tradesThisGeneration`; gain from `src/common/colonies/ColonyMetadata.ts` | Trade offset and discount are not in the model. Payable prices are the options in `waitingFor` |
| Polityka | `turmoil`: `ruling`, `parties[].delegates` (`color`, `number`), `coming`, `distant`, `current` | Delegate price only appears in the option title. `chairman`, `dominant`, `partyLeader`, `lobby`, `influence` exist but are not in the design |
| Cele | `milestones[]`: `name`, `color`, `scores[]` (`score`, `claimable`) | **`threshold` is not in the model** (`src/server/milestones/IMilestone.ts`). `scores` is empty once claimed or once 3 are claimed |
| Nagrody | `game.awards[]` (`FundedAwardModel`: `name`, funding player, `scores[]` with the ranking) (`src/common/models/FundedAwardModel.ts`); funding cost comes from the server, never computed on the client (`Player.awardFundingCost()` adds +8 M€ under Staged Protests and is 0 with Nirgal Enterprises) | Funding cost shown is the server's value |
| Gracze → Wynik | `terraformRating`, `megacreditProduction`, `citiesCount`, `cardsInHandNbr`, `coloniesCount`, `victoryPointsBreakdown.total` | **Points are sent as 0 when hidden** by `gameOptions.showVP`. No greenery count; count it from `spaces` |
| Gracze → Znaczniki | `players[].tags` | |
| Gracze → Dziennik | `src/client/utils/fetchLogs.ts` → `src/server/routes/ApiGameLogs.ts` | Separate request, one generation at a time |
| Kup karty | Top-level `waitingFor.type === 'card'` in the research phase (`min`, `max`, `cards`); price `thisPlayer.cardCost`; money `megacredits` | No income field. `terraformRating + megacreditProduction` is a possible derivation; confirm it |

### Submitting

Actions arrive as an `or` tree built by `getActions()` in `src/server/Player.ts`. The reply must contain the option's **original index** and a nested response (`src/common/inputs/InputResponse.ts`). `OrOptions.vue` shows how filtering keeps those indices. Options carry a `type` and an English `title`, but no stable action id (R1).

## 5. Required behaviour and acceptance criteria

UI text is Polish as in the design. In code, use English source strings plus `src/locales/pl/` entries.

### Header

- [ ] Shows game name, generation, whose turn, deck and discard counts.
- [ ] Each parameter shows value, segmented bar and next bonus. A reached maximum shows no "next bonus" segment.
- [ ] Clicking the parameters opens "Parametry planety" with all bonuses, reached ones marked. × and Esc close it; focus returns to the trigger.
- [ ] With Venus off, three parameters fill the row with no empty column.
- [ ] Players appear in `players` order. The active player has a ring in their colour, and only their clock runs. Clicking a player opens Gracze.

### Resources

- [ ] Six rows show amount, production and name. Negative M€ production renders with a minus sign.

### Map

- [ ] Every space in `spaces` that is not off-board renders exactly once, in the same relative position as in the current `Board.vue`.
- [ ] Tiles show owner shape and colour. Oceans show no owner.
- [ ] "Pokaż premie" hides tiles and shows bonuses; the label becomes "Pokaż kafelki".
- [ ] During placement, exactly the spaces in `waitingFor.spaces` pulse and are focusable. Enter or Space on one submits its `spaceId`.
- [ ] A message such as "Wskaż pole na miasto" stays until a field is chosen; event messages disappear after 3.5 s.

### Mars greening

- [ ] `--terra=0` renders the unmodified planet: compared with the greening layers removed, the image is identical.
- [ ] −30°C / 0% / 0 oceans gives 0; +8°C / 14% / 9 oceans gives 1; −14°C / 5% / 4 oceans gives 0.41 (±0.005).
- [ ] On Amazonis Planitia (maxima 14°C / 18% / 11 oceans), its own maxima give 1 and the value never exceeds 1.
- [ ] Tiles and icons are never tinted. A change animates for 1.2 s.

### Panel and navigation

- [ ] Cele shows two sections with a clear divider and their own headings: **Tytuły** and **Nagrody**. A milestone and an award are never shown in the same list.
- [ ] Funding an award is a button in Nagrody. The cost is the server's value. The button is disabled with the reason when the player cannot pay.

- [ ] Seven rail buttons, with the selected one marked by `aria-pressed`. Kolonie and Polityka are absent when their expansion is off.
- [ ] Each panel opens on its first tab. × returns to Teraz. » hides the panel and the map takes the space; any rail button restores it.
- [ ] Only the list scrolls; heading, tabs and footer button stay fixed. An overflowing list shows a fade on the side with more content.
- [ ] The open panel and tab survive a server update (`WaitingFor.vue` re-keys its input on every new view).
- [ ] Teraz shows a row only when it applies.
- [ ] Red dots: Kolonie when a ship can trade, Cele when a milestone is claimable by this player.
- [ ] An action button is enabled only if a matching option exists in `waitingFor`.
- [ ] "Pasuj" asks "Na pewno?" and submits only on the second click.
- [ ] Hidden opponent points show as hidden, never as 0.

### Hand and turn

- [ ] The hand shows a cue when cards exceed the visible width: a cut card, a fade and an arrow with `+N`.
- [ ] When everything fits, there is no fade and no arrow.
- [ ] `+N` equals the number of cards fully or partly outside the view, and is hidden at the end of the list.
- [ ] The badge always shows the full count with correct Polish plurals: `1 karta`, `2 karty`, `5 kart`, `12 kart`, `22 karty`.
- [ ] Vertical wheel scrolls sideways. ← → Home End move between cards.
- [ ] Selecting a card scrolls it fully into view and opens its detail; selecting it again closes the detail.
- [ ] A discounted card shows the new cost and the struck-through base cost.
- [ ] Sorting offers the five modes from the design. "Najpierw grywalne" is new in `SortOrder.ts`.
- [ ] "Zwiń karty" / "Rozwiń karty" persists across updates (compare the `hide_hand` preference).
- [ ] "Zakończ turę" and "Cofnij" are enabled only when the server offers `End Turn` / `Undo`.

### Card detail and windows

- [ ] The steel/titanium stepper never exceeds what is available and never overpays by a whole unit. The price updates live and matches what `PaymentForm.vue` would submit.
- [ ] Cards payable with other resources (for example heat or microbes) still offer them.
- [ ] "Kup karty na generację N" enforces `min` and `max`. The button reads "Nie kupuj żadnej" or "Kup 2 za 6 M€".
- [ ] Esc on the buy window **submits nothing**, and the player can get back to the choice.

### Any other prompt

- [ ] Every `waitingFor` type without a dedicated design is still visible and answerable (via `PlayerInputFactory`).

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Layout | Fluid, no fixed target resolution. Pixel values in the design are examples |
| Page scroll | None, on either axis, at 1280×720, 1440×900, 1920×1080 and 2560×1440 in the main game view. Scrolling starts only below 1024×600 |
| Root font size | The design sets it on `html`. Eight existing style and component files use `rem`, and spectre.css is loaded globally. Apply it only while this screen is mounted |
| CSS isolation | Scope tokens and element rules to the new screen root. Global `h1`, `h2` and `a` rules in `common.less` will leak in and need resetting |
| Reduced motion | Dust static, no pulsing, greening instant, scrolling instant |
| Keyboard | All controls reachable by Tab, visible 3px focus, Esc closes windows, no focus loss when an arrow button disappears |
| Contrast | Keep the token pairs measured in `docs/design/a2-desktop/HANDOFF.md`. Player colour is never the only signal |
| Background animation | CSS `transform` only, no JS timers. **Assumed budget, to be confirmed:** 60 fps and under 2 ms of main-thread work per frame on a mid-range laptop with integrated graphics |
| Greening | Uses full-size filters, masks and blend modes. Must not repaint while idle; measure separately from the dust |
| Browsers | Chromium only for this work. `@property`, container queries and `mask-image` need checking before wider release |
| i18n | No hard-coded Polish in components. `npm run lint:i18n` passes. Other languages must not break the layout |
| Quality gate | `npm run lint`, `npm run test:client`; also `npm run test:server` for model changes |

Client tests run in jsdom, which has no layout. Scroll, overflow and pixel criteria need a real browser, and `package.json` contains no browser test tool (Q9).

## 7. Assets

All paths below were found in the repo.

| Use | Path |
|---|---|
| Planet | `assets/board/mars-large.png` (rings are hidden by a circular clip). Alternative: `assets/board/mars-large-without-venus.png` |
| Fields | `assets/hex_white.png`, `assets/hex_blue.png`, `assets/hex_volcanic.png`; volcano sprite in `assets/board_icons.png` |
| Tiles | `assets/tiles/ocean.png`, `greenery.png`, `city.png`, `colony.png`, `trade.png`, `dust_storm_mild.png` |
| Resources | `assets/resources/megacredit.png`, `steel.png`, `titanium.png`, `plant.png`, `power.png`, `heat.png`, `card.png`, `tr.png`, `asteroid.png` |
| Production background, delegate | `assets/misc/production.png`, `assets/misc/delegate.png` |
| Parameters | `assets/global-parameters/temperature.png`, `oxygen.png`, `venus.png` |
| Tags | `assets/tags/` (all tags used in the design exist) |
| Parties | `assets/parties/greens.png`, `scientists.png`, `mars-first.png`, `unity.png`, `kelvinists.png`, `reds.png`, `parties.png` |
| Milestones | `assets/ma/mayor.png`, `gardener.png`, `builder.png`, `planner.png`, `terraformer.png` |
| Colonies | `assets/colonies-planets/` (more than the four in the mockup) |
| Navigation | `assets/sidebar/preferences_cards.png`, `preferences_actions.png`, `preferences_colony.png`, `assets/misc/circle-checkmark.png` |

**Font:** `src/styles/common.less` already loads `Prototype-pl.ttf` for Polish letters through `unicode-range`, and `Prototype.ttf` for the rest. The design uses the Polish file for everything. Check whether mixed glyphs look right before changing global font rules.

**Gaps**

| Missing | Fallback in the design |
|---|---|
| Victory point icon | Text "PKT", "pkt" |
| Pass icon, players icon, player shapes | Inline SVG. The design has 4 shapes; the repo has 10 player colours and its own symbols in `src/client/utils/playerSymbol.ts` |
| "Teraz" and "Cele" icons | `circle-checkmark.png`, `terraformer.png` |
| Kolonizator plate | `tiles/colony.png`. No milestone of that name was looked up in the repo; treat it as sample data |
| Transparent colony icon | Blend mode over the black background |
| Sharp hex outlines | `hex_*.png` are 46×50px. Prefer drawing them as SVG |
| `€`, `−`, `✓` in Prototype | Fallback font |

## 8. Risks and open questions

Ranked by impact. "Owner" = the user or product owner; "Maintainer" = whoever approves changes to the server and shared models.

### Risks

| # | Risk | Suggested handling |
|---|---|---|
| R1 | **Buttons are fixed in the design, but the server sends a changing option tree with no action ids.** Matching on English titles is fragile | One adapter module maps `waitingFor` to UI actions and is the only place that knows indices. See Q1 |
| R2 | **The design covers one phase of one configuration.** Drafting, preludes, final greenery, World Government, 20 input types and the fan expansions are not drawn | Always render unmatched prompts through `PlayerInputFactory`; route unsupported games to the old view. See Q2 |
| R3 | **Information would be lost:** awards (including funding them), chairman and influence, party leaders, resource protection, passed players, manual card order | See Q3 |
| R4 | **Mockup behaviour conflicts with the server.** `End Turn` is offered only after at least one action. `Undo` is not offered during tile placement. When actions run out the turn passes automatically, so "Brak akcji" rarely or never occurs | Follow the server; adjust the design. See Q4 |
| R5 | **Card effects and blocked reasons are not available as data.** The mockup's symbols were written by hand for 8 cards; the game has about 1000 | See Q5 and Q6 |
| R6 | The board changes from fixed-pixel HTML to SVG while `SelectSpace.vue` and log highlighting depend on its DOM ids and classes | Pass legal spaces and a select callback as props in the new map; leave the old path untouched |
| R7 | 12 boards, one of them larger, and up to 11 off-board spaces do not match a 61-field layout with two slots | Compute coordinates per board; use a flexible strip for off-board spaces |

### Decisions needed

| # | Question | Recommendation | Who decides |
|---|---|---|---|
| Q1 | May we add a stable action id to the input models? | **Decided: no.** The server is not changed at all. The adapter matches on the existing type and title, is covered by specs, and unknown options fall back to `PlayerInputFactory` | Maintainer (decided) |
| Q2 | Which games use the new view at first: player count, boards, expansions? | **Decided: game view only.** Everything else stays on the old view (see R2) | Owner (decided) |
| Q3 | Where do awards and the other lost information go? | **Decided (owner): in the Cele tab, as a second section.** The two sections are clearly separated: **Tytuły** (milestones, claimed or not, points) and **Nagrody** (awards, funded or not, funding cost, ranking). The points label follows the locale: "Punkty Zwycięstwa za tytuły" / "za nagrody". Chairman, influence, party leaders, resource protection, passed players stay open (R3) | Owner (decided), Designer (mockup update needed) |
| Q4 | What should "Cofnij" do during tile placement, and "Zakończ turę" before the first action? | Disable both with a tooltip. Real cancelling needs new server work | Owner, Designer |
| Q5 | How are effects shown on compact cards? | Reuse `CardRenderData.vue` scaled down, and test it on the densest cards first | Designer |
| Q6 | Is a server field for the blocked reason acceptable? | Yes. Client-side checks would miss effects that modify requirements. Until then show "Nie można zagrać" | Maintainer |
| Q7 | How is the view switched on: a new preference, `experimental_ui`, or a replacement? | A new preference, default off, because `experimental_ui` already changes other features | Owner, Maintainer |
| Q8 | Which Polish terms win? The design and `src/locales/pl/` differ: Badacze / Naukowcy, Ogrodnicy / Zieloni, Burmistrz / Prezydent, Generacja / Pokolenie | Keep the existing translations for game terms; use the design's text for new UI | Owner |
| Q9 | May we add a browser test tool for layout checks? | Yes, development only. Otherwise use a manual checklist with screenshots | Maintainer |
| Q10 | Equal thirds for greening, or all steps equal? Does Venus count? | Build the approved equal thirds without Venus; keep the formula in one place | Designer |
| Q11 | Is the background animation budget in section 6 right? | Confirm the target machine, then measure | Owner |
| Q12 | Keep the tile placement confirmation (`hide_tile_confirmation`)? The design places at once | Keep the preference | Owner |

## 9. Suggested implementation slices

One PR each. All sit behind the switch from Q7, so the old view keeps working. `src/client/components/` is the home for new components; a dedicated subfolder is suggested.

| # | Slice | Contents | Depends on | Size | Proof it is done |
|---|---|---|---|---|---|
| 1 | Shell and fallback | Switch, scoped tokens and root size, header / main / footer regions, rail and panel shell, every prompt via `WaitingFor` in the panel | Q2, Q7 | M | A full turn can be played in the new shell using the fallback. No page scroll at the four sizes in section 6. The old view is unchanged with the switch off |
| 2 | Header and resources | Game info, parameters, "Parametry planety", players, resources; bonus thresholds shared with the client | 1 | M | Component specs pass for Venus on and off and for maximum values; the values match the old view for the same game |
| 3 | Map, greening, background | SVG board, tiles, bonuses, off-board spaces, "Pokaż premie", `--terra`, dust, reduced motion | 1 | L | Every supported board shows the same tiles as the old view. The greening criteria in section 5 pass, including `--terra=0` |
| 4 | Actions and turn | Action adapter, Akcje tabs, "Zakończ turę", "Cofnij", actions left, tile placement on the new map | 1, 3, Q4 (Q1 decided: no server change) | L | Adapter specs cover every top-level option from `getActions()`, and an unknown option reaches the fallback. A city can be placed by keyboard only |
| 5 | Hand and card detail | Compact card, scroll cues, sorting, folding, Karty panel, detail and payment | 1, 4, Q5, Q6 | L | The hand criteria pass with 0, 3, 8 and 20 cards. A card is paid for with mixed steel and M€, with the same payload as the old form |
| 6 | Information panels | Gracze, Cele (Tytuły and Nagrody sections), Kolonie, Polityka, Teraz, red dots | 1, 4, Q3 (decided; mockup needs the split) | L | Each panel matches the old view for the same game. Trade, delegate and milestone each submit successfully. Hidden points are not shown as 0 |
| 7 | Buying cards and hardening | "Kup karty" window, hotkeys, focus order, Polish and English text, performance measurement | 2 to 6, Q11 | M | Esc submits nothing. `docs/design/a2-desktop/INFO-CHECKLIST.md` is ticked line by line. Performance is measured and recorded |

If an L slice grows past a comfortable review, split it here: 3 into board / greening and dust; 4 into adapter and Akcje / tile placement; 5 into hand / detail and payment; 6 into Gracze and Cele / Kolonie and Polityka / Teraz.

## 10. Planning checklist: first three actions

1. **Settle the blocking decisions.** Q1 and Q2 are decided (frontend only; game view only). Q3 is still open. Mark any slice that rests on an unanswered question as provisional.
2. **Write the action map.** Read `getActions()` in `src/server/Player.ts` and `src/common/models/PlayerInputModel.ts`. For each option list its type, title, nesting and target UI element, or "fallback". This decides the size of slices 4 to 6.
3. **Capture real states.** Run `npm run dev` and create 4-player games, with and without Venus, Colonies and Turmoil. Save the `api/player` responses for: your turn, a rival's turn, tile placement, buying cards. Use them to check section 4 and as test fixtures; remove player ids before committing any.
