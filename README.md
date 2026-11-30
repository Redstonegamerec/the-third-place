# The Third Place

A specialty coffee and co-working café concept for Dehradun. The home, menu, workroom, booking, visit, privacy and error pages share a printed-menu visual design.

## Run locally

From this directory, run `npm run dev` and open http://127.0.0.1:4173. The server uses Node.js built-ins and needs no package installation. Use a current Node.js version. The delivered HTML is ready to serve.

## Change the site

- Edit menu items, page copy, header and footer in `build.py`. Edit the central visitor details in `config.json`, then run `python3 build.py`. Blank details are omitted. Add the café's verified street address, telephone, email and opening hours when available.
- Styles are in `dist/style.css`. Navigation is in `dist/site.js`. Session times, seat prices and booking logic are in `dist/booking.js`. When changing session terms, update the corresponding Workroom and Book a Desk copy in the builder.
- Serve `dist/` on a static host that supports a custom error document. Configure missing routes to serve `404.html` with status 404. The included Node server does this automatically.
- Menu prices, session times, inclusions and seat prices are proposed for the project. Demo session times are separate from café opening hours.

## Booking model

One quiet desk and one shared-table seat are available per demo time slot, per browser profile and origin. Asia/Kolkata determines session dates and start times. IndexedDB uses a unique seat/date/time key in a write transaction. Confirmation follows transaction completion. Cancelling removes the record. There is no backend, customer identity, payment or cross-device inventory.

## Submission

The pre-QA source archive and owner slide are in the submission directory next to this project. The critique and final test results are in `QA.md`. Photo credits are in `PHOTO.md`. To repeat the browser checks, start the server and run `node qa/check.cjs` in an environment with Playwright and Chromium installed. Set `CHROME_PATH` to use an installed Chrome binary.
