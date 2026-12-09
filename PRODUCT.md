# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two people in a romantic relationship who want to keep and revisit their shared memories. Each account can belong to at most one active couple space.

## Product Purpose

Dear Us is a Vietnamese website where a couple can arrange photos, words, music, stickers, and keepsake objects together on one private canvas. Success means both people can shape and revisit that shared page, with privacy and recovery rules that are clear to them.

## Positioning

No comparative market position has been established. The confirmed product mechanism is one private, freeform page for two people to make their shared scrapbook.

## Operating Context

- The product serves Vietnamese users and prioritizes mobile web.
- People use the website together over time, often adding or revisiting a memory from a phone.
- Accounts use email, display name, and password. A person can belong to one active couple space.
- Product copy and terminology are Vietnamese-first; use “kỉ niệm” and “không gian” for the core concepts.

## Capabilities and Constraints

- Couples can maintain a shared name, start date, and one freeform canvas containing photos, styled text, notes, music cards, stickers, and keepsake objects.
- Memories can include a title, date, text, location, category, tags, photos, and an optional music link. Photos retain their original ratio and are never cropped; the current upload limits are 15 MB per file, 30 files per upload, 2,000 px longest edge, and a 480 px thumbnail.
- Couple spaces are private by default. Public sharing is optional, uses a hard-to-guess link, and can be disabled immediately. An enabled link shows all memories, photos, songs, and applied items.
- A paid “Memory Map” sticker unlocks saving one real place by label and coordinates; the public page shows it only while the sticker is applied and public sharing is enabled.
- Photo frames are chosen before upload. Admin-created `PHOTO_FRAME` store items can be priced, purchased, and selected per photo; public shares include the frame assets used to render the same page.
- Canvas controls support moving, rotating, uniformly scaling, and independently resizing items. Photos open at full size; music cards support several visual styles.
- The separate keepsake tool offers the paid Memory Map, a relationship-day counter, and a photo gift box.
- Invitations and pending connection-ending requests expire after 24 hours. A deleted account counts as agreeing to end its connection; the other member only needs to confirm.
- A stored space can be restored within 30 days when both members agree. Its owned items return with that same space; after the retention period, the space and its items are deleted permanently.
- Deleted memories remain in the trash for 14 days before permanent deletion.
- Technical scope: React frontend, Spring Boot REST API, and PostgreSQL. The frontend consumes the API; keep authentication, invitations, recovery, profile, store, and sharing behavior backed by the API.
- The connected-space redesign consolidates memory editing into one shared canvas and removes the category-based and multi-page memory browsing interface.

## Connected-Space Experience

- After pairing, the entire private workspace is one shared, full-page canvas. Do not show a sidebar, bottom navigation, category browser, or separate memory-creation flow.
- Place the signed-in member's avatar in the top bar. Its dropdown opens settings, shared-space items, notifications, and account actions as overlays so the user stays on the canvas.
- Partners add photos, notes, free text, music links, stickers, and keepsake objects directly to the canvas. Items can be moved, rotated, uniformly scaled, and resized from their edges; photo notes and selected frames stay with their image, and clicking a photo opens it at full size.
- Persist the canvas per couple so both partners and the read-only public share page use the same arrangement. The public link shows the same canvas without editing controls.

## Brand Commitments

- Product name: Dear Us.
- Project motto: “Dành cho những trái tim biết yêu cùng những tâm hồn lãng mạn.”
- The user requested a romantic, artistic character, with careful attention to typefaces and letter spacing.
- The product and imagery should be original and should not copy copyrighted work or source code.

## Evidence on Hand

- Product requirements: `../REQUIREMENTS.md`.
- Existing working UI and interaction code: `src/App.tsx`, `src/styles.css`, `src/store.css`, and `src/notifications.css`.
- No approved testimonial, customer count, or commercial proof is on hand; do not invent one.

## Product Principles

- Keep shared memories private unless a member explicitly enables public sharing.
- Make the couple's shared ownership and contribution legible to both members.
- Preserve original photo proportions and respect the product's retention rules.
- Explain consequential actions and time limits in plain Vietnamese.
- Keep core interactions usable on a phone.
