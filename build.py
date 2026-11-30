"""Render the café's static pages. Run after editing copy or contact details."""
from html import escape
from pathlib import Path
import json
from datetime import date

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
config = json.loads((ROOT / "config.json").read_text())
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
book = link("/book/", "Book a desk")
def photo(name, alt, lazy=False):
    return f'<img src="/assets/{name}-960.webp" srcset="/assets/{name}-640.webp 640w, /assets/{name}-960.webp 960w, /assets/{name}-1440.webp 1440w" sizes="(min-width: 800px) 48vw, 100vw" width="960" height="641" alt="{alt}" '+('loading="lazy"' if lazy else 'fetchpriority="high"')+'>'
def row(item):
    name, desc, price = item
    return f'<li><div><h3>{name}</h3><p>{desc}</p></div><span class="price">₹{price}</span></li>'
def rows(entries):
    return '<ul class="rows">'+''.join(map(row, entries))+'</ul>'
def page(path, title, desc, body):
    links = ''.join(f'<a href="{url}"'+(' aria-current="page"' if path==url else '')+f'>{label}</a>' for url,label in nav)
    booking_nav = book if path != '/book/' else book.replace('<a ', '<a aria-current="page" ')
    logo = '<a class="brand" href="/" aria-label="The Third Place home"><span class="monogram" aria-hidden="true">T<i>p</i></span><span>The Third Place</span></a>'
    target = DIST / (path.strip('/')+'/index.html' if path.strip('/') else 'index.html')
    if path=="/404": target=DIST/"404.html"
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(f'''<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | The Third Place</title><meta name="description" content="{escape(desc)}"><link rel="icon" href="/assets/mark.svg"><link rel="stylesheet" href="/style.css"><script defer src="/site.js"></script></head><body><a class="skip" href="#main">Skip to content</a><header><div class="mast wrap">{logo}<button class="toggle" aria-controls="navigation" aria-expanded="false">Navigation <span aria-hidden="true">☰</span></button><nav id="navigation" aria-label="Main">{links}{booking_nav}</nav></div></header><main id="main" class="wrap" tabindex="-1">{body}</main><footer><div class="wrap foot">{logo}<span>© <span data-year>{date.today().year}</span> The Third Place</span><a href="/visit/">Visit &amp; contact</a><a href="/privacy/">Privacy</a></div></footer></body></html>''')
hero = photo("cafe", "A cafetière and cups on a wooden table beside a leafy window")
workphoto = photo("workroom", "Tables and seating in a café workroom", True)
page("/", "Specialty coffee & co-working in Dehradun", "Explore the coffee menu and find a quiet desk or shared table at The Third Place café concept in Dehradun.", f'''
<section class="hero"><div class="intro"><p class="eyebrow"><b></b> Dehradun, Uttarakhand</p><h1>The Third<br><em>Place.</em></h1><p class="lede">A specialty coffee bar and workroom in Dehradun. Come for a cup, settle in for the afternoon.</p><div class="actions">{link('/menu/', 'View the menu')}{link('/book/', 'Book a desk','button outline')}</div></div><figure>{hero}<figcaption><span>The window table</span><i>Interior study</i></figcaption></figure></section>
<section class="split favourites"><div><p class="eyebrow"><b></b> From the counter</p><h2>House <em>favourites.</em></h2>{link('/menu/', 'Explore the full menu','textlink')}</div>{rows([items['Coffee'][0],items['Food'][0],items['Bakery'][0]])}</section>
<section class="roompromo"><figure>{workphoto}</figure><div><p class="eyebrow"><b></b> Co-working</p><h2>The <em>Workroom.</em></h2><p>A quiet desk for a chapter or a shared table for a conversation. Find a seat for your next two hours.</p>{link('/workroom/', 'Explore the workroom','textlink')}</div></section>''')
menu_links = []
menu_sections = []
for category, entries in items.items():
    anchor = category.lower().replace(" ", "-")
    menu_links.append(link("#" + anchor, category, "textlink"))
    menu_sections.append(f'<section class="category" id="{anchor}"><h2>{category}</h2>{rows(entries)}</section>')
page("/menu/", "Coffee, tea, food & bakery menu",
     "Browse hot and cold coffees, tea, coolers, sandwiches and bakery items with rupee prices.",
     f'''<section class="pagehead"><p class="eyebrow"><b></b> Coffee bar & bakery</p><h1>The <em>menu.</em></h1>
     <p>Start with a cortado and a cardamom bun, or stay for mushroom toast and a tall glass of buransh soda.</p></section>
     <div class="menu-layout"><nav aria-label="Menu categories" class="index">{''.join(menu_links)}</nav>
     <div>{''.join(menu_sections)}</div></div>''')
page("/workroom/", "The Workroom seating & sessions", "Compare quiet desks and shared tables, two-hour sessions and booking inclusions.", f'''<section class="hero innerhero"><div><p class="eyebrow"><b></b> Co-working at the café</p><h1>The <em>Workroom.</em></h1><p class="lede">Choose a little quiet or a seat in good company. Each two-hour session includes Wi-Fi, a power point and drinking water. Order coffee separately at the bar.</p></div><figure>{photo('workroom','Wooden tables and chairs in a café seating area')}</figure></section><section class="split"><h2>Choose your <em>seat.</em></h2><div><article><h3>Quiet desk <span>₹250</span></h3><p>An individual spot for reading or focused work. Keep calls for later.</p>{link('/book/?seat=quiet','Book a quiet desk','textlink')}</article><article><h3>Shared table <span>₹180</span></h3><p>One seat at a communal table. Bring a notebook or talk through a project with a neighbour.</p>{link('/book/?seat=shared','Book a shared seat','textlink')}</article></div></section>''')
page("/book/", "Book a desk in the workroom", "Choose your seat, date and two-hour session in this device-local booking demo.", '''<section class="pagehead"><p class="eyebrow"><b></b> The Workroom</p><h1>Book a <em>desk.</em></h1><p>Device-local demo. Bookings are saved in this browser. No payment is taken and no real seat is reserved.</p></section><div class="bookgrid"><form id="booking" novalidate><h2>Your session</h2><label for="seat">Seat type</label><select id="seat"><option value="">Choose a seat</option><option value="quiet">Quiet desk · ₹250</option><option value="shared">Shared table · ₹180</option></select><label for="day">Date</label><input type="date" id="day"><label for="session">Two-hour session (IST)</label><select id="session" disabled><option value="">Choose a seat and date first</option></select><p class="small">All times are in Asia/Kolkata.</p><button class="button">Review booking</button></form><aside><h2>Booking summary</h2><div id="review"><p>Choose a seat, date and session to review your total.</p></div></aside></div><p id="notice" role="status" tabindex="-1"></p><section class="saved"><h2>Bookings on this device</h2><div id="saved"></div></section><script defer src="/booking.js"></script>''')
details = []
for key,label in [('streetAddress','Address'),('openingHours','Opening hours'),('phone','Phone'),('email','Email')]:
    value=escape(config[key],quote=True)
    if value:
        prefix={'phone':'tel:','email':'mailto:'}.get(key)
        rendered=link(prefix+value,value,'textlink') if prefix else value
        details.append(f'<dt>{label}</dt><dd>{rendered}</dd>')
page("/visit/", "Visit & contact in Dehradun", "Location and visitor information for The Third Place café concept in Dehradun, Uttarakhand.", f'''<section class="hero innerhero"><div><p class="eyebrow"><b></b> {escape(config["city"])}</p><h1>Come <em>by.</em></h1><p class="lede">The Third Place is a café and workroom concept in Dehradun, India.</p><dl>{''.join(details)}</dl><div class="actions">{link('/menu/','View the menu')}{link('/workroom/','The Workroom','button outline')}</div></div><figure>{hero}</figure></section>''')
page("/privacy/", "Privacy & local booking data", "Learn how demo bookings stay in your browser and how to remove them.", '''<section class="prose"><p class="eyebrow"><b></b> Visitor information</p><h1><em>Privacy.</em></h1><h2>Your booking data</h2><p>The demo stores your seat type, date and session in this browser’s IndexedDB. It asks for no name, contact details or payment information. Anyone using the same browser profile can see and cancel its bookings.</p><h2>Removing a booking</h2><p>Open <a href="/book/">Book a desk</a> and cancel a saved session, or clear site data in your browser to remove all bookings.</p><h2>Site requests</h2><p>The site serves its images, fonts and scripts locally. It includes no analytics or advertising trackers. The hosting provider receives ordinary page and asset requests.</p></section>''')
page("/404", "Page not found", "Return to the café homepage or explore the menu.", f'''<section class="prose"><p class="eyebrow"><b></b> 404</p><h1>Page <em>not found.</em></h1><p>That address doesn’t lead to a page in the café.</p><div class="actions">{link('/','Back to home')}{link('/menu/','View the menu','button outline')}</div></section>''')
