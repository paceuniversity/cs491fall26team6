# Review — Actionable disaster context panel (NGO page)

Verdict: APPROVED

## Scope reviewed
Diff `git diff khaing...HEAD` (commit 5a15b31). Two files changed:
`src/components/AddShiftButton.jsx` and `src/components/ngo.jsx`. No CSS change
was needed (step 3 was optional). Recorded verification in the commit message:
`npm run lint` clean (exit 0), `npm run build` exit 0 with only the pre-existing
>500 kB chunk-size warning. Not re-run.

## Requirement checks

1. **Two action buttons in the panel open the right existing flows.** Confirmed
   (`ngo.jsx:231-242`). Inside the existing `Alert`, after the `<dl>`:
   - "Set up volunteer shift" — `Button as={Link}` to `/ngo/shifts/new?...`,
     reusing the existing route and `AddShiftPage`.
   - "Create supply request" — `Button onClick={startSupplyRequestForDisaster}`
     which calls the existing `openRequest()` then prefills the name, reusing the
     existing in-page request form and its `submitRequest` path.

2. **Prefill lands in a real field where one exists, else folds into existing text.**
   - Shift flow has real `title` and `location` fields (`shiftForm.js`,
     `AddShiftPage`). `buildDisasterPrefill` (`ngo.jsx:25-35`) sets `shiftLocation`
     from coordinates (`"<lat4>, <lng4>"`) when both are numbers, else `country`,
     clamped to 200; `shiftTitle` folds the disaster name into
     `"Disaster response: <title>"` (fallback `"Disaster response"`), clamped to 120.
     `AddShiftPage` now seeds `title`/`location` from query params
     (`AddShiftButton.jsx:42-43`). Field `maxLength` (120/200) matches the clamps.
   - Category param uses `"Community Public Service"`, a valid `SHIFT_CATEGORIES`
     entry (`shiftForm.js:2`), so it survives the existing
     `SHIFT_CATEGORIES.includes(params.get("type"))` seed guard.
   - Supply flow has no location field, so the disaster name+country is folded into
     the existing `name` field: `"Supplies for <title or 'disaster'> (<country>)"`,
     clamped to 120. `createSupplyRequest` validates `name.trim().length > 120`;
     a 120-char slice can only shrink under `trim()`, so the guard never trips.
   - No new Firestore fields; schema unchanged.

3. **Verified-org gating unchanged and not bypassed.** Both buttons are wrapped in a
   single `VerifiedOrganizationOnly` (`ngo.jsx:231`), the same component already
   gating the "New request" button; non-verified users see the same notice instead
   of the buttons. `AddShiftPage`'s own `useShiftPermission`/`allowed` gate is
   untouched, so a non-verified user who navigates to the prefilled URL directly
   still sees "Only verified NGOs and administrators can add shifts."

4. **Dismissible panel and direct-/ngo behavior intact.** The `Alert` keeps
   `dismissible` and its `onClose`. `disasterContext` still comes only from
   `useLocation().state?.disaster`; `disasterPrefill` is computed only when context
   exists (`ngo.jsx:64`), and the panel render is still guarded by
   `disasterContext && showDisasterContext`. A direct `/ngo` visit renders no panel.

5. **No new network fetches or mock data.** `buildDisasterPrefill` is pure;
   `startSupplyRequestForDisaster` only calls existing state setters. The disaster
   still comes from router state. No new fetches.

6. **Bootstrap/React-Bootstrap kept.** New UI uses react-bootstrap `Button` and
   Bootstrap utility classes (`d-flex flex-wrap gap-2 mt-3`). No migration.

7. **Routes unchanged.** `/ngo`, `/ngo/shifts/new`, `/map` untouched; the shift
   button navigates to the existing `/ngo/shifts/new` with query params only.

## Behavior notes verified
- `startSupplyRequestForDisaster` calls `openRequest()` (clears `editingRequestId`,
  resets fields, opens form) then overrides `requestName`; both are state updates in
  one handler, so the prefilled name wins and the request is created (not edited).
- Router state shape from `DisasterMap.jsx:234` (title, country, alertLevel,
  eventDate, latitude, longitude) matches what `buildDisasterPrefill` reads; missing
  fields degrade gracefully via the typeof guards.

## Findings
None.
