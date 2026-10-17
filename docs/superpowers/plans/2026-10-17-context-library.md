# Thư viện bối cảnh cả căn nhà — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Deliver the approved 120-context catalogue and the first parametric whole-house workflow, with honest readiness states and persistent measured drafts.

**Architecture:** Add an isolated `src/features/contextLibrary` feature. Pure models produce the same geometry and preliminary pieces consumed by the drawing, confirmation, and project persistence. Integrate one new tab with the existing Dexie project/work-item stores; retain the existing tools.

**Tech Stack:** Existing React, TypeScript, SVG, Dexie and Vitest. No new runtime dependency.

## Global Constraints

- Catalogue source: `docs/2026-10-17-thu-vien-120-boi-canh-nghe-da.md`; retain exactly its 120 IDs, names, measurement guidance and adaptation descriptions, grouped TH/CN/TC/CO/CC/CH/BE/MT. No round columns in this catalogue.
- First parametric set: TH01, TH03, CN02, TC01, TC04, CO02, CO03, CC02, CC03, CH01, CH05, BE01, BE02, MT02, MT05. Other entries remain useful measurement/context drafts, clearly without fabrication output.
- Measurements are in cm, stone thickness in mm. Preserve input precision; zero is valid for offsets/gaps, never replace blank with a positive fallback. Reject NaN/Infinity, negative lengths, noninteger counts and impossible geometry. No arbitrary physical minimum border, mortar, overlap or trim thickness.
- All geometric inputs describe the finished surfaces at the indicated datum. Never silently infer raw-to-finished build-up, concealed dimensions, structural anchors, or cutouts from a photo.
- User-entered values, opening positions and individual layer sizes remain fixed when unrelated site sizes change. Ratio suggestions change geometry only on explicit apply; provide undo for applying suggestions.
- Catalogue is not image recognition. No AI/photo recognition claims or AI connection in this delivery.
- Same evaluated model supplies drawing, metrics and preliminary pieces. Only valid supported results explicitly confirmed by the craftsman can enter the project cut list. Changes invalidate confirmation; unsupported/invalid/imported unconfirmed drafts supply zero cut pieces.
- Scope of preliminary pieces must be visible. For a model whose fabrication construction is not yet fully represented, provide an honest diagram and measurement draft with confirmation disabled, never a fabricated complete bill of materials.
- One house contains all work groups. Save location/name per item, restore exact state, update the same item on save, and isolate projects. No implicit cross-item synchronization.
- Do not modify legacy geometry formulas or unrelated files. The slab grouping key may include material identity so new library materials cannot be combined on one slab. Work on `codex/context-library`, no push or merge.

## Task 1: Catalogue and pure parametric domain

**Files:** Create `src/features/contextLibrary/types.ts`, `catalog.ts`, `fields.ts`, `models.ts`, `modelHelpers.ts`, optional bounded per-family model files, `draft.ts`, and `__tests__/domain.test.ts`. Existing source is read-only for this task.

**Interfaces produced:** Export `contextTemplates` and `contextGroups` from catalog; `findTemplates(query, group?)`. Export `createContextDraft(templateId)`, `updateContextDraft(draft, patch)` (clears confirmation), `evaluateContextDraft(draft)`, `getContextFields(templateId)`. Define exported TypeScript types for template, number field, draft, layer, opening, drawing view/polygon, and evaluated result. Export all feature-facing domain APIs through `index.ts`. Record the precise interface in task report for the next implementer.

**Draft contract:** schema version 1, template ID, location, notes, numbers as number|null, material label, thickness mm, named edge contexts, layer list, opening list, confirmation flag. Samples clearly distinguished from measured values; drafts start unconfirmed. Edges record actual named sides with unknown/wall/exposed/joined options. Layers have stable IDs, name, height, four independent offsets from the shaft, and flat/chamfer profile and chamfer size. Openings have stable IDs, name, assigned kitchen wing, x/y/width/height; do not scale with the worktop. Store all UI choices in the draft, not transient unpersisted controls.

**Model requirements and measurable fixtures:**

- TH01: separate total finished rise/run, riserCount/treadCount, width; compute h/d/slope/Blondel and plan/elevation. TH03: independent two flights, explicit landing dimensions, left/right turn. Validate transition fit without silently equalizing widths. Fabrication may be gated until panel build-up is specified; state scope precisely.
- TC01: a straight set with explicit count, width, depth per tread, total rise. TC04: U-shaped entrance steps, independent left/right returns and visible front, layer outlines without overlap, distinguish platform from the stair treads. Do not treat a U as a single rectangle. Gate any fabrication data not fully represented.
- CN02: rectangle with four independent border widths and joint gap. Front/back full-length strips, left/right between strips, rectangular core; no overlapping pieces. Explicit common-border suggestion uses the short side and 16%, `(1 - 1/phi)/2`, 23%. A 120x90 rectangle with four 17.25 borders and zero gap yields core 85.5x55.5. No early rounding. Applying ratio must be an explicit draft edit.
- CO02 and CO03: rectangular finished outside faces with height and front width/return depth; CO03 has exactly three exposed faces, no rear piece. Offer explicit mitered outer-face construction for these models if generating pieces; label it. Width 40, depth 50, height 280 gives two 40x280 and two 50x280 faces for CO02 and one 40x280 plus two 50x280 faces for CO03. Account for selected per-face hidden edges by preventing contradictory confirmation rather than inventing measurements.
- CC02/CC03: one/two initial layers and add/remove/reorder list. Four offsets per layer. A 40x50 shaft with left/right 6, front/back 4 produces 52x58; change shaft to 45x55 -> 57x63, keep heights and profile dimensions fixed. Show plan and front section and flat/chamfer selection per layer. Scope fabrication honestly where shoulders/joints are unspecified.
- CH01/CH05: measured length, height and depth; flat/chamfer face section. Chamfer cannot consume more than height/depth. Profile choice remains distinct from length; thickness carried on output. Produce a rectangular stock blank with actual section/edge instructions, not a false flat polygon representing the chamfered section as the top face.
- BE01/BE02: one/two rectangular wings with L orientation and independent widths/depths. For L, primary wing occupies the full outer length, return starts after primary depth, so 240x60 + outer return 180x60 has area 21600 cm2 (14400+7200). Rectangle cutouts stay at measured coordinates on their assigned wing, must lie strictly within wing and not overlap other cutouts. Display cutouts in drawing and carry full marking instructions. Explain lengths/datum and butt joint on the picture.
- MT02: finished W/H, row/column counts and joint gap; equal tiles occupy exact remaining area without including joints. W=200,H=100,columns=2,rows=2,gap=1 gives four 99.5x49.5 pieces.
- MT05: inner door opening W/H, independent jamb/head widths, optional measured threshold; head covers full outer width, jambs stop below head, no overlap. Explicit flush frontal frame only; returns/anchors not inferred.

- [x] Write failing domain tests first and run `npm test -- src/features/contextLibrary/__tests__/domain.test.ts`. Assert literal numerical fixtures above, invalid finite/count inputs, unknown template, unsupported entry never returning pieces, preserved offsets/openings, and confirmation invalidation. Confirm RED is a missing behavior, not an unrelated runner failure.
- [x] Implement catalogue from the approved rows (one-time code generation is acceptable), field schemas and pure family models. Keep files focused. Use existing `StoneCutPiece` / `Point2D` shape by type import.
- [x] Implement `createContextDraft` / `updateContextDraft`. Model results must expose `validation`, `views`, `metrics`, `pieces`, `fabricationReady`, `scopeNote`; unsupported entries have explicit readiness and zero pieces.
- [x] Verify exact fixtures plus focused tests GREEN; run existing full suite and `npx tsc -b` once. Self-review finite output, IDs, orientation, dimension labels, and truthful cut scope. Commit only Task 1 source/tests with `feat: add whole-house context catalogue and parametric models`.
- [x] Write report with exported API contract, readiness by model, RED/GREEN commands and results, and commit. Task reviewer checks this diff before Task 2.

## Task 2: Whole-house UI, persistence and project integration

**Files:** Create `ContextLibrary.tsx`, `ContextDrawing.tsx`, `ContextFields.tsx`, `contextStorage.ts`, feature CSS if useful, and `__tests__/storage.test.ts` under feature directory. Modify `src/App.tsx`, `src/types/stone.ts`, and `src/db/stoneDb.ts` only where integration requires it. Adjust only the grouping identity in `src/engine/math/slabNesting.ts` with a regression for different material labels at the same color/thickness; the existing grouping otherwise mixes the library's independently named materials. Domain APIs from Task 1 are authoritative.

**Interfaces:** `ContextLibrary` receives current project ID, saved work items, an optional item to restore and a callback after save. Persist work items with category `boi_canh_mau` and `inputMeasurements.contextDraft` plus schema version. Re-evaluate on restore/confirm; never trust a stale serialized generatedCutList. `contextStorage` exports pure draft-to-record/record-to-draft helpers and async save using the existing Dexie store.

- [x] First write storage regression tests. Example: confirm CN02 -> five pieces; edit border -> confirmation false and record pieces empty; reopen a draft -> 17.25 remains 17.25; unsupported TC15 stays saved but yields zero pieces. Tampered schema/unknown template/malformed nested layers/openings must not crash and must not reach project cuts. Verify RED before implementation.
- [x] Add searchable gallery with all eight groups and counts, accent-insensitive search, and visible `Có bản vẽ` / `Hướng dẫn đo` / fabrication availability. Guide-first unsupported cards show their actual measurement and adaptation text. No generic drawing falsely labeled as one of the unsupported shapes. Allow saving notes/measurement context for unsupported cases.
- [x] Build accessible controlled numeric fields (empty stays empty) and measured-location/material/thickness/edge controls. Add layer add/remove/move and profile choice, kitchen opening controls, and model options. Place units next to labels; sample values flagged before confirmation.
- [x] Render returned geometry with SVG shared scale and readable labels/dimensions; never stretch x and y independently. Separate plan/elevation/section views. Show actual preliminary-piece quantities and finished dimensions from the same model. Dimensions must remain distinguishable on a phone.
- [x] For CN02 provide three short-side ratio suggestion cards, display proposed border/core first, explicit Apply, lock width vs follow ratio option, and undo. Changes to measurements/material/layers/options clear confirmation. No auto apply from choosing a different suggestion card or selecting a template.
- [x] Save drafts without requiring valid geometry. Confirm only a valid fabricationReady result after location/material and measurements are acknowledged. Persist snapshots as work items; repeated save updates existing ID rather than appending duplicates. Returning to an item shows status, exact measurements, chosen layers and openings. New template creates a fresh unsaved draft and does not overwrite another saved template without an explicit action.
- [x] Add a `Thư viện cả căn nhà` navigation tab, reachable by default. Integrate restore from project modal and reload project items after save; guard asynchronous project switching. Disable legacy header canvas-image export on library tab so it cannot export an unrelated stale canvas. Include confirmed library pieces in existing grouped and nesting flows; drafts/invalid/imported stale pieces excluded by validated normalization.
- [x] Preserve dirty edits by prompt before replacing a draft or changing project/tab, or persistent session drafts keyed by project; never leak one project's draft into another. On JSON import, library items are restored as unconfirmed drafts with regenerated empty cut lists, requiring confirmation in the current installation. Legacy imports stay compatible.
- [x] Verify storage tests GREEN, all tests, build and lint. Commit Task 2 with `feat: integrate measured context library with project workflow`. Write report with practical manual steps and any remaining scope limits.

## Task 3: End-to-end verification, review and handover

**Files:** Update plan checkboxes and write `docs/2026-10-17-context-library-delivery.md` with actual readiness matrix, verification and use instructions.

- [x] Review Task 2 and fix concrete findings with regression coverage; do not let stale cuts survive edits or import.
- [x] Run app in browser. Create a disposable house project, search across all groups, edit CN02 120/90/17.25, apply+undo ratio, save/reopen, verify a CO03 has no rear face, change a CC layer without changing shaft, add a BE opening, save unsupported TC15 as draft, and switch projects without cross-contamination. Delete only the test project created during verification when done.
- [x] Verify narrow viewport or layout sizing via screenshot. Observe no invalid SVG coordinates, overlapping controls or error output.
- [x] Request independent whole-branch review against baseline 49f1f2b; fix actionable defects and record evidence. Re-run only affected checks unless a broad concern justifies a full repeat.
- [x] Run final `npm test`, `npm run build`, `npm run lint` on final code; report any pre-existing lint warnings separately. Update delivery note with factual supported vs guide-only counts and deferred phase 2/3 features.
- [x] Keep the completed feature branch local for review; no push/merge. Final response in Vietnamese links delivery note and states how to open the library, test results and real limitations.
