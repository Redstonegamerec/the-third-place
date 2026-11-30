import { settings, request, categoryQuery, itemQuery, element } from './menu-api.js';

const login = document.querySelector('#owner-login');
const editor = document.querySelector('#owner-editor');
const status = document.querySelector('#owner-status');
const list = document.querySelector('#owner-items');
const password = document.querySelector('#owner-password');
let token = null;

function signOut() {
  token = null;
  list.replaceChildren();
  editor.hidden = true;
  login.hidden = false;
}

function field(group, label, type, value) {
  const id = group.dataset.id + '-' + type + '-' + label.toLowerCase().replaceAll(' ', '-');
  const caption = element('label', label);
  caption.htmlFor = id;
  const input = document.createElement('input');
  input.id = id;
  input.type = type;
  if (type === 'checkbox') input.checked = value;
  else input.value = value ?? '';
  group.append(caption, input);
  return input;
}

function itemForm(item, category, variant = false) {
  const form = element('form', '', 'owner-form');
  form.dataset.id = item.id;
  form.append(element(variant ? 'h3' : 'h2', variant ? item.label : item.name));
  if (!variant && category) form.append(element('p', category));
  const amount = field(form, 'Price in paise', 'number', item.price_paise);
  amount.min = 0;
  amount.max = 2147483647;
  amount.step = 1;
  amount.required = variant || !item.menu_variants.length;
  const order = field(form, 'Order (smaller numbers appear first)', 'number', item.sort_order);
  order.min = -2147483648;
  order.max = 2147483647;
  order.step = 1;
  order.required = true;
  const available = field(form, 'Available', 'checkbox', item.available);
  const published = field(form, 'Published', 'checkbox', item.published);
  const save = element('button', 'Save changes', 'button');
  form.append(save);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    save.disabled = true;
    const update = {
      price_paise: amount.value === '' ? null : amount.valueAsNumber,
      sort_order: order.valueAsNumber,
      available: available.checked,
      published: published.checked,
    };
    try {
      const table = variant ? 'menu_variants' : 'menu_items';
      const saved = await request('/rest/v1/' + table + '?id=eq.' + encodeURIComponent(item.id), {
        token, method: 'PATCH', body: update,
      });
      if (!saved?.length) throw new Error('No row updated.');
      status.textContent = 'Saved ' + (item.name || item.label) + '. ' + (update.published ? 'Published.' : 'Draft.');
    } catch {
      status.textContent = 'Changes were not confirmed. Check your session and reload before retrying.';
    } finally {
      save.disabled = false;
    }
  });
  return form;
}

if (!settings.url) {
  status.textContent = 'Owner sign-in becomes available when Supabase is configured.';
} else {
  login.hidden = false;
  login.addEventListener('submit', async event => {
    event.preventDefault();
    const button = login.querySelector('button');
    button.disabled = true;
    try {
      const session = await request('/auth/v1/token?grant_type=password', {
        method: 'POST', body: { email: document.querySelector('#owner-email').value, password: password.value },
      });
      token = session.access_token;
      if (!token || await request('/rest/v1/rpc/is_menu_owner', { token, method: 'POST', body: {} }) !== true) {
        throw new Error('Owner access required.');
      }
      const [categories, items] = await Promise.all([request(categoryQuery, { token }), request(itemQuery, { token })]);
      for (const item of items) {
        const group = element('article');
        group.append(itemForm(item, categories.find(category => category.id === item.category_id)?.name));
        for (const variant of item.menu_variants) group.append(itemForm(variant, null, true));
        list.append(group);
      }
      login.hidden = true;
      editor.hidden = false;
      status.textContent = items.length ? 'Edit an item and save to update the menu.' : 'Add menu items in Supabase to start editing.';
    } catch {
      signOut();
      status.textContent = 'Could not sign in with owner access.';
    } finally {
      password.value = '';
      button.disabled = false;
    }
  });
  document.querySelector('#owner-signout').addEventListener('click', async () => {
    const activeToken = token;
    signOut();
    status.textContent = 'Signed out.';
    try { await request('/auth/v1/logout?scope=local', { token: activeToken, method: 'POST' }); } catch {}
  });
}
