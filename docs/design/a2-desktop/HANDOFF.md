# Handoff: game screen, desktop (A2)

- **Mockup:** `docs/design/a2-desktop/game-a2-desktop.html`. Single file; assets come from `../../../assets/` (relative to the mockup file). Open it directly in a browser.
- **What must stay on screen:** `docs/design/a2-desktop/INFO-CHECKLIST.md`.
- Asset paths below are relative to the terraforming-mars repo root (`assets/...`).
- There is no target resolution. Pixel values in this document are measured examples, not constraints.
- Game state field names marked † are from memory of the repo, not checked against its source. Confirm them before use.

## Review links

Add a query to the file URL. Parameters can be combined.

| Query | Effect |
|---|---|
| `?terra=0` … `?terra=1` | Overrides the greening |
| `?go=akcje/projekty` | Opens a panel, optionally with a tab (`data-pane` / `data-s` names) |
| `?card=0` … `?card=7` | Opens a card's detail |
| `?state=other` | Screen state: `mine`, `other`, `none`, `O`, `G`, `C`, `buy` |
| `?fold=1`, `?menu=1` | Folded hand; open "Makieta" menu |

The "Makieta" menu (bottom right) and the query handling are review aids. **Do not ship them.**

## Screen regions

```
header   game | parameters (fluid) | players
main     resources | map (fluid) | panel | navigation
footer   hand (fluid, scrolls sideways) | turn
```

`body` is a flex column: header and footer take their content height, `main` takes the rest.

| Region | Width | Height | Scrolls |
|---|---|---|---|
| Page | min 1024px | `max(100dvh, 600px)` | Only below 1024 × 600 |
| Game info | content | content | No |
| Parameters | remaining space, 4 equal columns | content | No |
| Players | content, min 5.2rem each | content | No |
| Resources | content | 6 equal rows, max 7rem each | No |
| Map | remaining space | fills `main`; SVG scales to fit | No |
| Panel | `clamp(26rem, 29vw, 34rem)` | fills `main` | **Lists scroll vertically** (`.rows`); heading, tabs and footer button stay fixed |
| Navigation | 6rem | 7 equal rows, max 5.6rem each | No |
| Hand | remaining space | content | **Scrolls sideways** (`.hand`) |
| Turn | 15rem; 27rem when the hand is folded | content | No |
| Windows | `min(62rem or 50rem, 100vw - 2.5rem)` | max `100dvh - 2rem` | Vertically, if needed |

**Scaling:** everything is in `rem`. The root size is `clamp(13px, .4rem + min(.65vw, 1vh), 24px)`.

| Viewport | Root | Map area | Smallest card, resource or row icon |
|---|---|---|---|
| 1280 × 720 | 13.6px | 636 × 447 | 29px |
| 1440 × 900 | 15.4px | 714 × 591 | 32px |
| 1920 × 1080 | 17.2px | 1018 × 735 | 36px |

**Breakpoints:** below 1180px wide the header tightens. The hand uses container queries (see "Hand").

Phones need their own layout: `docs/design/a2-desktop/reference/A2-telefon.dc.html`. The game screen has it: `ScreenLayout.ts`
chooses it below 760px, and `src/styles/desktop_phone.less` has the styles. The side panel is a drawer there, opened from the
navigation at the bottom. The new game form, the lobby, the start choice and the end of the game follow `S-*-telefon.dc.html`,
with the styles in `src/styles/setup_phone.less`.

## Components

### Header

| Component | States | Data | Assets |
|---|---|---|---|
| Game info | your turn, rival's turn | game name, `generation`†, active player, `deckSize`†, discard count | none |
| Parameter × 4 | value; blue = reached, orange = next bonus | `temperature`†, `oxygenLevel`†, `oceans`†, `venusScaleLevel`† | `assets/global-parameters/temperature.png`, `oxygen.png`, `venus.png`; `assets/tiles/ocean.png` |
| Player × 4 | default, active (ring in player colour) | colour, name, `terraformRating`†, `timer`†, turn order | inline SVG shapes |

- `.bar` takes `--n` (steps), `--v` (reached) and `--k` (index of the next bonus).
- Steps: temperature 19, oxygen 14, oceans 9, Venus 15.

### Resources

| Component | Data | Assets |
|---|---|---|
| Resource × 6 | amount, production | `assets/resources/megacredit.png`, `steel.png`, `titanium.png`, `plant.png`, `power.png`, `heat.png`; production background `assets/misc/production.png` |

### Map

| Component | States | Data | Assets |
|---|---|---|---|
| Planet | greening 0–1 | `--temp`, `--oxy`, `--oce` | `assets/board/mars-large.png` |
| Field × 61 | empty, reserved ocean, volcanic | `spaces`†: position, type, bonuses | `assets/hex_white.png`, `hex_blue.png`, `hex_volcanic.png`; volcano sprite in `assets/board_icons.png` |
| Field bonus | visible, covered by a tile | bonuses per space | `assets/resources/steel.png`, `titanium.png`, `plant.png`, `card.png` |
| Tile | ocean, greenery, city, with owner shape | tile type and owner per space | `assets/tiles/ocean.png`, `greenery.png`, `city.png` |
| Legal field | pulsing, focusable | list of legal spaces for the pending choice | inline SVG |
| Fobos, Orbita | empty, occupied | off-board city spaces | `assets/tiles/city.png` |
| "Pokaż premie" | on, off | local UI state | none |
| Message | visible 3.5 s, or until a field is chosen | last event or prompt | none |

### Hand and turn

| Component | States | Data | Assets |
|---|---|---|---|
| Card | playable, blocked (orange reason), selected, hover, focus, folded | cost, base cost, tags, name, effects, points, blocked reason | tags `assets/tags/<tag>.png`; effects `assets/resources/<resource>.png`, `assets/tiles/<tile>.png`, `assets/global-parameters/temperature.png` |
| Count badge | `1 karta`, `2 karty`, `8 kart` | number of cards in hand | none |
| Scroll arrows | hidden, or `+N` cards out of view | measured in the browser | inline SVG |
| Sort | Sortuj, Wg kosztu, Najpierw grywalne, Wg typu, Wg punktów | local UI state | none |
| Zwiń / Rozwiń karty | expanded, folded | local UI state | none |
| Cofnij | default | whether undo is allowed | none |
| Zakończ turę | enabled, disabled | actions left, active player | none |

Cards have **no illustrations**, here or in the detail panel. Symbols carry the meaning.

### Panel

| Panel | Contents and states | Data | Assets |
|---|---|---|---|
| Teraz | shortcuts; a row appears only when relevant | derived from state | `assets/ma/gardener.png`, `assets/tiles/trade.png`, `assets/tiles/dust_storm_mild.png`, `assets/sidebar/preferences_actions.png` |
| Karty | tabs W ręce, Zagrane; Zagrane has 4 filters | hand, played cards | `assets/tags/*` |
| Card detail | playable, blocked, not your turn; steel/titanium stepper | card, available steel or titanium | as on the card |
| Akcje | tabs Projekty, Z kart, Sprzedaj; button enabled, disabled, used, selected | standard projects, unused card actions, hand | `assets/resources/asteroid.png`, `heat.png`, `power.png`; `assets/tiles/*`; `assets/tags/*` |
| Kolonie | trade available, ship here, used; occupied and free slots | `colonies`†, trade cost, ships left | `assets/colonies-planets/ceres.png`, `ganymede.jpg`, `io.jpg`, `callisto.png` |
| Polityka | ruling party, delegates by owner | `turmoil`† | `assets/parties/greens.png`, `scientists.png`, `mars-first.png`, `unity.png`, `kelvinists.png`, `reds.png`; `assets/misc/delegate.png` |
| Cele | in progress, claimable, claimed | `milestones`† and progress | `assets/ma/mayor.png`, `gardener.png`, `builder.png`, `planner.png`, `terraformer.png`; `assets/tiles/colony.png` |
| Gracze | tabs Wynik, Znaczniki, Dziennik; row leader in yellow | per-player totals, tags, log | `assets/resources/tr.png`, `assets/tags/*`, `assets/tiles/*` |

### Navigation

| Button | Asset |
|---|---|
| Teraz | `assets/misc/circle-checkmark.png` |
| Karty | `assets/sidebar/preferences_cards.png` |
| Akcje | `assets/sidebar/preferences_actions.png` |
| Kolonie | `assets/sidebar/preferences_colony.png` |
| Polityka | `assets/parties/parties.png` |
| Cele | `assets/ma/terraformer.png` |
| Gracze | inline SVG shapes |

States: default, selected (blue), red dot when something is waiting. Dots exist on Kolonie and Cele.

### Windows

| Window | Opens | Closes |
|---|---|---|
| Parametry planety | click on the parameters | ×, Esc |
| Kup karty na generację N | start of a generation | the buy button; label follows the selection: "Nie kupuj żadnej" or "Kup 2 za 6 M€" |

Esc also closes the buy window in the mockup. In the game this must not count as a decision.

## Design tokens

All tokens are CSS variables on `:root`.

### Colours

| Token | Value | Use |
|---|---|---|
| `--ink` | `#ffeae0` | Main text |
| `--mut` | `#d9b3a8` | Secondary text |
| `--panel` | `#2c1421` | Panels, windows, footer |
| `--cell` | `#432030` | Rows and cards |
| `--line` | `#6b3a47` | Borders, empty bar |
| `--acc` | `#a9dbf5` | Main buttons, selection, progress |
| `--on` | `#10222e` | Text on `--acc` |
| `--me` | `#ff6a4d` | You, "Zakończ turę", red dots |
| `--z`, `--b`, `--f` | `#7ddc8b`, `#6f9dff`, `#cf9bff` | Other players; `--z` also marks bonuses reached |
| `--mc` | `#ffd166` | Costs, points, table leader |
| `--he` | `#ff8a66` | Next bonus, blocked reason |
| `--prod` | `#8a5236` | Production background |

Page background: `linear-gradient(#4a2436, #8f4a4a 45%, #5a2430)`.

Measured contrast: main text 12:1 or more on panels and rows; secondary text 7.4:1 or more; lowest pair is text on the flat production colour, 5.4:1.

### Type

| Token | Value |
|---|---|
| Family | `Prototype, Arial, "Segoe UI", system-ui, sans-serif` |
| `--t-s` | `max(12px, .88rem)` |
| `--t-m` | `1rem` |
| `--t-l` | `1.25rem` |
| `--t-xl` | `1.75rem` |

- **Use `assets/Prototype-pl.ttf`.** `Prototype.ttf` and `Prototype-ru.ttf` have no ą ę ś ż ź ć ń.
- No Prototype file has `€`, `−` (minus) or `✓`. Those characters come from the fallback font.
- The font has one weight. Hierarchy comes from size and colour, and synthetic bold is switched off.

### Sizes and spacing

| Token | Value | Use |
|---|---|---|
| `--i-res` | 3.1rem | Resource column |
| `--i-row` | 2.7rem | List rows |
| `--i-tag` | 2.2rem | Tags on cards |
| `--i-fx` | 2.1rem | Effects on cards |
| `--i-par` | 2.1rem | Parameters |
| `--i-tab` | 1.8rem | Tables |
| `--i-own` | 1.25rem | Player shapes |
| `--i-big` | 4rem | Tags in card detail |
| `--gap`, `--pad` | .7rem, 1rem | Between regions; screen edge |
| `--r`, `--r-s` | .7rem, .5rem | Panel and button corners |
| `--tap` | 2.6rem | Minimum button height |

## Behaviour

### Hand

| Rule | Detail |
|---|---|
| Cut card | Card width is computed so 4.5 cards fit, 5.5 from 62rem of container width, 6.5 from 84rem. At the start, the last visible card is always cut in half |
| Fade | 9rem gradient, only on a side with more cards |
| Arrows | `+N`, counting cards that are fully or partly out of view. Hidden at the end of the list. One click moves 60% of the visible width |
| Badge | Always shows the full number of cards |
| Scrollbar | Hidden, because the four cues above remain |
| Mouse wheel | A vertical wheel scrolls the hand sideways |
| Few cards | If everything fits, there is no fade and no arrows |
| Selection | A card scrolls fully into view and opens its detail; clicking it again closes the detail |

### Lists in the panel

- A list that overflows gets a 3rem fade on the side with more content, plus a thin scrollbar.
- JS sets `m0` (more before) and `m1` (more after) on `.rows` and `.hand`.

### Tabs, panel and buttons

- Each panel opens on its first tab. Tabs and navigation use `aria-pressed`.
- » hides the panel and the map takes the space. Any navigation button brings it back.
- × returns to Teraz.
- Rival's turn: action buttons and "Zakończ turę" are disabled; browsing still works.
- Tile placement: legal fields pulse and other actions are disabled until a field is chosen or "Cofnij" is pressed.
- "Pasuj" asks "Na pewno?" and needs a second click.

### Keyboard

| Key | Effect |
|---|---|
| Tab | All controls, including legal fields on the map |
| ← → Home End | Move between cards in the hand |
| Enter, Space | Activate; place a tile |
| Esc | Close a window |

Focus is a 3px white outline, drawn inside the edge in scrolling areas.

### Reduced motion

With `prefers-reduced-motion: reduce`: the dust is static, legal fields do not pulse, greening changes at once, and scrolling is instant.

## Greening spec

Set three values on the map container and CSS does the rest:

```html
<section class="map" style="--temp:-14; --oxy:5; --oce:4">
```

```css
--terra: calc(((var(--temp) + 30)/38 + var(--oxy)/14 + var(--oce)/9)/3);
```

| Parameter | Min | Max | Step |
|---|---|---|---|
| Temperature | −30°C | +8°C | 2°C |
| Oxygen | 0% | 14% | 1% |
| Oceans | 0 | 9 | 1 |

- Each parameter has a one-third share. Venus is not included.
- The sample state (−14°C, 5%, 4 oceans) gives 0.41.
- One step adds about 0.018 for temperature, 0.024 for oxygen and 0.037 for an ocean.

All layers are clipped to the globe and change linearly with `--terra`:

| Layer | Effect | At 0 | At 1 |
|---|---|---|---|
| `.mars` | saturation of the planet image | 1 | 1.3 |
| `.veg` | green `#3f9a35`, blend `color` | 0 | 0.85 |
| `.lush` | green `#4fae45`, blend `soft-light`, masked to bright terrain | 0 | 0.6 |
| `.sea` | teal `#176f8c`, masked to dark terrain | 0 | 0.65 |
| `.air` | pale teal rim `#8fe3e0` | 0 | 0.75 |

- **At 0:** the original image, unchanged. **At 1:** green land, teal lowlands and a bright rim. Surface detail stays visible.
- A change animates for 1.2 s. This needs the `@property --terra` registration; without it the colour still changes, but at once.
- The planet is a separate SVG under the board, so tiles and icons are never tinted.
- `mars-large.png` includes the parameter rings. The circular clip hides them.

## Background animation spec

| Item | Value |
|---|---|
| Technique | CSS only: 2 layers of dots made from gradients, in a 640px repeating tile |
| Movement | `transform: translate(-640px, -640px)`, linear, endless, no visible seam |
| Speed | 150 s (far layer), 85 s (near layer) |
| Opacity | 0.4 and 0.3 |
| Position | Behind everything; visible only around the map, because panels are opaque |

## Asset gaps

| Missing | Used now |
|---|---|
| Victory point icon | Text "PKT", "pkt" |
| Pass icon | Inline SVG |
| "Teraz" and "Cele" navigation icons | `misc/circle-checkmark.png`, `ma/terraformer.png` |
| Players icon and player shapes | Inline SVG ◆ ● ■ ▲ |
| Kolonizator title plate | `tiles/colony.png`; `ma/pioneer.png` is printed with 4, the design needs 3 |
| Transparent colony icon | `sidebar/preferences_colony.png` has a black background, hidden with a blend mode |
| Larger hex outlines | `hex_*.png` are 46 × 50px and look soft on large screens |
| `€`, `−`, `✓` in Prototype | Fallback font |

## Simplified in the mockup

- Buttons show states and messages, but resources, hand, log, map and parameters do not change.
- Clocks do not run.

## Open questions for the designer

1. **Should the three parameters count equally towards greening?** With equal shares, one ocean changes the colour twice as much as one temperature step. The alternative is to count all 42 steps equally.
2. Should Venus affect the planet's colour? Now it does not.
3. At full greening, are greenery tiles distinct enough from the green planet?
4. Can we add `€` and `−` to `Prototype-pl.ttf`, or use the megacredit icon instead of "M€"?
5. Should the hand remember its scroll position after a card is played?
6. Does the 5-player desktop view use this layout? The header is only tested with 4 players.
