export const settings = JSON.parse(document.querySelector('#menu-settings').textContent);

export async function request(path, options = {}) {
  const { token, body, method = 'GET' } = options;
  const bearer = token || (settings.key.startsWith('ey') ? settings.key : null);
  const response = await fetch(settings.url + path, {
    method,
    cache: 'no-store',
    headers: {
      apikey: settings.key,
      ...(bearer && { Authorization: 'Bearer ' + bearer }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(method === 'PATCH' && { Prefer: 'return=representation' }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error('Menu request failed (' + response.status + ').');
  return response.status === 204 ? null : response.json();
}

export const categoryQuery = '/rest/v1/menu_categories?select=id,slug,name&order=sort_order,name,id';
export const itemQuery = '/rest/v1/menu_items?select=id,category_id,name,description,image_path,image_alt,price_paise,available,featured,sort_order,published,menu_variants(id,label,price_paise,available,published,sort_order)&order=sort_order,name,id&menu_variants.order=sort_order,label,id';
const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});
const exactRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function formatPrice(paise) {
  if (paise === null) return '';
  return (paise % 100 ? exactRupees : wholeRupees).format(paise / 100);
}

export function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

export async function photoUrl(path) {
  const result = await request('/storage/v1/object/sign/menu-photos/' + encodeURIComponent(path), {
    method: 'POST', body: { expiresIn: 600 },
  });
  if (typeof result.signedURL !== 'string' || !result.signedURL.startsWith('/object/sign/')) {
    throw new Error('Invalid photo response.');
  }
  return settings.url + '/storage/v1' + result.signedURL;
}
