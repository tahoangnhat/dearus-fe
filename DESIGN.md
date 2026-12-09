---
name: Dear Us
description: "Một tuyến kỉ niệm riêng tư để hai người cùng đi qua."
colors:
  deep-petrol: "#173e4b"
  blue-ink: "#173b46"
  mineral-blue: "#356879"
  signal-coral: "#d76b55"
  cool-ground: "#e8efef"
  soft-white: "#f8faf8"
  warm-ticket: "#f1ede2"
  muted-ink: "#526a70"
  quiet-line: "#c4d1d2"
typography:
  display:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "clamp(2rem, 3.2vw, 3rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: "0em"
  label:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.015em"
rounded:
  sm: "9px"
  md: "10px"
  lg: "14px"
  xl: "16px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-coral}"
    textColor: "{colors.soft-white}"
    rounded: "{rounded.md}"
    padding: "11px 17px"
    height: "44px"
  text-field:
    backgroundColor: "#fbfcfa"
    textColor: "{colors.blue-ink}"
    rounded: "{rounded.sm}"
    padding: "11px 13px"
    height: "46px"
---

# Design System: Dear Us

## Overview

**Creative North Star: “Một trang giấy chung để hai người cùng cất điều mình yêu.”**

Dear Us uses the warmth of a scrapbook and the calm of a blank page. Couples arrange memories directly on a freeform canvas; paper frames, music cards, small keepsakes, and expressive typography give each page a personal rhythm. Literata gives romantic moments an editorial voice. Be Vietnam Pro keeps Vietnamese labels, forms, and controls easy to scan.

The project motto is **“Dành cho những trái tim biết yêu cùng những tâm hồn lãng mạn.”** Use it as an expression of the brand’s romantic character, not as a substitute for clear instructions or privacy information.

The interface stays calm and useful: broad spacing around headings, readable body copy, restrained uppercase tracking on short labels, and familiar controls. The route motif is made from dates and memories already saved by the couple.

**Key Characteristics:**

- A warm paper canvas with soft petrol, mineral-blue, and coral accents.
- Warm serif display type paired with a clear Vietnamese sans serif.
- Scrapbook paper, varied photo frames, music-card styles, quiet borders, and restrained shadows.
- Responsive layouts keep the same canvas editing tools and avatar settings available.

## Colors

The palette pairs cool station blues with a paper-like light surface; coral marks primary actions and meaningful stops.

### Primary

- **Deep Petrol** (#173e4b): Main sidebar, cover, and featured route surfaces.
- **Signal Coral** (#d76b55): Primary actions, timeline stops, and active accents.
- **Mineral Blue** (#356879): Secondary accents and emphasized links.

### Neutral

- **Blue Ink** (#173b46): Main text on light surfaces.
- **Cool Ground** (#e8efef): Main workspace background.
- **Soft White** (#f8faf8): Cards, dialogs, and raised surfaces.
- **Warm Ticket** (#f1ede2): Small warm details and paper references.
- **Muted Ink** (#526a70): Supporting copy and metadata.
- **Quiet Line** (#c4d1d2): Dividers, input borders, and timeline rules.

### Named Rules

**The Route Rule.** Coral marks a primary action or a real point on the couple’s route; keep it scarce enough to guide the eye.

**The Paper Rule.** Use the warm ticket color as a small accent. Keep large reading surfaces cool and low contrast in tone, not in text.

## Typography

**Display Font:** Literata (with Georgia, serif fallback)

**Body Font:** Be Vietnam Pro (with sans-serif fallback)

**Label Font:** Be Vietnam Pro

Both font families are self-hosted with the Vietnamese glyph subset so precomposed Vietnamese accents render consistently.

**Character:** Literata is intimate and literary, reserved for page titles and moment names. Be Vietnam Pro carries interface copy with clear shapes and even rhythm. Keep body tracking neutral; use extra tracking only on short, compact labels.

### Hierarchy

- **Display** (500, responsive 32–48px, 1.08–1.2): Authentication statements, home feature title, and public cover title.
- **Headline** (500, 28–45px, 1.15–1.2): Page titles and key section headings.
- **Title** (500, 18–26px, 1.25–1.4): Memory names, card headings, and dialog headings.
- **Body** (400, 16px, 1.62): Main copy, descriptions, and forms.
- **Label** (600, 12–14px, 1.4–1.5): Field names, dates, and short route labels.

## Layout

After two people connect, the workspace is one full-viewport canvas with a slim top bar. There is no persistent side or bottom navigation. Keep the canvas open and uncluttered; place the signed-in member's avatar at the upper right and open settings in an overlay from its dropdown. The same canvas becomes read-only on the public link. On phones, keep the add tools reachable at the bottom and make canvas objects easy to drag without hiding the photo controls.

Keep content aligned to a 16px rhythm, with 24–32px between sections. Body paragraphs should stay near 65ch for comfortable reading. On small screens, controls become full width and dialogs become bottom sheets.

## Elevation & Depth

Use tonal surfaces, a fine border, and one soft ambient shadow for featured panels or dialogs. Ordinary cards remain flat. Avoid layered shadows that make the interface feel like a dashboard template.

## Shapes

Controls use 9–10px corners; cards and dialogs use 14–16px corners. Inputs have clear borders and at least 46px height. Route markers stay circular, and timeline rules stay thin.

## Components

- **Primary button:** Coral fill, soft-white label, 44px minimum height, 10px radius. Use for the main action on a view.
- **Secondary button:** Mineral-tinted fill with blue-ink text. Keep it visually quieter than the primary action.
- **Text field:** Soft near-white fill, blue-ink text, 46px minimum height, and a visible coral focus ring.
- **Timeline route:** One thin mineral rule with coral stops, real dates, and optional locations. Preserve chronological order and show a useful empty state when no memories exist.
- **Memory photos:** Preserve each uploaded image’s aspect ratio; do not crop the original in the memory or photo surfaces.
- **Canvas tools:** Keep photo, note, music, and sticker actions in one compact floating toolbar. Selection controls for rotation, size, and removal appear only for the selected object.

## Do's and Don'ts

**Do**

- Keep Vietnamese body text at 15–16px or larger and use line height around 1.6.
- Give titles enough width to avoid breaking natural Vietnamese phrases.
- Use date numerals consistently and keep labels short.
- Build illustrations from the route line and a few wayfinding marks.
- Keep icons as consistent outline SVGs rather than Unicode symbols.

**Don't**

- Add wide letter spacing to paragraphs or long Vietnamese headings.
- Invent dates, locations, relationship status, or sample memories.
- Bring back generic hills, scrapbook grids, or decorative elements that obscure content.
- Crop the memory photo itself to force a uniform card shape.
- Use coral for large background areas or unrelated metadata.
