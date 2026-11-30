"""Render the café's static pages. Run after editing copy or contact details."""
from html import escape
from pathlib import Path
import json
import os
import base64
from urllib.parse import urlsplit
from datetime import date

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
config = json.loads((ROOT / "config.json").read_text())
cafe_name = escape(config["name"])
booking = config["booking"]
walk_ins = booking["mode"] == "walk-ins"
if booking["mode"] not in ("demo", "walk-ins"):
    raise ValueError("Booking mode must be demo or walk-ins.")
supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
supabase_key = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
if bool(supabase_url) != bool(supabase_key):
    raise ValueError("Set both Supabase variables or leave both blank for the demo.")
if supabase_url:
    url = urlsplit(supabase_url)
    if (not url.hostname or url.username or url.password or url.path or url.query or url.fragment
            or (url.scheme != "https" and (url.scheme != "http" or url.hostname not in ("localhost", "127.0.0.1")))):
        raise ValueError("Use the Supabase API origin.")
    if not supabase_key.startswith("sb_publishable_"):
        try:
            payload = supabase_key.split(".")[1]
            role = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))["role"]
        except (IndexError, KeyError, ValueError):
            role = None
        if role != "anon":
            raise ValueError("Use a publishable or legacy anon key.")
connected = bool(supabase_url)
preview = os.environ.get("VERCEL_ENV") == "preview"
def script_data(id, value):
    safe_json = json.dumps(value).replace("<", chr(92) + "u003c")
    return f'<script id="{id}" type="application/json">{safe_json}</script>'
menu_settings = script_data("menu-settings", {"url": supabase_url, "key": supabase_key, "preview": preview})
items = {
    "Coffee": [
        ("House flat white", "A double espresso with a short pour of silky milk.", 180),
        ("Filter coffee", "A slow pour, served black in a warm cup.", 190),
        ("Espresso", "A small, concentrated double shot.", 130),
        ("Cortado", "Equal parts espresso and steamed milk in a small glass.", 160),
        ("Cappuccino", "Double espresso under a thick cap of milk foam.", 180),
        ("Long black", "Hot water topped with espresso to keep the crema intact.", 150)],
    "Cold coffee": [
        ("Jaggery iced latte", "Cold milk, espresso and a little dark jaggery.", 220),
        ("Cold brew", "Coffee steeped overnight, strained and poured over ice.", 200),
        ("Orange espresso tonic", "Tonic water, a double shot and a twist of orange peel.", 240),
        ("Iced mocha", "Espresso shaken with cocoa, milk and ice.", 230),
        ("Affogato", "A scoop of vanilla ice cream with a hot espresso to pour over it.", 250)],
    "Tea and coolers": [
        ("Ginger chai", "Black tea simmered with milk, crushed ginger and cardamom.", 110),
        ("Mint green tea", "Green tea and fresh mint, steeped together in a small pot.", 140),
        ("Rhododendron cooler", "A tart buransh squash stirred with lime and soda.", 170),
        ("Nimbu soda", "Fresh lime, soda, sugar and a pinch of black salt.", 130)],
    "Food": [
        ("Mushroom toast", "Garlic mushrooms and soft herbs on toasted sourdough.", 290),
        ("Green chutney melt", "Cheddar, coriander chutney and sliced tomato on the grill.", 260),
        ("Egg bhurji on toast", "Softly scrambled eggs with onion, green chilli and coriander.", 250),
        ("Aloo tikki sandwich", "A crisp potato patty with tamarind chutney and pickled onion.", 240),
        ("Pesto paneer sandwich", "Grilled paneer, basil pesto and slices of roast pepper.", 310),
        ("Tomato soup and toast", "Roasted tomato soup with a wedge of garlic toast for dipping.", 230)],
    "Bakery": [
        ("Cardamom bun", "A soft, twisted bun with cardamom butter and sugar.", 160),
        ("Banana walnut loaf", "A thick slice, lightly toasted and served with butter.", 170),
        ("Butter croissant", "A flaky crescent served warm with a spoonful of fruit preserve.", 190),
        ("Apple cinnamon galette", "A folded pastry filled with sliced apple and cinnamon.", 210),
        ("Chocolate walnut brownie", "A dark cocoa square with walnut pieces and a soft centre.", 180),
        ("Lemon poppy seed cake", "A slice of lemon loaf finished with a thin citrus glaze.", 175)]

}
nav = [("/", "Home"), ("/menu/", "Menu"), ("/workroom/", "The Workroom"), ("/visit/", "Visit")]
def link(url, label, style="button"):
    return f'<a class="{style}" href="{url}">{label}</a>'
directions_url = config["directionsUrl"]
if directions_url and urlsplit(directions_url).scheme != "https":
    raise ValueError("Use an HTTPS directions link.")
directions = link(escape(directions_url, quote=True), "Get directions") if directions_url else ""
book = (directions or link("/visit/", "Visit")) if walk_ins else link("/book/", "Book a desk")

def photo(name, alt, lazy=False):
    return f'<img src="/assets/{name}-960.webp" srcset="/assets/{name}-640.webp 640w, /assets/{name}-960.webp 960w, /assets/{name}-1440.webp 1440w" sizes="(min-width: 800px) 48vw, 100vw" width="960" height="641" alt="{alt}" '+('loading="lazy"' if lazy else 'fetchpriority="high"')+'>'
def row(item):
    name, desc, price = item
    return f'<li><div><h3>{name}</h3><p>{desc}</p></div><span class="price">₹{price}</span></li>'
def rows(entries):
    return '<ul class="rows">'+''.join(map(row, entries))+'</ul>'
def page(path, title, desc, body):
    links = ''.join(f'<a href="{url}"'+(' aria-current="page"' if path==url else '')+f'>{label}</a>' for url,label in nav)
    booking_nav = book if path != '/book/' or walk_ins else book.replace('<a ', '<a aria-current="page" ')
    logo = f'<a class="brand" href="/" aria-label="{cafe_name} home">{cafe_name}<span aria-hidden="true">.</span></a>'
    target = DIST / (path.strip('/')+'/index.html' if path.strip('/') else 'index.html')
    if path=="/404": target=DIST/"404.html"
    robots = '<meta name="robots" content="noindex">' if path == '/owner/' or preview or not connected else ''
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(f'''<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{robots}<title>{title} | {cafe_name}</title><meta name="description" content="{escape(desc)}"><link rel="icon" href="/assets/mark.svg"><link rel="stylesheet" href="/style.css"><script defer src="/site.js"></script></head><body><a class="skip" href="#main">Skip to content</a><header><div class="mast wrap">{logo}<button class="toggle" aria-controls="navigation" aria-expanded="false">Menu</button><nav id="navigation" aria-label="Main">{links}</nav>{booking_nav}</div></header><main id="main" class="wrap" tabindex="-1">{body}</main><footer><div class="wrap foot">{logo}<span>© <span data-year>{date.today().year}</span> {cafe_name}</span><a href="/visit/">Visit &amp; contact</a><a href="/privacy/">Privacy</a></div></footer></body></html>''')
hero = photo("cafe", "A cafetière and cups on a wooden table beside a leafy window")
home_picture = """<picture class="home-photo">
<source media="(max-width: 599px)" srcset="/assets/home-mobile-480.webp 480w, /assets/home-mobile-800.webp 800w" sizes="100vw" width="800" height="690">
<img src="/assets/home-wide-1440.webp" srcset="/assets/home-wide-800.webp 800w, /assets/home-wide-1440.webp 1440w" sizes="100vw" width="1440" height="684" alt="Daylight falls across wooden tables leading to the coffee counter at the back of the café." fetchpriority="high"></picture>"""
drink_name, drink_detail, drink_price = items["Coffee"][0]
demo_house_details = f'<span class="drink-price">₹{drink_price}</span>' if not connected else ''
house_rows = rows([items['Food'][0],items['Bakery'][0]]) if not connected else ''
shared = booking["seats"]["shared"]
quiet = booking["seats"]["quiet"]
workroom_action = (directions or link('/visit/', 'Visit')) if walk_ins else link('/book/?seat=shared', 'Book a shared seat')

page("/", "Specialty coffee & co-working in Dehradun", "Explore the coffee menu and find a quiet desk or shared table at The Third Place café concept in Dehradun.", f"""
<section class="home"><p class="location">{escape(config["city"])}</p><h1>Coffee <em>&amp;</em> workroom</h1>
<div class="home-meta"><p>{ 'Come for a coffee and take a seat.' if walk_ins else 'Come for a coffee or book a desk for the afternoon.' }</p>{link('/menu/', 'View menu','button outline')}</div>{home_picture}</section>
<section class="selection" aria-labelledby="counter-title">
<figure><img src="/assets/flat-white-960.webp" srcset="/assets/flat-white-480.webp 480w, /assets/flat-white-960.webp 960w, /assets/flat-white-1280.webp 1280w" sizes="(min-width: 800px) 53vw, 94vw" width="960" height="720" loading="lazy" decoding="async" alt="Milk poured from a steel pitcher makes a white spiral on espresso in a ceramic cup."></figure>
<div><p class="counter-label">At the counter</p><div class="featured-drink"><h2 id="counter-title">{drink_name}</h2>{demo_house_details}</div><p class="drink-detail">{drink_detail}</p>
{house_rows}{link('/menu/', 'View full menu','textlink')}</div></section>
<section class="work-note"><div><h2>A seat at the shared table</h2><p>Bring a laptop or a notebook. Conversation is welcome, with Wi-Fi and a power point at your seat.</p><p class="session-rate">{("Walk-in seating" if walk_ins else f'{booking["durationHours"]} hours · ₹{shared["price"]} per seat')}</p>
<div class="actions">{workroom_action}{link('/workroom/', 'Compare seats','textlink')}</div></div>
<figure><img src="/assets/shared-seat-880.webp" srcset="/assets/shared-seat-480.webp 480w, /assets/shared-seat-880.webp 880w" sizes="(max-width:799px) 90vw, 45vw" width="880" height="484" loading="lazy" alt="Chairs drawn up to a long wooden table in the workroom."></figure></section>""")
menu_links = []
menu_sections = []
for category, entries in items.items():
    anchor = category.lower().replace(" ", "-")
    menu_links.append(link("#" + anchor, category, "textlink"))
    menu_sections.append(f'<section class="category" id="{anchor}"><h2>{category}</h2>{rows(entries)}</section>')
signature = "" if connected else f"""<section class="menu-signature" aria-label="Featured drink">
<div class="signature-copy"><p class="signature-label">House selection</p>
<div class="signature-name"><h2>{drink_name}</h2><span class="price">₹{drink_price}</span></div>
<p>{drink_detail}</p></div>
<img src="/assets/flat-white-960.webp" srcset="/assets/flat-white-480.webp 480w, /assets/flat-white-960.webp 960w" sizes="(min-width: 800px) 31vw, 100vw" width="960" height="720" alt="Silky milk poured into a cup of espresso"></section>"""
categories = [] if connected else list(items)
category_select = ''.join(f'<option value="{name.lower().replace(" ", "-")}">{name}</option>' for name in categories)
menu_note = "Loading the published menu…" if connected else "Demo menu · Items and prices for preview"
page("/menu/", "Coffee, tea, food & bakery menu", "Browse coffee, tea, lunch and bakery options at The Third Place in Dehradun.",
     f'''<section class="pagehead menu-head"><h1>Menu</h1><p id="menu-note" role="status">{menu_note}</p></section>
     <div class="menu-layout">
     <div class="category-dock" {"hidden" if connected else ""}>
     <nav aria-label="Menu categories" class="index">{"" if connected else ''.join(menu_links)}</nav>
     <div class="category-mobile"><label for="menu-category">Category</label><select id="menu-category">{category_select}</select></div>
     </div>
     <div id="menu-content" class="menu-content">{signature}{"" if connected else ''.join(menu_sections)}</div></div>
     {menu_settings}<script type="module" src="/menu.js"></script>''')
page("/workroom/", "The Workroom seating & sessions", "Compare quiet desks and shared tables, two-hour sessions and booking inclusions.", f"""
<section class="pagehead"><h1>The workroom</h1></section><div class="room-layout"><figure>{photo('workroom','Chairs and communal wooden tables in the café')}</figure>
<section><h2>Find your seat</h2><p>{ "Seats are available on a walk-in basis." if walk_ins else f'Each {booking["durationHours"]}-hour session includes Wi-Fi, a power point and drinking water.' } Order coffee separately at the bar.</p>
<article><h3>{quiet["name"]} {"" if walk_ins else f'<span>₹{quiet["price"]}</span>'}</h3><p>Choose an individual desk for reading or focused work. Save calls for after your session.</p>{'' if walk_ins else link('/book/?seat=quiet','Book a quiet desk','textlink')}</article>
<article><h3>{shared["name"]} {"" if walk_ins else f'<span>₹{shared["price"]}</span>'}</h3><p>Choose one seat at a communal table to work alongside others. Quiet conversation is welcome.</p>{'' if walk_ins else link('/book/?seat=shared','Book a shared seat','textlink')}</article></section></div>""")
seat_options = ''.join(f'<option value="{escape(key)}">{escape(value["name"])} · ₹{value["price"]}</option>' for key, value in booking["seats"].items())
booking_page = f''' <section class="pagehead"><h1>Book a desk</h1><p>Device-local demo. Bookings are saved in this browser. No payment is taken and no real seat is reserved.</p></section><div class="bookgrid"><form id="booking" novalidate><h2>Choose a session</h2><label for="seat">Seat type</label><select id="seat"><option value="">Choose a seat</option>{seat_options}</select><label for="day">Date</label><input type="date" id="day"><label for="session">{booking["durationHours"]}-hour session (IST)</label><select id="session" disabled><option value="">Choose a seat and date first</option></select><p class="small">All times are in Asia/Kolkata.</p><button class="button">Review booking</button></form><aside class="receipt"><h2>Session summary</h2><div id="review"><p>Choose a seat, date and session to review your total.</p></div></aside></div><p id="notice" role="status" tabindex="-1"></p><section class="saved"><h2>Bookings on this device</h2><div id="saved"></div></section>{script_data("booking-settings", booking)}<script defer src="/booking.js"></script>'''
if walk_ins:
    booking_page = f'<section class="prose"><h1>Visit the workroom</h1><p>Seating is available on a walk-in basis.</p><div class="actions">{directions or link("/visit/", "Visit")}</div></section>'
page("/book/", "Workroom availability", "Check desk availability and the café seating policy.", booking_page)
details = []
for key,label in [('streetAddress','Address'),('openingHours','Opening hours'),('phone','Phone'),('email','Email')]:
    value=escape(config[key],quote=True)
    if value:
        prefix={'phone':'tel:','email':'mailto:'}.get(key)
        rendered=link(prefix+value,value,'textlink') if prefix else value
        details.append(f'<dt>{label}</dt><dd>{rendered}</dd>')
page("/visit/", "Visit & contact in Dehradun", "Location and visitor information for The Third Place café concept in Dehradun, Uttarakhand.", f'''<section class="visit"><div><h1>Visit</h1><h2>{escape(config["city"])}</h2><p class="lede">The Third Place is a café and workroom concept in Dehradun, India.</p><dl>{''.join(details)}</dl><div class="actions">{link('/menu/','View menu')}{directions or link('/workroom/','The Workroom','button outline')}</div></div><figure>{hero}</figure></section>''')
privacy_booking = '<h2>Workroom bookings</h2><p>The booking demo saves the seat, date and session in this browser’s IndexedDB. It collects no customer identity or payment details. Clear site data or cancel the reservation on the booking page to remove it.</p>' if not walk_ins else ''
privacy_menu = '<h2>Menu and owner access</h2><p>Supabase receives requests for published menu data and photographs. Owner sign-in sends credentials to Supabase Auth and holds the session in browser memory until sign-out or reload.</p>' if connected else ''
page("/privacy/", "Privacy and site data", "How the café site handles menu requests, owner access and booking data.", f'''<section class="prose"><h1>Privacy</h1>{privacy_booking}{privacy_menu}<h2>Site requests</h2><p>The hosting provider receives ordinary page and asset requests. This site includes no advertising trackers or analytics.</p></section>''')
page("/owner/", "Owner menu editor", "Sign in to manage the café menu.", f'''
<section class="pagehead"><h1>Menu editor</h1><p id="owner-status" role="status"></p></section>
<form id="owner-login" class="owner-form" hidden>
<label for="owner-email">Email</label><input id="owner-email" type="email" autocomplete="username" required>
<label for="owner-password">Password</label><input id="owner-password" type="password" autocomplete="current-password" required>
<button class="button">Sign in</button></form>
<section id="owner-editor" hidden aria-label="Menu items"><button id="owner-signout" type="button" class="button outline">Sign out</button>
<div id="owner-items"></div></section>{menu_settings}<script type="module" src="/owner.js"></script>''')
page("/404", "Page not found", "Return to the café homepage or explore the menu.", f'''<section class="prose"><p>404</p><h1>Page not found</h1><p>That address doesn’t lead to a page in the café.</p><div class="actions">{link('/','Back to home')}{link('/menu/','View menu','button outline')}</div></section>''')
