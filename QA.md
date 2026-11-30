# College submission QA

The baseline is preserved in `submission/first-working-version.zip` beside the source folder. It includes the runnable server, generated pages and original photographs, before the first browser pass and final font integration.

## Critique log

| Reproduction | Observed in the first version | Fix | Retest in Chrome |
| --- | --- | --- | --- |
| Submit an empty booking form and inspect the fields. | The message appeared, but no control exposed its invalid state. | Mark missing active fields with aria-invalid, associate the message and focus the first invalid control. | Missing fields now expose their invalid state. |
| Follow Book a desk and inspect the main navigation. | The booking link had no current-page state. | Mark the booking link current and underline its label. | Booking exposes aria-current on its navigation link. |
| Review a booking and return to the seat selector with the keyboard. | Review provided only a confirmation button. Returning to the fields required backtracking. | Add Edit selection, clear the stale review and focus Seat type. | Pressing Enter on Edit selection cleared the review and focused Seat type. |
| Open booking before selecting a seat or date. | The session selector accepted focus even though its only option was an instruction. | Disable the selector until the prerequisites are present. | The initial selector is disabled and enables for a valid combination. |
| Enter a past date and request a review. | The generic missing-fields message did not explain the date problem. | Validate the date first and explain how to correct it. | A past date now produces a date-specific message. |

## Acceptance checks

Tested in headless desktop Chrome against the included local HTTP server. The browser used the America/Los_Angeles time zone during booking tests to exercise the Asia/Kolkata conversion.

- Measured document width on all seven pages at 320, 375, 390, 768 and 1440 CSS pixels. All 35 combinations fit. Repeated with expanded mobile navigation on all seven pages at the four narrow widths, and with a booking validation error at all five widths. Also tested the error and open menu together at the four mobile widths.
- Followed every anchor on every page, including the wordmarks, primary actions, navigation, footer, menu sections and 404 recovery links. Verified both workroom seat choices carried through to booking.
- Reviewed and confirmed a booking. A second tab with the same selection already in review was rejected. The booking survived refresh, its session was disabled, cancellation freed the slot and removal survived another refresh.
- Advanced a simulated clock across the session start between review and confirmation. The past session was rejected. Injected a storage write failure and observed the error and empty saved-bookings list.
- Checked first-tab skip navigation, Enter activation, focus transfer, mobile menu expanded state and Escape closure with focus restored. Inspected mobile and desktop home screenshots.
- Checked unique titles and descriptions, local asset responses and browser errors. The local missing URL returned HTTP 404 with the branded page. The expected missing-document response is excluded from the console-error count.

No physical-device, Safari, Firefox or screen-reader run was performed. Hosted response status is separate from the local-server checks above.

## Expanded menu and motion

Verified 27 menu items across five linked sections in Chrome. The menu heading used its entrance animation with standard motion enabled and had no animation under the reduced-motion setting. Following the Bakery link reached its section and triggered the section entrance with motion enabled. The full layout, navigation and booking checks passed again.

## Contemporary redesign

Inspected the previous home, menu, workroom, booking, visit, privacy and missing-page views in Chrome at 1440 × 900 and 375 × 812 before changing the source. Matching before and after homepage captures are in the submission/redesign folder beside the source.

The repeated split hero, dominant italic headings and recurring printed-menu labels and rules were the main visual issues. The new home uses a wide seating photograph below the headline. Its mobile image is a separately encoded portrait crop. Other pages use a category index, a seating comparison or a booking summary according to the visitor's task.

Repeated the full acceptance suite at 320, 375, 390, 768 and 1440 pixels. All routes fit, including mobile navigation and form-error states. Verified first-screen access to both primary tasks, desktop and mobile image selection, separation of dish names and prices, the favicon response and reduced-motion behaviour. Tested each link and the complete booking lifecycle, including duplicate rejection, expired sessions, storage failure, refresh and cancellation. Local HTTP 404, page titles, asset requests and console checks passed.

## Homepage refinement

Compared full-page before and after screenshots at 390 × 844 and 1440 × 900. The wordmark, menu action, booking action and photograph start fit the mobile viewport. Coffee and shared-seat photographs use separately compressed crops; the shared-seat action opens booking with that seat selected.

Repeated the seven-page Chrome suite at five widths including 320px. It found no horizontal overflow, missing assets or unexpected browser errors. Checked touch-emulated menu opening and closing, keyboard navigation and Escape, and a category jump with the sticky mobile index. Verified logo, footer and primary links, seven distinct titles and descriptions, favicon, privacy text, current year and a branded HTTP 404 on the local server. Confirmed a reservation, checked duplicate rejection across tabs, refreshed and cancelled. Storage-failure and past-session checks also passed. No telephone or email is configured, so there was no contact link to launch. These tests used local Chrome, including touch emulation, rather than physical devices.

## Room, counter and shared table

Compared full-page homepage captures at 390 × 844 and 1440 × 900. Seven 50px wheel inputs followed by a 900px input moved the hero scale from 1.035 through 1.01704 (mobile) or 1.02264 (desktop) to 1. The featured drink stayed fully opaque. The desk wipe finished, then stayed finished on leaving and re-entering the section. Reduced-motion emulation showed scale 1, an unclipped desk and instant anchor scrolling.

The Chrome acceptance suite passed all 35 page/viewport combinations, including every page at 320px, mobile menu taps, Escape, keyboard navigation, menu category links, form errors, booking review and confirmation, duplicate rejection, persistence, cancellation, expired sessions and storage failures. No unexpected console errors or failed assets were observed. Fast/slow scroll and mobile input were emulated, with no physical phone, trackpad or Safari testing.

## Launch menu and database

Chrome passed 40 page-and-width combinations across 320, 375, 390, 768 and 1440 CSS pixels, with no horizontal overflow. Checked fast category switching, browser Back, sticky selector clearance, keyboard navigation, touch-emulated mobile navigation, reduced motion and the device-local booking lifecycle. Captured the menu at 390 and 1440 pixels.

Ran the migration in an isolated PostgreSQL runtime using Supabase-shaped Auth and Storage tables. An owner changed an item's price and order and marked it sold out in the editor. A separate signed-out browser displayed the updated price and sold-out state. Verified long names, missing photos, size prices, variant availability and draft visibility. The anonymous API update was denied. Database checks also denied non-owner writes and hid draft categories, items, variants and photos. Publishing a draft in the editor made it visible after the guest refreshed.

This integration test used a local HTTP adapter over PostgreSQL. Hosted Supabase Auth, PostgREST, Storage and the Vercel deployment still need account access and live verification.

## Hosted preview

Applied the menu migration to the previously empty Supabase project assigned to Preview and loaded the 27 sample menu items. The Vercel `preview` branch uses that project's URL and publishable key. The browser rendered all 27 hosted rows and labeled them as demo content. A temporary SQL update marked Cortado sold out. The customer page reflected the change after refresh, and its label cleared after availability was restored.

Hosted SQL tests verified that public and non-owner roles cannot see a draft or change menu prices. The owner sign-in form is available. Live owner login and editor writes still need an allow-listed Supabase Auth user. The owner lookup table is intentionally staff-managed and has no client data grants or RLS policies.
