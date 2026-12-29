# Design system

Source of truth: ZOYA's company profile. Tokens live in `src/app/globals.css`.

## Colour

| Name | Value | Use |
|---|---|---|
| Green | `#167052` | Logo, primary buttons, links |
| Forest | `#255B49` | Pressed state, dark sections |
| Navy | `#163F70` | Business pages, comet |
| Star | `#0E9868` | Small accents, never body text |
| Night | `#0B2436` | Footer, dark sections |
| Mint | `#E3F1EB` | Quiet panels |
| Mist | `#F4F8F7` | Page alternate |
| Ink | `#10231D` | Text |

## Type

- Latin: Italiana for display, Figtree for text.
- Arabic: Alexandria Light for display, IBM Plex Sans Arabic for text. No letter-spacing.
- Sizes scale with the screen through `clamp()`. Body never drops below 16px.

## Shape and signature

- The four-point star and comet from the logo mark progress, loading and section starts.
- Photos sit in arch windows with an offset ring, taken from the profile layouts.
- Corners are nearly square (2 to 4px). Shadows are used only for floating things.

## Layout

A 12-column wrap up to 1440px, uneven photo pairs, wide margins. Direction-aware spacing (`ms`, `me`, `start`, `end`) makes the Arabic side mirror itself.

## Components

Button (primary, line, light), field, choice chip, card, map, mega menu, bottom bar, quote panel, compare tray, dialog, slider rail. Icons are Lucide at one weight.

## Motion

Short fades and small shifts. Hero slides change only when the visitor starts them. Everything stops under “reduce motion”.

## Accessibility

Visible focus, 44px touch targets on main actions, labels on every field, errors in words. Checked with axe in both languages.
