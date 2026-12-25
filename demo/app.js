const fixed = document.body.dataset.variant === 'fixed';
const $ = (id) => document.getElementById(id);
const row = (p) => `<div class="person"><img src="/img/${p.pic}.svg" width="44" height="44" alt="${fixed ? '' : p.name}"><div class="who"><div class="name">${p.name}</div><small>${p.note}</small></div><div class="owes">$${p.owes}</div><button class="btn" type="button">Settle up</button></div>`;

// Settle up: a small sheet at the bottom of the screen.
document.addEventListener('click', (e) => {
  if (e.target.closest('.pay button')) { const p = e.target.closest('.pay'); p.innerHTML = '<h3>All settled</h3><p>We told everyone in the house.</p>'; return; }
  const person = e.target.closest('.person');
  if (!person || !e.target.closest('.btn')) return;
  document.querySelector('.pay')?.remove();
  const sheet = document.createElement('div');
  sheet.className = 'pay'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Settle up');
  sheet.innerHTML = `<h3>Settle up</h3><p>Pay your housemate back from your house balance.</p><button class="btn" type="button">Pay now</button>`;
  document.body.append(sheet);
});

async function load() {
  $('people').innerHTML = '<div class="skeleton"></div>'.repeat(4);
  const data = await fetch('/api/house').then((r) => r.json());
  $('stats').innerHTML = data.stats.map((s) => `<div class="stat"><span>${s.label}</span><b>${s.value}</b></div>`).join('');
  $('people').innerHTML = data.people.map(row).join('');
  if (fixed && !data.people.length) $('people').innerHTML = '<div class="note">Nobody lives here yet. Invite your housemates and their balances will show up in this list.<button class="btn" type="button">Invite someone</button></div>';
}
if (fixed) load().catch(() => {
  $('people').innerHTML = '<div class="note" role="alert">We could not load your balances. Check your connection, then try again.<button class="btn" type="button" id="retry">Try again</button></div>';
  $('retry').onclick = () => load().catch(() => {});
});
else load();
