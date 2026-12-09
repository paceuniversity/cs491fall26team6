# Implementation Plan — Actionable disaster context panel (NGO page)

All paths below are under the worktree:
`/Users/khaingthesu/Developer/cs491fall26team6-clean/medrelay/.worktrees/khaing-disaster-actions/medrelay/`
Build/lint run from that `medrelay/` app directory (where `package.json` lives).

## Decisions (resolving the open points)

1. **What each flow actually stores (verified by reading the source):**
   - **Shift flow** (`shiftForm.js` `validateShiftForm` → `createVolunteerShift` in `shifts.jsx`): fields are
     `title` (≤120), `type` (category enum in `SHIFT_CATEGORIES`), `location` (meeting location text, ≤200), `description` (≤1000),
     `capacity`, `startTime`, `endTime`. **A real `location` text field exists**, plus `title`.
   - **Supply-request flow** (`createSupplyRequest` in `supplyRequestsStore.js`; in-page form state in `ngo.jsx`:
     `requestName`, `requestQuantity`, `requestUrgency`): Firestore fields are `name` (≤120), `quantity`, `urgency`, plus
     server-set `status`/`createdBy`/`createdAt`. **No location field exists.**

2. **Prefill policy (option a — prefill where a field exists, else fold into existing text):**
   - **Shift**: prefill the real `location` field with the disaster's location, and fold the disaster name into `title`.
     - `location` ← coordinates `"<lat4>, <lng4>"` when both are numbers, else the `country`, else empty. Clamp to 200 chars.
     - `title` ← `"Disaster response: <disaster.title>"` (fallback `"Disaster response"` when no title). Clamp to 120 chars.
   - **Supply request** (no location field): fold disaster name + country into the existing `name` text field:
     `name` ← `"Supplies for <disaster.title or 'disaster'> (<country>)"`, country segment omitted when country is empty.
     Clamp to 120 chars so `createSupplyRequest`'s own `name.trim().length > 120` validation never trips.
   - No new Firestore fields; no schema change.

3. **Shift action = navigate to the existing `/ngo/shifts/new` page carrying prefill via query params.**
   `AddShiftPage` already seeds its form from `useSearchParams()` (`?type=`). Extend it to also read `?title=` and `?location=`.
   This reuses the existing route and verified-org gating inside `AddShiftPage` (its `useShiftPermission` renders the
   "Only verified NGOs…" message for non-verified users) with zero gating changes. Router `state` is not used because
   `AddShiftPage` reads search params today; query params keep one mechanism.

4. **Supply action = open the existing in-page request form, prefilled.**
   The panel's "Create supply request" button calls the existing `openRequest()` with a prefilled name (via a small helper
   that sets name/quantity/urgency then opens the form), reusing the exact form and submit path already on the page.

5. **Placement / labels / gating of the two buttons.**
   Both buttons sit in a `<div className="d-flex flex-wrap gap-2 mt-3">` footer **inside** the existing `Alert` panel,
   below the `<dl>`. Both are wrapped in a single `<VerifiedOrganizationOnly>` (same component already gating "New request"),
   so non-verified users see the same verification notice instead of the buttons — gating is neither loosened nor duplicated
   per button. Labels: **"Set up volunteer shift"** (a React-Bootstrap `Button as={Link}` to the prefilled `/ngo/shifts/new` URL)
   and **"Create supply request"** (a `Button` with `onClick` to the prefill helper). Use `variant="primary"` / `variant="outline-primary"`
   consistent with existing NGO buttons.

## Steps

- [ ] 1. Extend `AddShiftPage` to seed `title` and `location` from query params.
      In the `useState` initializer for `form`, read `params.get("title")` and `params.get("location")` and use them as the
      initial `title` and `location` (fallback to `""`), keeping the existing `type` seeding unchanged. Do not alter validation,
      submit, or gating — `useShiftPermission`/`allowed` stay as-is.
      Files: `src/components/AddShiftButton.jsx`
      Verify: `npm run lint` passes and `npm run build` succeeds. Manual: visiting
      `/ngo/shifts/new?type=Delivery&title=Disaster%20response&location=10.0,20.0` pre-fills those three fields.

- [ ] 2. Add a prefill helper and the two action buttons inside the disaster context `Alert` in the NGO page.
      Add a module-scope helper (e.g. `buildDisasterPrefill(disaster)`) returning `{ shiftTitle, shiftLocation, supplyName }`
      computed per the prefill policy above (coordinate/country/clamp rules). Add an in-component handler
      `startSupplyRequestForDisaster()` that sets `requestName` to `supplyName`, resets `requestQuantity`/`requestUrgency`,
      clears `editingRequestId`, and opens the form (reuse `openRequest`'s open logic or call it then override the name).
      Inside the existing `Alert`, after the `<dl>`, render `<VerifiedOrganizationOnly>` containing a flex footer with:
      a `Button as={Link}` to `/ngo/shifts/new?type=Community%20Public%20Service&title=<enc>&location=<enc>`
      (use `encodeURIComponent`; pick a `SHIFT_CATEGORIES` default such as "Community Public Service") labeled
      "Set up volunteer shift", and a `Button` labeled "Create supply request" whose `onClick` calls
      `startSupplyRequestForDisaster()`. Import `Link` from `react-router-dom` and `SHIFT_CATEGORIES` from `./shiftForm`.
      Keep the panel dismissible and all existing panel display intact.
      Files: `src/components/ngo.jsx`
      Verify: `npm run lint` passes; `npm run build` succeeds. Manual: arrive at `/ngo` from the map "View details" — panel
      shows the disaster plus both buttons (verified user); "Create supply request" opens the request form with name
      prefilled; "Set up volunteer shift" opens `/ngo/shifts/new` with title/location prefilled. A direct `/ngo` visit shows
      no panel. A non-verified user sees the verification notice in place of the buttons.

- [ ] 3. Add minimal styling for the in-panel action footer (only if existing spacing is insufficient).
      If the Bootstrap utility classes (`d-flex flex-wrap gap-2 mt-3`) already space the buttons acceptably within
      `.ngo_disaster_context`, add nothing. Otherwise add a small rule scoped to `.ngo_disaster_context` for the action
      footer, consistent with the existing `#root .ngo_disaster_context` block.
      Files: `src/components/ngo.css` (only if needed)
      Verify: `npm run build` succeeds; buttons render inside the panel without layout breakage.

- [ ] 4. Full verification.
      Files: none.
      Verify: from `.worktrees/khaing-disaster-actions/medrelay/`, run `npm run lint` (passes clean) and `npm run build`
      (exits 0; only the pre-existing >500 kB chunk-size warning, which is not an error). Confirm no new network fetches
      were added (the disaster comes only from `useLocation().state`) and no new Firestore fields were introduced.

## Digest

### `src/components/AddShiftButton.jsx`
- **Block to change:** `AddShiftPage()` — the `form` state initializer:
  ```js
  const [form, setForm] = useState(() => ({ title: "", type: SHIFT_CATEGORIES.includes(params.get("type")) ? params.get("type") : "",
      location: "", description: "", capacity: "1", startTime: "", endTime: "" }));
  ```
  Change `title: ""` → `title: params.get("title") || ""` and `location: ""` → `location: params.get("location") || ""`.
  `params` (`useSearchParams`) and `SHIFT_CATEGORIES` import are already present. Validation (`validateShiftForm`),
  submit, and `useShiftPermission` gating stay unchanged.
- **Test covering it:** no unit test for this component (`shiftForm.test.js` tests `validateShiftForm` only, which is unchanged).
  Covered by `npm run lint` + `npm run build` + the manual URL check in step 1.

### `src/components/ngo.jsx`
- **Blocks to change:**
  - Imports: add `Link` from `react-router-dom` (currently only `useLocation` is imported from it) and
    `import { SHIFT_CATEGORIES } from "./shiftForm";`.
  - Add module-scope `buildDisasterPrefill(disaster)` helper (near `subscribeToMotionPreference`).
  - Inside `Ngo()`: add `startSupplyRequestForDisaster()` that prefills `requestName` and opens the form
    (reuses existing `openRequest`, `setRequestName`, `setShowRequest`, `editingRequestId` state).
  - JSX: the existing panel
    ```jsx
    {disasterContext && showDisasterContext && (
      <Alert variant="info" dismissible onClose={...} className="ngo_disaster_context" ...>
        <Alert.Heading ...>{disasterContext.title || "Disaster details"}</Alert.Heading>
        <dl className="ngo_disaster_context_details"> ... </dl>
      </Alert>
    )}
    ```
    gains, after the `<dl>`, a `<VerifiedOrganizationOnly>` block with the two `react-bootstrap` `Button`s
    (one `as={Link} to={...}`). `VerifiedOrganizationOnly` is already imported.
- **State/functions reused (already present):** `requestName`, `requestQuantity`, `requestUrgency`, `editingRequestId`,
  `showRequest`, `openRequest`, `submitting`, `VerifiedOrganizationOnly`.
- **Test covering it:** no component test for `ngo.jsx`. Covered by `npm run lint` + `npm run build` + manual flows in step 2.

### `src/components/ngo.css`
- **Block to change:** optional small addition near `#root .ngo_disaster_context { ... }` (line ~501) for the action footer,
  only if Bootstrap utilities are insufficient.
- **Test covering it:** visual only; `npm run build` must still succeed.

### Verified today (baseline, from `.worktrees/khaing-disaster-actions/medrelay/`)
- `npm run lint` → passes clean (no output, exit 0).
- `npm run build` → succeeds, exit 0; only a pre-existing chunk-size >500 kB warning (not an error).
- `shiftForm.test.js` and `transportShifts.test.js` exist but there is **no configured test runner script** in `package.json`
  (`scripts` are `dev`, `build`, `lint`, `preview`). The task's stated verification is `npm run build` + `npm run lint`; those
  are the authoritative gates. Do not add a test runner.
