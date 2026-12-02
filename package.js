// ══════════════════════════════════════════════════════════════════════
//  CHEFALEH SHABBAT/CHAG DINNER — package configuration
//
//  Everything that can change (price, upgrade charges, which items are
//  included) lives in this one object. Edit the numbers here — nothing
//  else on the page needs to change.
//
//  Eligible salads are NOT listed here — they're pulled live from the
//  "Salads" category in the menu (the same one managed in the admin
//  panel's Products tab), so adding, removing or repricing a salad there
//  updates this page automatically. The soup and protein add-ons below
//  are looked up the same way, by name, from the Soups and Meat
//  categories.
// ══════════════════════════════════════════════════════════════════════
const PACKAGE = {
  name: 'Chefaleh Shabbat/Chag Dinner',
  pricePerPerson: 125,
  minGuests: 4,
  maxGuests: 30,

  saladCount: 4,
  saladsCategorySlug: 'salads',
  saladsExcludeNames: ['Chefaleh Simanim Platter'], // a whole platter, not an 8 oz portion

  includedFishOptions: ['Moroccan Tilapia', 'Asian Ginger-Sesame Tilapia'],
  fishUpgrades: [
    { name: 'Moroccan Salmon', price: 20 },
    { name: 'Pomegranate Glazed Salmon', price: 20 },
  ],

  includedMain: 'Honey-Ginger Roasted Chicken',

  mainsCategorySlug: 'meat',
  proteinAddOns: ['Israeli Shnitzel', 'Thai Tiger Beef with Broccoli & Cashews'],

  soupsCategorySlug: 'soups',
  soupAddOns: ['Chicken Soup'],

  additionalItemDiscount: 0.05, // 5% off anything added from "Complete Your Shabbat Table"
};

const REGULAR_INCLUDED_LIST = [
  "Chaya's Fluffy Challah",
  'Choice of 4 salads/dips, 8 oz each',
  'Choice of Moroccan Tilapia or Asian Ginger-Sesame Tilapia (or upgrade to salmon)',
  'Honey-Ginger Roasted Chicken',
  'Jasmine Rice with Scallions',
  'Sesame-Garlic Green Beans',
  'Fresh Fruit Platter',
];

// One-week-only holiday menu — active automatically when the selected
// delivery Friday matches SPECIAL_MENU.date below, and only then. Any other
// date renders the regular PACKAGE above, unchanged. Swap this one object's
// content for the next holiday menu; remove it (and the specialMenuMode
// branches further down) if you want to tidy up once its date has passed —
// harmless to leave, since it just stops matching any future Friday.
const SPECIAL_MENU = {
  date: '2026-12-04',
  name: 'Chefaleh Chanukah Shabbat Menu',
  minGuests: 4,
  includeSaladChoice: true, // reuses the regular "choose 4 salads/dips" step as-is
  includedMain: 'Honey-Garlic Roasted Chicken',
  includedList: [
    "Za'atar Kubaneh Challah",
    'Choice of 4 dips/salads, 8 oz each',
    'Honey-Garlic Roasted Chicken (or upgrade to brisket)',
    'Orange-Thyme Roasted Carrots',
    'Persian Rice',
    'Fresh Fruit Platter',
  ],
  includedNote: 'This fixed menu (with your choice of 4 dips/salads) replaces the usual Shabbat/Chag Dinner for Friday, December 4 only.',
  upgrades: [
    { id: 'brisket', label: 'Texas BBQ-Braised Brisket', sub: 'Replaces the honey-garlic chicken', perPerson: 25, replacesMain: true },
    { id: 'latkes', label: 'Crispy Potato & Onion Latkes', sub: 'Roasted garlic-lemon aioli, apple compote', perPerson: 10 },
    { id: 'sufganiyot', label: 'Mini Raspberry Sufganiyot', sub: 'Dusted with powdered sugar', perPerson: 10 },
  ],
};

// ── State ──
let allCategories = [];
let allProducts = [];
let selectedSalads = new Set();
let selectedFish = PACKAGE.includedFishOptions[0];
let extraProteins = []; // add-on proteins beyond the included main, full menu price, duplicates allowed
let extraSoups = [];    // add-on soups, full menu price, duplicates allowed
let specialMenuMode = false;
let selectedUpgrades = new Set();

function checkSpecialMenuMode() {
  const selected = typeof getSelectedDeliveryDate === 'function' ? getSelectedDeliveryDate() : null;
  specialMenuMode = !!selected && toISODate(selected) === SPECIAL_MENU.date;
}
checkSpecialMenuMode();

function minGuestsNow() { return specialMenuMode ? SPECIAL_MENU.minGuests : PACKAGE.minGuests; }

let guestCount = minGuestsNow();

function fmt(n) { return '$' + n.toFixed(2); }

function categoryProducts(slug) {
  const cat = allCategories.find(c => c.slug === slug);
  if (!cat) return [];
  return allProducts.filter(p => p.category_id === cat.id && p.visible !== false);
}

function productPrice(slug, name) {
  const p = categoryProducts(slug).find(x => x.name === name);
  return p ? p.price : 0;
}

function extrasTotal() {
  return extraProteins.reduce((s, n) => s + productPrice(PACKAGE.mainsCategorySlug, n), 0)
       + extraSoups.reduce((s, n) => s + productPrice(PACKAGE.soupsCategorySlug, n), 0);
}

// ── Pricing ──
function selectedFishUpgrade() {
  return PACKAGE.fishUpgrades.find(f => f.name === selectedFish);
}

function upgradeTotal() {
  const u = selectedFishUpgrade();
  return u ? u.price : 0;
}

function specialUpgradesPerPerson() {
  let total = 0;
  SPECIAL_MENU.upgrades.forEach(u => { if (selectedUpgrades.has(u.id)) total += u.perPerson; });
  return total;
}

function packageTotal() {
  if (specialMenuMode) {
    return PACKAGE.pricePerPerson * guestCount + specialUpgradesPerPerson() * guestCount;
  }
  return PACKAGE.pricePerPerson * guestCount + upgradeTotal();
}

// ── Guest count ──
function renderGuests() {
  const el = document.getElementById('guest-count');
  if (el) el.textContent = guestCount;
  const serves = document.getElementById('pkg-serves');
  if (serves) serves.textContent = `Serves ${guestCount}`;
  const minus = document.getElementById('guest-minus');
  if (minus) minus.disabled = guestCount <= minGuestsNow();
  const plus = document.getElementById('guest-plus');
  if (plus) plus.disabled = guestCount >= PACKAGE.maxGuests;
  const minLabel = document.getElementById('pkg-guest-min-label');
  if (minLabel) minLabel.textContent = `${minGuestsNow()}-person minimum`;
}

function incrementGuests() {
  if (guestCount < PACKAGE.maxGuests) guestCount++;
  renderAll();
}
function decrementGuests() {
  if (guestCount > minGuestsNow()) guestCount--;
  renderAll();
}

// ── Special menu mode ──
function applyModeDisplay() {
  const nameEl = document.getElementById('pkg-name');
  if (nameEl) nameEl.textContent = specialMenuMode ? SPECIAL_MENU.name : PACKAGE.name;

  const subtitleEl = document.getElementById('pkg-subtitle');
  if (subtitleEl) {
    subtitleEl.textContent = specialMenuMode
      ? `$${PACKAGE.pricePerPerson} Per Person · ${SPECIAL_MENU.minGuests}-Person Minimum · This Week Only`
      : `$${PACKAGE.pricePerPerson} Per Person · ${PACKAGE.minGuests}-Person Minimum`;
  }

  const descEl = document.getElementById('pkg-description');
  if (descEl) {
    descEl.textContent = specialMenuMode
      ? 'A special fixed holiday menu, prepared fresh and delivered this Friday only.'
      : "A complete Chefaleh Shabbat/Chag table, prepared fresh and delivered Friday. Includes Chaya's Fluffy Challah, four house salads, your choice of tilapia, Honey-Ginger Roasted Chicken, Jasmine Rice with Scallions, Sesame-Garlic Green Beans and a fresh fruit platter.";
  }

  const includedTitle = document.getElementById('pkg-included-title');
  if (includedTitle) includedTitle.textContent = specialMenuMode ? 'The Chanukah Shabbat Menu Includes' : 'Every Shabbat/Chag Dinner Comes With';

  const includedList = document.getElementById('pkg-included-list');
  if (includedList) {
    includedList.innerHTML = (specialMenuMode ? SPECIAL_MENU.includedList : REGULAR_INCLUDED_LIST)
      .map(t => `<p>— ${esc(t)}</p>`).join('');
  }

  const includedNote = document.getElementById('pkg-included-note');
  if (includedNote) {
    includedNote.textContent = specialMenuMode
      ? SPECIAL_MENU.includedNote
      : 'Not included: babka, grape juice or soup. Chicken soup, extra protein and anything else from the menu are available as add-ons below.';
  }

  const stepSalads = document.getElementById('step-salads');
  if (stepSalads) stepSalads.classList.toggle('hidden', specialMenuMode && !SPECIAL_MENU.includeSaladChoice);
  const stepFish = document.getElementById('step-fish');
  if (stepFish) stepFish.classList.toggle('hidden', specialMenuMode);
  const stepAddons = document.getElementById('step-addons');
  if (stepAddons) stepAddons.classList.toggle('hidden', specialMenuMode);
  const stepSpecial = document.getElementById('step-special-upgrades');
  if (stepSpecial) stepSpecial.classList.toggle('hidden', !specialMenuMode);

  if (specialMenuMode) renderSpecialUpgrades();
}

function renderSpecialUpgrades() {
  const el = document.getElementById('special-upgrade-picks');
  if (!el) return;
  el.innerHTML = SPECIAL_MENU.upgrades.map(u => `
    <div class="pick pick-mini text-center${selectedUpgrades.has(u.id) ? ' active' : ''}" onclick="toggleSpecialUpgrade('${escJs(u.id)}')">
      <div class="pick-label" style="font-size:1.05rem">${esc(u.label)}</div>
      <div class="pick-suf">${esc(u.sub)} &middot; +${fmt(u.perPerson)}/person</div>
    </div>`).join('');
}

function toggleSpecialUpgrade(id) {
  if (selectedUpgrades.has(id)) selectedUpgrades.delete(id);
  else selectedUpgrades.add(id);
  renderAll();
}

// ── Rendering ──
function renderSalads() {
  const el = document.getElementById('salad-picks');
  if (!el) return;
  const items = categoryProducts(PACKAGE.saladsCategorySlug)
    .filter(p => !PACKAGE.saladsExcludeNames.includes(p.name));

  el.innerHTML = items.map(p => {
    const active = selectedSalads.has(p.name);
    const atMax = selectedSalads.size >= PACKAGE.saladCount && !active;
    return `
      <div class="pick pick-mini text-center${atMax ? ' opacity-35 pointer-events-none' : ''}${active ? ' active' : ''}"
        onclick="toggleSalad('${escJs(p.name)}')">
        <div class="pick-label" style="font-size:1.05rem">${esc(p.name)}</div>
        <div class="pick-suf">8 oz portion</div>
      </div>`;
  }).join('');

  const count = document.getElementById('salad-count');
  if (count) count.textContent = `${selectedSalads.size} / ${PACKAGE.saladCount} chosen`;
}

function renderFish() {
  const el = document.getElementById('fish-picks');
  if (!el) return;
  const options = [
    ...PACKAGE.includedFishOptions.map(name => ({ name, label: name, sub: 'Included' })),
    ...PACKAGE.fishUpgrades.map(u => ({ name: u.name, label: u.name, sub: `Upgrade +${fmt(u.price)}` })),
  ];
  el.innerHTML = options.map(o => `
    <div class="pick pick-mini text-center${selectedFish === o.name ? ' active' : ''}" onclick="selectFish('${escJs(o.name)}')">
      <div class="pick-label" style="font-size:1.05rem">${esc(o.label)}</div>
      <div class="pick-suf">${esc(o.sub)}</div>
    </div>`).join('');
}

// Optional soup add-on — full menu price, added as its own cart line.
function renderSoupAddOn() {
  const picks = document.getElementById('soup-addon-picks');
  const list = document.getElementById('soup-addon-list');
  if (!picks || !list) return;

  picks.innerHTML = PACKAGE.soupAddOns.map(name => `
    <button type="button" onclick="addSoupAddOn('${escJs(name)}')"
      class="text-xs tracking-wide border border-charcoal/15 text-charcoal/65 px-3 py-1.5 rounded-full hover:border-gold hover:text-charcoal transition-colors">
      + ${esc(name)} <span class="text-charcoal/35">+${fmt(productPrice(PACKAGE.soupsCategorySlug, name))}</span>
    </button>`).join('');

  list.innerHTML = extraSoups.map((name, i) => `
    <div class="flex items-center justify-between text-xs text-charcoal/60 font-light py-1">
      <span>${esc(name)}</span>
      <span class="flex items-center gap-2">
        ${fmt(productPrice(PACKAGE.soupsCategorySlug, name))}
        <button type="button" onclick="removeSoupAddOn(${i})" aria-label="Remove soup" class="text-charcoal/40 hover:text-charcoal">&times;</button>
      </span>
    </div>`).join('');
}

function addSoupAddOn(name) { extraSoups.push(name); renderAll(); }
function removeSoupAddOn(i) { extraSoups.splice(i, 1); renderAll(); }

// Optional additional proteins — full menu price, added as their own cart line.
function renderProteinAddOns() {
  const picks = document.getElementById('protein-addon-picks');
  const list = document.getElementById('protein-addon-list');
  if (!picks || !list) return;

  picks.innerHTML = PACKAGE.proteinAddOns.map(name => `
    <button type="button" onclick="addProteinAddOn('${escJs(name)}')"
      class="text-xs tracking-wide border border-charcoal/15 text-charcoal/65 px-3 py-1.5 rounded-full hover:border-gold hover:text-charcoal transition-colors">
      + ${esc(name)} <span class="text-charcoal/35">+${fmt(productPrice(PACKAGE.mainsCategorySlug, name))}</span>
    </button>`).join('');

  list.innerHTML = extraProteins.map((name, i) => `
    <div class="flex items-center justify-between text-xs text-charcoal/60 font-light py-1">
      <span>${esc(name)}</span>
      <span class="flex items-center gap-2">
        ${fmt(productPrice(PACKAGE.mainsCategorySlug, name))}
        <button type="button" onclick="removeProteinAddOn(${i})" aria-label="Remove protein" class="text-charcoal/40 hover:text-charcoal">&times;</button>
      </span>
    </div>`).join('');
}

function addProteinAddOn(name) { extraProteins.push(name); renderAll(); }
function removeProteinAddOn(i) { extraProteins.splice(i, 1); renderAll(); }

function renderSummary() {
  const el = document.getElementById('pkg-total');
  if (el) el.textContent = fmt(packageTotal());

  const lines = [];
  if (specialMenuMode) {
    SPECIAL_MENU.upgrades.forEach(u => {
      if (selectedUpgrades.has(u.id)) {
        lines.push({ label: `${u.label} (${guestCount} &times; $${u.perPerson})`, amt: u.perPerson * guestCount });
      }
    });
  } else {
    const fishUpgrade = selectedFishUpgrade();
    if (fishUpgrade) lines.push({ label: `${fishUpgrade.name} upgrade`, amt: fishUpgrade.price });
  }

  const breakdown = document.getElementById('pkg-breakdown');
  if (breakdown) {
    breakdown.innerHTML =
      `<div class="sum-row"><span class="sum-label">${guestCount} guests &times; ${fmt(PACKAGE.pricePerPerson)}</span><span class="sum-val">${fmt(PACKAGE.pricePerPerson * guestCount)}</span></div>` +
      lines.map(l => `<div class="sum-row"><span class="sum-label">${l.label}</span><span class="sum-val">+${fmt(l.amt)}</span></div>`).join('');
  }

  const extrasEl = document.getElementById('pkg-extras-summary');
  if (extrasEl) {
    const hasExtras = !specialMenuMode && (extraProteins.length || extraSoups.length);
    if (hasExtras) {
      const rows = [
        ...extraProteins.map(n => `<div class="sum-row"><span class="sum-label">Add-on: ${esc(n)}</span><span class="sum-val">${fmt(productPrice(PACKAGE.mainsCategorySlug, n))}</span></div>`),
        ...extraSoups.map(n => `<div class="sum-row"><span class="sum-label">Add-on: ${esc(n)}</span><span class="sum-val">${fmt(productPrice(PACKAGE.soupsCategorySlug, n))}</span></div>`),
      ];
      extrasEl.innerHTML =
        `<p class="text-[10px] tracking-[.15em] uppercase text-charcoal/40 mb-1 mt-3">Add-ons · added at menu price</p>` +
        rows.join('') +
        `<div class="flex justify-between items-baseline pt-2 mt-1 border-t border-charcoal/10">
           <span class="text-xs text-charcoal/50 font-light">Order total (package + add-ons)</span>
           <span class="text-sm text-charcoal font-medium">${fmt(packageTotal() + extrasTotal())}</span>
         </div>`;
      extrasEl.classList.remove('hidden');
    } else {
      extrasEl.innerHTML = '';
      extrasEl.classList.add('hidden');
    }
  }
}

function renderAll() {
  checkSpecialMenuMode();
  applyModeDisplay();
  renderGuests();
  if (specialMenuMode) {
    if (SPECIAL_MENU.includeSaladChoice) renderSalads();
  } else {
    renderSalads();
    renderFish();
    renderSoupAddOn();
    renderProteinAddOns();
  }
  renderSummary();
}
window.onDeliveryDateChanged = renderAll;

// ── Selection handlers ──
function toggleSalad(name) {
  if (selectedSalads.has(name)) selectedSalads.delete(name);
  else if (selectedSalads.size < PACKAGE.saladCount) selectedSalads.add(name);
  renderAll();
}

function selectFish(name) { selectedFish = name; renderAll(); }

// ── Add package to cart as a single line item ──
function addPackageToCart() {
  const errEl = document.getElementById('pkg-error');
  const needsSaladValidation = !specialMenuMode || SPECIAL_MENU.includeSaladChoice;
  if (needsSaladValidation && selectedSalads.size !== PACKAGE.saladCount) {
    errEl.textContent = `Please choose exactly ${PACKAGE.saladCount} salads (${selectedSalads.size} chosen).`;
    errEl.classList.remove('hidden');
    document.getElementById('salad-picks').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  errEl.classList.add('hidden');

  const lines = [];
  lines.push(`Guests: ${guestCount}`);

  let cartName = PACKAGE.name;
  if (specialMenuMode) {
    cartName = SPECIAL_MENU.name;
    if (SPECIAL_MENU.includeSaladChoice) lines.push(`Salads: ${Array.from(selectedSalads).join(', ')}`);
    const mainUpgrade = SPECIAL_MENU.upgrades.find(u => u.replacesMain && selectedUpgrades.has(u.id));
    lines.push(`Main: ${mainUpgrade ? mainUpgrade.label + ' (replaces ' + SPECIAL_MENU.includedMain + ', +$' + mainUpgrade.perPerson + '/person)' : SPECIAL_MENU.includedMain + ' (included)'}`);
    SPECIAL_MENU.upgrades.filter(u => !u.replacesMain && selectedUpgrades.has(u.id)).forEach(u => {
      const amt = u.perPerson * guestCount;
      lines.push(`Add-on: ${u.label} (+$${u.perPerson}/person × ${guestCount} = ${fmt(amt)})`);
    });
  } else {
    const fishUpgrade = selectedFishUpgrade();
    lines.push(`Salads: ${Array.from(selectedSalads).join(', ')}`);
    lines.push(`Fish: ${fishUpgrade ? selectedFish + ' (+' + fmt(fishUpgrade.price) + ')' : selectedFish + ' (included)'}`);
    lines.push(`Main: ${PACKAGE.includedMain} (included)`);
  }

  addItem(cartName, packageTotal(), `Serves ${guestCount}`, lines.join('\n'), false, [], []);

  if (!specialMenuMode) {
    extraProteins.forEach(name => {
      addItem(name, productPrice(PACKAGE.mainsCategorySlug, name), 'Add-on · Shabbat/Chag Dinner', '', false, [], []);
    });
    extraSoups.forEach(name => {
      addItem(name, productPrice(PACKAGE.soupsCategorySlug, name), 'Add-on · Shabbat/Chag Dinner', '', false, [], []);
    });
  }

  // Reset selections for a second package, if they want one.
  selectedSalads = new Set();
  selectedFish = PACKAGE.includedFishOptions[0];
  selectedUpgrades = new Set();
  checkSpecialMenuMode();
  guestCount = minGuestsNow();
  extraProteins = [];
  extraSoups = [];
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── "Complete Your Shabbat Table" — any menu item, 5% off ──
function renderExtras() {
  const el = document.getElementById('extras-grid');
  if (!el) return;
  const bySlug = {};
  allCategories.forEach(c => { bySlug[c.id] = c.name; });

  const items = allProducts
    .filter(p => p.visible !== false)
    .slice()
    .sort((a, b) => (bySlug[a.category_id] || '').localeCompare(bySlug[b.category_id] || '') || a.order - b.order);

  el.innerHTML = items.map(p => {
    const discounted = p.price * (1 - PACKAGE.additionalItemDiscount);
    return `
      <div class="border border-charcoal/10 bg-white p-4 flex flex-col">
        <p class="text-[10px] tracking-[.15em] uppercase text-gold font-light mb-1">${esc(bySlug[p.category_id] || '')}</p>
        <h4 class="font-serif text-charcoal text-lg font-light leading-tight mb-2">${esc(p.name)}</h4>
        <div class="mt-auto flex items-center justify-between pt-2">
          <div>
            <span class="text-charcoal/30 text-xs line-through mr-1">${fmt(p.price)}</span>
            <span class="font-serif text-charcoal text-lg">${fmt(discounted)}</span>
          </div>
          <button onclick="addExtra('${escJs(p.name)}', ${p.price}, '${escJs(p.badge || '')}')"
            class="text-[10px] tracking-[.1em] uppercase bg-gold text-charcoal px-3 py-2 hover:bg-charcoal hover:text-cream transition-all font-medium">
            Add · 5% off
          </button>
        </div>
      </div>`;
  }).join('');
}

function addExtra(name, price, badge) {
  const discounted = price * (1 - PACKAGE.additionalItemDiscount);
  const badgeText = (badge ? badge + ' · ' : '') + 'Shabbat/Chag Package −5%';
  addItem(name, discounted, badgeText, '', false, [], []);
}

// ── Utilities ──
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function escJs(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function loadPackageData() {
  const errBox = document.getElementById('pkg-load-error');
  try {
    [allCategories, allProducts] = await Promise.all([getCategories(), getProducts()]);
    renderAll();
    renderExtras();
  } catch (e) {
    console.error('Could not load package data:', e);
    if (errBox) errBox.classList.remove('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  applyModeDisplay();
  loadPackageData();
});
