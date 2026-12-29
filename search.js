export function setupSearch() {
 const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ').trim();
 const admin = document.querySelector('#admin-search');
 const search = admin || document.querySelector('#menu-search');
 if (!search) return;
 const entries = [...document.querySelectorAll(admin ? '[data-admin-item]' : '[data-menu-item]')];
 const sections = [...document.querySelectorAll('.category')];
 const empty = document.querySelector('#empty-search');
 if (!entries.length) return;
 function refresh() {
  const query = normalize(search.value);
  const parts = query ? query.split(' ') : [];
  let found = 0;
  for (const item of entries) {
   const label = item.closest('.category')?.querySelector('h2')?.textContent || '';
   const index = normalize((admin ? item.querySelector('.row-info').textContent : item.textContent) + ' ' + label);
   item.hidden = !parts.every(part => index.includes(part));
   if (!item.hidden) found++;
  }
  for (const group of sections) group.hidden = !group.querySelector('[data-menu-item]:not([hidden])');
  if (empty) empty.hidden = found !== 0;
 }
 search.addEventListener('input',refresh);
 if (!admin) for (const link of document.querySelectorAll('.pills a')) link.addEventListener('click', () => { if(search.value){ search.value='';refresh(); } });
 refresh();
}
