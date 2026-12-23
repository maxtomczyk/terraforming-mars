# Information checklist: A2-komputer → game-a2-desktop.html

Every row was mapped by reading the reference source, including its script data. It was not compared side by side in a browser.

Updated for v2 (fluid layout, scrolling hand, larger symbols). No information from v1 was removed except the Mars picture on card detail.

"Makieta" is the menu under "Zakończ turę": screen state and the greening slider. It is a review aid, not part of the game UI.

## Always visible

| Reference | In the mockup |
|---|---|
| Game name, generation, whose turn, deck, discards | Top left box |
| 4 parameters: value, progress bar, next bonus | Top bar |
| All parameter bonuses, including those already passed (coloured ticks and data in the reference) | Click the parameter bar → "Parametry planety" window |
| 4 players in turn order: colour and shape, name, WT, clock, active ring | Top right; click opens Gracze |
| 6 resources: amount, production, name | Left column |
| Board: 61 fields, bonuses, reserved oceans, volcanoes, tiles, owners | Centre |
| Fobos and Orbita (off-board cities) | Right corners of the map |
| "Hide tiles, show bonuses" | "Pokaż premie", map top left |
| Status messages | Bottom left of the map |
| 8 hand cards: cost, old cost, tags, name, effects, points, playable or what is missing | Bottom bar, **scrolls sideways**: 4 to 6 cards and a cut one are visible, the rest via scroll or the `+N` arrows. "Zwiń karty" collapses cards to cost and name |
| Number of cards in hand | Badge next to "Twoja ręka" (new in v2) |
| Actions left, Cofnij, Zakończ turę | Bottom right |
| Sort (5 modes), Zwiń karty | Above the hand, right (moved in v2) |

## Right panel (navigation rail)

| Reference | In the mockup |
|---|---|
| Teraz: heat, title, playable cards, card actions, trade ship, coming event, rival's last move | Teraz |
| "Zasadź zieleń" shortcut in Teraz (only when plants ≥ 8) | Not shown: the sample has 6 plants. Same action, disabled, is in Akcje → Projekty |
| Karty → W ręce | Karty → W ręce |
| Karty → Zagrane, filter by 4 kinds, deck and discards | Karty → Zagrane; filter is 4 visible buttons instead of one cycling button |
| Card detail: type, points, text, requirement, steel/titanium stepper, cost, play button | Click a hand card, or its price in Karty → W ręce. Large effect and tag symbols replace the art |
| Akcje → Projekty (7 projects and Spasuj with "Na pewno?") | Akcje → Projekty |
| Akcje → Z kart (3) | Akcje → Z kart |
| Akcje → Sprzedaj, multi-select and total | Akcje → Sprzedaj |
| Kolonie: 4 colonies, trade gain, colony owners, ship status | Kolonie |
| Polityka: 6 parties, effects, delegates, ruling party, next event, delegate cost | Polityka |
| Cele: 6 titles, progress, cost, how many left | Cele |
| Gracze → Wynik (7 rows × 4 players), turn order | Gracze → Wynik |
| Gracze → Znaczniki (10 tags × 4 players), building discount | Gracze → Znaczniki |
| Gracze → Dziennik (14 entries) | Gracze → Dziennik |
| Badges on Cele and Kolonie | Red dots on the rail |
| Paging "Wstecz / Dalej" | Removed: long lists scroll inside the panel, with a fade at the edge |

## States

| Reference | In the mockup |
|---|---|
| Placing an ocean, greenery or city, legal fields highlighted | Warstwa wodonośna / Park / Miasto, or Makieta → połóż… |
| Rival's turn | Zakończ turę (returns after 2.5 s), or Makieta → gra Ola |
| No actions left | Makieta → brak akcji |
| Buying cards for the next generation (4 cards, income, event) | Spasuj twice, or Makieta → zakup kart; opens a window |
| City on Orbita | Play Stacja przeładunkowa |

## Simplified on purpose

- Buttons show their state and message, but resources, cards in hand, log and map do not change.
- Clocks do not tick.
- Cards have no illustrations, by request. Symbols are used instead.
- The planet's colour follows the sample parameters or the slider; it does not react to actions.

## Asset gaps

| Missing | Used instead |
|---|---|
| Victory point icon | Text "PKT" / "pkt" |
| Pass icon | Inline SVG |
| Players icon, player shapes | CSS/SVG shapes from the reference (◆ ● ■ ▲) |
| "Show bonuses", close and collapse icons | Text and characters (×, ») |
| Kolonizator title plate | tiles/colony.png; ma/pioneer.png is printed with 4, the reference needs 3 |
| Cele and Teraz navigation icons | ma/terraformer.png and misc/circle-checkmark.png as stand-ins |
| Filled board field | hex_*.png outlines (46×50 px, enlarged, may look soft) plus an SVG fill |
| Colony icon with transparency | sidebar/preferences_colony.png has an opaque black background; hidden with a CSS blend mode |
| €, − and ✓ in the Prototype fonts | Fallback font |
| ą ę ś ż ź ć ń in Prototype.ttf | Prototype-pl.ttf, which has them |
