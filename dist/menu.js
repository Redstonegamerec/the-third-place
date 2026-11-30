import { settings, request, categoryQuery, itemQuery, formatPrice, element, photoUrl } from './menu-api.js';

const note = document.querySelector('#menu-note');
const menu = document.querySelector('#menu-content');
const dock = document.querySelector('.category-dock');
const index = dock.querySelector('.index');
const selector = document.querySelector('#menu-category');

function availability(item) {
  return item.available && (!item.menu_variants.length || item.menu_variants.some(variant => variant.available));
}

function menuRow(item) {
  const row = element('li');
  const copy = element('div');
  copy.append(element('h3', item.name));
  if (!availability(item)) copy.append(element('p', 'Sold out', 'sold-out'));
  if (item.description) copy.append(element('p', item.description));
  row.append(copy, element('span', item.menu_variants.length ? '' : formatPrice(item.price_paise), 'price'));
  if (item.menu_variants.length) {
    const sizes = element('ul', '', 'menu-sizes');
    for (const size of item.menu_variants) {
      const label = size.label + (size.available && item.available ? '' : ' · Sold out');
      const entry = element('li');
      entry.append(element('span', label), element('span', formatPrice(size.price_paise), 'price'));
      sizes.append(entry);
    }
    row.append(sizes);
  }
  return row;
}

function signature(item) {
  const feature = element('section', '', 'menu-signature');
  feature.setAttribute('aria-label', 'House selection');
  const copy = element('div', '', 'signature-copy');
  const title = element('div', '', 'signature-name');
  title.append(element('h2', item.name), element('span', item.menu_variants.length ? '' : formatPrice(item.price_paise), 'price'));
  copy.append(element('p', 'House selection', 'signature-label'), title, element('p', item.description));
  if (!availability(item)) copy.append(element('p', 'Sold out', 'sold-out'));
  for (const size of item.menu_variants) {
    const status = size.available && item.available ? '' : ' · Sold out';
    copy.append(element('p', size.label + ' · ' + formatPrice(size.price_paise) + status));
  }
  feature.append(copy);
  if (item.image_path) {
    const frame = element('div', '', 'signature-photo');
    const img = document.createElement('img');
    img.width = 960;
    img.height = 720;
    img.alt = item.image_alt;
    img.addEventListener('error', () => img.remove());
    feature.append(frame);
    photoUrl(item.image_path).then(url => {
      img.src = url;
      frame.append(img);
    }).catch(() => {});
  } else if (settings.preview && item.name === 'House flat white') {
    const img = document.createElement('img');
    img.src = '/assets/flat-white-960.webp';
    img.srcset = '/assets/flat-white-480.webp 480w, /assets/flat-white-960.webp 960w';
    img.sizes = '(min-width: 800px) 31vw, 100vw';
    img.width = 960;
    img.height = 720;
    img.alt = 'Silky milk poured into a cup of espresso';
    feature.append(img);
  }
  return feature;
}

async function loadMenu() {
  const [categories, items] = await Promise.all([
    request(categoryQuery + '&published=eq.true'),
    request(itemQuery + '&published=eq.true&menu_variants.published=eq.true'),
  ]);
  const featured = items.find(item => item.featured);
  if (featured) menu.append(signature(featured));
  for (const category of categories) {
    const entries = items.filter(item => item.category_id === category.id);
    if (!entries.length) continue;
    const anchor = element('a', category.name);
    anchor.href = '#' + category.slug;
    index.append(anchor);
    selector.add(new Option(category.name, category.slug));
    const section = element('section', '', 'category');
    section.id = category.slug;
    const rows = element('ul', '', 'rows menu-rows');
    rows.append(...entries.map(menuRow));
    section.append(element('h2', category.name), rows);
    menu.append(section);
  }
  note.textContent = items.length
    ? (settings.preview ? 'Demo menu · Items and prices for preview' : '')
    : 'The published menu is being prepared.';
  dock.hidden = !selector.options.length;
}

function setupCategories() {
  const sections = [...menu.querySelectorAll('.category')];
  const links = [...index.querySelectorAll('a')];
  if (!sections.length) return;
  let scheduled = false;
  function syncCategory() {
    scheduled = false;
    const mobile = getComputedStyle(selector.parentElement).display !== 'none';
    const edge = mobile && getComputedStyle(dock).position === 'sticky' ? dock.offsetHeight + 24 : 32;
    const active = sections.findLast(section => section.getBoundingClientRect().top <= edge) || sections[0];
    selector.value = active.id;
    for (const link of links) {
      if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  function scheduleSync() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(syncCategory);
    }
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      menu.style.setProperty('--index-height', dock.offsetHeight + 'px');
      scheduleSync();
    }).observe(dock);
  }
  selector.addEventListener('change', () => {
    if (location.hash === '#' + selector.value) document.getElementById(selector.value).scrollIntoView();
    else location.hash = selector.value;
  });
  window.addEventListener('scroll', scheduleSync, { passive: true });
  window.addEventListener('resize', scheduleSync);
  window.addEventListener('pageshow', scheduleSync);
  syncCategory();
}

if (settings.url) {
  try {
    await loadMenu();
    setupCategories();
    requestAnimationFrame(() => {
      const category = document.getElementById(location.hash.slice(1));
      if (category?.classList.contains('category')) category.scrollIntoView({ behavior: 'instant' });
    });
  } catch {
    note.textContent = 'The menu is unavailable. Refresh to try again.';
  }
} else setupCategories();
