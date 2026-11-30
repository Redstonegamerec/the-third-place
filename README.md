# The Third Place

The specialty coffee and workroom website for Dehradun. The Python builder generates static pages in `dist/`. The Node development server serves those pages with their original URLs and a branded HTTP 404.

## Local setup

Use Python 3.10+ and Node.js 20+. From the project directory:

```sh
npm run build
npm run dev
```

Open http://127.0.0.1:4173/menu/. With both Supabase environment variables unset, the menu shows the labeled sample catalog. The district address, opening hours, phone, email, directions URL and booking policy belong in `config.json`. Rebuild after changing that configuration.

## Supabase preview

1. Use a Supabase project separate from production. Apply `supabase/migrations/20261130104008_the_third_place_menu.sql` with the Supabase CLI or Dashboard SQL Editor. The migration runs in one transaction.
2. Create the owner's account in Supabase Auth. In the SQL Editor, add the owner's existing Auth user UUID to `public.menu_owners (user_id)`. Manage owner membership through the Dashboard. Public visitors and ordinary authenticated users have no write access.
3. Add categories and menu items in the Dashboard. Store prices in integer paise, so ₹180 is 18000. Set the order starting at zero and publish a category for its published items to be visible. Use nullable item pricing for items sold in sizes and add published variants with their own price and availability. Choose a signature item by setting its `featured` flag. At most one item can be featured.
4. Upload approved compressed photographs to the private `menu-photos` bucket. Use a simple filename such as `flat-white.webp` and enter that filename and descriptive alt text on the item. The public menu requests a 10-minute signed URL for a published image. Previously issued links remain valid until expiry.
5. Export the two variables in `.env.example` before building. Use the Supabase API origin and a publishable or legacy anon key. The build embeds these public values in the browser. Keep service-role and secret keys out of this project.

At `/owner/`, sign in with the allow-listed owner's credentials. Edit the price or sort order, clear Available to mark the item sold out, and set Published before saving. Save writes immediately to the database. Refresh `/menu/` in a separate signed-out browser to see the published change. Category, catalog creation and image placement are managed in the Dashboard. Editor sessions live in memory and end on reload. Create preview test records in the preview project only.

## Booking and deployment

Desk bookings are device-local in the current demo. If the café confirms walk-ins, set the booking mode to `walk-ins` and provide its directions URL in `config.json`. The public booking call to action then becomes a directions link. Real reservations need server-side inventory with transactional conflict prevention after the café confirms its booking policy and seat capacity.

Import this private repository into Vercel. The project configuration uses `npm run build` and serves `dist/`. Set both Supabase variables in the Preview environment to the separate preview project and deploy the preview branch. The live menu reads from Supabase on load. Use a separate Production environment and wait for approval of the catalog, pricing, photos, business details and seating policy before binding the public domain.

The [QA record](QA.md) documents the browser and database checks. Photo credits are in [PHOTO.md](PHOTO.md).
