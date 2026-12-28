'use strict';

// DOM-tester via jsdom. Laster index.html, driver klikk og asserter på
// computed style, slik at vi fanger bugger som ren logikk-test ikke ville sett
// (f.eks. CSS-overstyring av [hidden]-attributtet).

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage, fire } = require('./harness');

// jsdom har ingen localStorage som overlever mellom tester, men staten
// persisteres til localStorage *innenfor* en kjøring. Hver test får sin
// egen loadPage(), så de er isolerte.

test('default-tilstand: Tørrgjær valgt, Surdeig-rad skjult', async () => {
  const { document, close } = await loadPage();
  try {
    const tørrgjær = document.querySelector('button[data-leaven="dry"]');
    assert.equal(tørrgjær.getAttribute('aria-pressed'), 'true');

    const starterRow = document.getElementById('starter-row');
    const cs = document.defaultView.getComputedStyle(starterRow);
    assert.equal(cs.display, 'none', 'starter-row skal være skjult når heveform=dry');

    const yeastRow = document.getElementById('yeast-row');
    const cs2 = document.defaultView.getComputedStyle(yeastRow);
    assert.notEqual(cs2.display, 'none', 'yeast-row skal være synlig når heveform=dry');
  } finally {
    close();
  }
});

test('klikk Surdeig: starter-row vises, yeast-row skjules, inokuleringsslider dukker opp', async () => {
  const { window, document, close } = await loadPage();
  try {
    const surdeig = document.querySelector('button[data-leaven="sourdough"]');
    fire(window, surdeig, 'click');

    const starterRow = document.getElementById('starter-row');
    assert.notEqual(
      window.getComputedStyle(starterRow).display, 'none',
      'starter-row skal være synlig når heveform=sourdough'
    );

    const yeastRow = document.getElementById('yeast-row');
    assert.equal(
      window.getComputedStyle(yeastRow).display, 'none',
      'yeast-row skal være skjult når heveform=sourdough'
    );

    const sourControls = document.getElementById('sourdough-controls');
    assert.notEqual(
      window.getComputedStyle(sourControls).display, 'none',
      'sourdough-controls skal være synlig'
    );
  } finally {
    close();
  }
});

test('klikk Ferskgjær: yeast-row sier "Ferskgjær"', async () => {
  const { window, document, close } = await loadPage();
  try {
    const fersk = document.querySelector('button[data-leaven="fresh"]');
    fire(window, fersk, 'click');

    const label = document.getElementById('yeast-label');
    assert.equal(label.textContent, 'Ferskgjær');
  } finally {
    close();
  }
});

test('bytt fra Surdeig tilbake til Tørrgjær skjuler starter-row', async () => {
  const { window, document, close } = await loadPage();
  try {
    // Først til Surdeig
    fire(window, document.querySelector('button[data-leaven="sourdough"]'), 'click');
    // Så tilbake til Tørrgjær
    fire(window, document.querySelector('button[data-leaven="dry"]'), 'click');

    const starterRow = document.getElementById('starter-row');
    assert.equal(
      window.getComputedStyle(starterRow).display, 'none',
      'starter-row skal være skjult igjen etter bytte tilbake til Tørrgjær'
    );
  } finally {
    close();
  }
});

test('Bakverk = Rundstykker skjuler antall brød og bytter utstyrslinja', async () => {
  const { window, document, close } = await loadPage();
  try {
    fire(window, document.querySelector('button[data-product="rolls"]'), 'click');
    assert.equal(window.getComputedStyle(document.getElementById('loaves-field')).display, 'none');
    assert.match(document.getElementById('equipment-detail').textContent, /brett/i);
    assert.match(document.getElementById('size-detail').textContent, /rundstykker/i);
  } finally {
    close();
  }
});

test('bytte bakverk beholder navngitt størrelse, ikke grammene', async () => {
  const { window, document, close } = await loadPage();
  try {
    const sizes = () => [...document.querySelectorAll('button[data-size]')].map(b => b.dataset.size);
    fire(window, document.querySelector('button[data-product="rolls"]'), 'click');
    assert.deepEqual(sizes(), ['500', '750', '1000']);
    assert.equal(document.querySelector('button[data-size="750"]').getAttribute('aria-pressed'), 'true');
    assert.equal(document.getElementById('size-custom-input').value, '750');

    fire(window, document.querySelector('button[data-size="1000"]'), 'click');
    fire(window, document.querySelector('button[data-product="loaf"]'), 'click');
    assert.deepEqual(sizes(), ['400', '500', '700']);
    assert.equal(document.querySelector('button[data-size="700"]').getAttribute('aria-pressed'), 'true');
  } finally {
    close();
  }
});

test('Hevemetode = Kald viser cold-controls, skjuler classic-controls', async () => {
  const { window, document, close } = await loadPage();
  try {
    const kald = document.querySelector('button[data-mode="cold"]');
    fire(window, kald, 'click');

    const cold = document.getElementById('cold-controls');
    const classic = document.getElementById('classic-controls');
    assert.notEqual(window.getComputedStyle(cold).display, 'none');
    assert.equal(window.getComputedStyle(classic).display, 'none');
  } finally {
    close();
  }
});

test('surdeig: å øke inokulering kortere bulk-tid (kobling)', async () => {
  const { window, document, close } = await loadPage();
  try {
    // Surdeig i klassisk modus (rise-time-slider 4–24 t), der hele
    // anbefalingsområdet får plass og koblingen er tydeligst synlig.
    fire(window, document.querySelector('button[data-leaven="sourdough"]'), 'click');

    const bulkSlider = document.getElementById('rise-time');
    const inoc = document.getElementById('sour-inoculation');

    // Start: 20% inokulering → ~11 t bulk.
    inoc.value = '20';
    fire(window, inoc, 'input');
    const bulkAt20 = parseInt(bulkSlider.value, 10);

    // Øk til 30%. Formelen sier ~7,3 t.
    inoc.value = '30';
    fire(window, inoc, 'input');
    const bulkAt30 = parseInt(bulkSlider.value, 10);

    assert.ok(bulkAt30 < bulkAt20, `forventet at høyere inokulering gir kortere bulk (20%→${bulkAt20}, 30%→${bulkAt30})`);
  } finally {
    close();
  }
});

test('surdeig: å forlenge bulk-tid reduserer inokulering (andre retning)', async () => {
  const { window, document, close } = await loadPage();
  try {
    fire(window, document.querySelector('button[data-leaven="sourdough"]'), 'click');
    fire(window, document.querySelector('button[data-mode="cold"]'), 'click');

    const bulkSlider = document.getElementById('bulk-time');
    const inoc = document.getElementById('sour-inoculation');

    bulkSlider.value = '3';
    fire(window, bulkSlider, 'input');
    const inocAt3 = parseInt(inoc.value, 10);

    bulkSlider.value = '6';
    fire(window, bulkSlider, 'input');
    const inocAt6 = parseInt(inoc.value, 10);

    assert.ok(inocAt6 < inocAt3, `forventet at lengre bulk gir lavere inokulering (3 t→${inocAt3}%, 6 t→${inocAt6}%)`);
  } finally {
    close();
  }
});

test('endring i meltype oppdaterer Vann-mengden', async () => {
  const { window, document, close } = await loadPage();
  try {
    const waterBefore = document.getElementById('water-amount').textContent;

    // Bytt meltype til sammalt rug (høyere anbefalt hydrering).
    // Ingen guard her: finnes ikke selecten, skal testen feile høylytt.
    const select = document.querySelector('.flour-type-select');
    assert.ok(select, 'forventer .flour-type-select i flour-listen');
    select.value = 'sammaltrug';
    fire(window, select, 'change');

    const waterAfter = document.getElementById('water-amount').textContent;
    assert.notEqual(waterAfter, waterBefore, 'vannmengden skal endres når meltype byttes');
  } finally {
    close();
  }
});

// ─── i18n + temperaturenhet ────────────────────────────────────────────────

test('engelsk + Fahrenheit ved oppstart: lang=en, temp i °F, modell forblir Celsius', async () => {
  const { document, close } = await loadPage({ lang: 'en', unit: 'f' });
  try {
    assert.equal(document.documentElement.lang, 'en');
    // Statisk tekst er engelsk.
    assert.equal(document.querySelector('[data-i18n="card.recipe"]').textContent, 'Recipe');
    // Dynamisk gjær-label er engelsk.
    assert.equal(document.getElementById('yeast-label').textContent, 'Dry yeast');
    // Avlesning i °F (21 °C → 70 °F); men range-input forblir Celsius.
    assert.equal(document.getElementById('temp-value').textContent, '70');
    assert.equal(document.getElementById('temp').value, '21');
    const unitSpan = document.querySelector('#temp-value + .temp-unit');
    assert.equal(unitSpan.textContent, '°F');
  } finally {
    close();
  }
});

test('bytte språk i menyen re-lokaliserer statisk og dynamisk tekst', async () => {
  const { window, document, close } = await loadPage({ lang: 'nb' });
  try {
    assert.equal(document.querySelector('[data-i18n="card.recipe"]').textContent, 'Oppskrift');
    const enBtn = document.querySelector('#settings-menu [data-lang-value="en"]');
    fire(window, enBtn, 'click');
    assert.equal(document.documentElement.lang, 'en');
    assert.equal(document.querySelector('[data-i18n="card.recipe"]').textContent, 'Recipe');
    assert.equal(document.getElementById('yeast-label').textContent, 'Dry yeast');
  } finally {
    close();
  }
});

test('bytte enhet til °F oppdaterer avlesning, ikke modellverdien', async () => {
  const { window, document, close } = await loadPage({ lang: 'nb', unit: 'c' });
  try {
    assert.equal(document.getElementById('temp-value').textContent, '21');
    const fBtn = document.querySelector('#settings-menu [data-unit-value="f"]');
    fire(window, fBtn, 'click');
    assert.equal(document.getElementById('temp-value').textContent, '70');
    assert.equal(document.querySelector('#temp-value + .temp-unit').textContent, '°F');
    // Slider/modell forblir Celsius.
    assert.equal(document.getElementById('temp').value, '21');
  } finally {
    close();
  }
});

const baking = document => !document.getElementById('bake-card').hidden;

test('baking: ikke i gang som standard, valgene er åpne', async () => {
  const { document, close } = await loadPage();
  try {
    assert.equal(baking(document), false);
    assert.equal(document.getElementById('bake-start').hidden, false);
    assert.equal(document.getElementById('col-inputs').hidden, false);
    assert.equal(document.getElementById('start-time').disabled, false);
  } finally {
    close();
  }
});

test('baking: Start armer nedtelling, folder bort valgene og låser planen', async () => {
  const { window, document, close } = await loadPage();
  try {
    fire(window, document.querySelector('button[data-alarm="on"]'), 'click');
    assert.equal(baking(document), true);
    assert.equal(document.getElementById('bake-start').hidden, true);
    assert.equal(document.getElementById('col-inputs').hidden, true);
    assert.equal(document.getElementById('start-time').disabled, true);
    assert.equal(document.getElementById('ready-time').disabled, true);
    assert.match(document.getElementById('bake-summary').textContent, /Brød · Tørrgjær · Klassisk/);
    const detail = document.getElementById('alarm-detail');
    // Standard klassisk 14 t heving fra start om ~1 t ⇒ nedtelling med timer.
    assert.match(detail.textContent, /⏰/);
    assert.match(detail.textContent, /hevingen er ferdig/i);
    assert.match(detail.textContent, /\d+\s+t/);
    // Sekund-oppløsning: nedtellingen viser "... SS sek".
    assert.match(detail.textContent, /\d{2}\s+sek/);
    assert.equal(detail.classList.contains('is-active'), true);

    // Avslutt ⇒ valgene åpnes igjen.
    fire(window, document.querySelector('button[data-alarm="off"]'), 'click');
    assert.equal(baking(document), false);
    assert.equal(document.getElementById('col-inputs').hidden, false);
    assert.equal(document.getElementById('start-time').disabled, false);
  } finally {
    close();
  }
});

// Minimal lagret state for gjenopptak-testene: klassisk 14 t bulk.
function savedBakeState(overrides) {
  return {
    loaves: 1, sizePerLoaf: 500, flours: [{ type: 'hvete', pct: 100 }],
    hydration: 75, hydrationManual: false, temperatureC: 21, waterTempC: 21,
    waterTempManual: false, mode: 'classic', leaven: 'dry', riseHours: 14,
    bulkHours: 2, coldHours: 12, coldTempC: 6, sourInoculation: 20,
    sourLead: 'inoculation', ...overrides
  };
}

test('gjenopptak: pågående nedtelling overlever omstart', async () => {
  // Startet for 4 t siden med alarm på ⇒ 14 t bulk pågår fortsatt.
  const startedAt = Date.now() - 4 * 3600 * 1000;
  const { document, close } = await loadPage({
    seedState: savedBakeState({ alarm: true, anchorDateMs: startedAt })
  });
  try {
    assert.equal(baking(document), true, 'bakingen skal være i gang etter omstart');
    const detail = document.getElementById('alarm-detail');
    assert.match(detail.textContent, /til hevingen er ferdig/i);
    // ~10 t igjen av bulken (14 − 4), ikke re-ankret frem i tid.
    assert.match(detail.textContent, /\b(9|10)\s+t/);
  } finally {
    close();
  }
});

test('gjenopptak: utgått bake nullstilles i stedet for å gjenopptas', async () => {
  // Startet for to døgn siden ⇒ planlagt ferdigtid er passert for lengst.
  const startedAt = Date.now() - 48 * 3600 * 1000;
  const { document, close } = await loadPage({
    seedState: savedBakeState({ alarm: true, anchorDateMs: startedAt })
  });
  try {
    assert.equal(baking(document), false, 'bakingen skal være avsluttet');
  } finally {
    close();
  }
});

test('avslutt midt i pågående bake krever bekreftelse', async () => {
  // Startet for 4 t siden ⇒ baken pågår. Avslutt-knappen skal spørre først, og
  // avbrutt bekreftelse skal la alarmen (og baken) stå urørt.
  const startedAt = Date.now() - 4 * 3600 * 1000;
  const { window, document, close } = await loadPage({
    seedState: savedBakeState({ alarm: true, anchorDateMs: startedAt })
  });
  try {
    const off = document.querySelector('button[data-alarm="off"]');

    window.confirm = () => false;
    fire(window, off, 'click');
    assert.equal(baking(document), true, 'avbrutt bekreftelse beholder bakingen');

    window.confirm = () => true;
    fire(window, off, 'click');
    assert.equal(baking(document), false, 'bekreftet Avslutt avslutter bakingen');
  } finally {
    close();
  }
});

test('vannrad: inline temp-stepper endrer vanntemp, gjær og Heving-slideren', async () => {
  const { window, document, close } = await loadPage();
  try {
    const plus = document.querySelector('.water-temp-inline [data-step-dir="1"]');
    const yeastBefore = document.getElementById('yeast-amount').textContent;

    fire(window, plus, 'click');
    fire(window, plus, 'click');
    fire(window, plus, 'click');

    // Inline-visning og slideren i Heving skal følge med.
    assert.equal(document.getElementById('water-temp-inline-value').textContent, '24');
    assert.equal(document.getElementById('water-temp-value').textContent, '24');
    assert.equal(document.getElementById('water-temp').value, '24');

    // Effekten på gjær er dempet (vektet blandetemp + avkjøling mot romtemp),
    // så gå helt til maks 40 °C for en avrundings-synlig endring.
    for (let i = 0; i < 16; i++) fire(window, plus, 'click');
    assert.equal(document.getElementById('water-temp').value, '40');
    assert.notEqual(
      document.getElementById('yeast-amount').textContent, yeastBefore,
      'gjærmengden skal endres når vanntemp settes opp'
    );

    // Manuelt satt temp ⇒ sub-teksten "romtemperert" forsvinner.
    assert.equal(document.getElementById('water-sub').textContent, '');
  } finally {
    close();
  }
});

// HH:MM-regning for tidsplan-testene (mod 24 t, så midnattskryssing er ufarlig).
function hmToMin(str) { const [h, m] = str.split(':').map(Number); return h * 60 + m; }
function minToHM(min) {
  const norm = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
}

test('tidsplan: senere klar-tid strekker hevetiden i stedet for å flytte starten', async () => {
  const { window, document, close } = await loadPage();
  try {
    const startBefore = document.getElementById('start-time').value;
    const readyBefore = document.getElementById('ready-time').value;
    assert.equal(document.getElementById('time-value').textContent, '14');

    const readyInput = document.getElementById('ready-time');
    readyInput.value = minToHM(hmToMin(readyBefore) + 60);
    fire(window, readyInput, 'input');

    assert.equal(document.getElementById('time-value').textContent, '15',
      'hevetiden skal øke med én time');
    assert.equal(document.getElementById('start-time').value, startBefore,
      'starten skal stå fast');
    assert.equal(document.getElementById('rise-time').value, '15',
      'slideren skal følge med');
  } finally {
    close();
  }
});

test('tidsplan: klar-tid utenfor sliderens grenser flytter starten som før', async () => {
  const { window, document, close } = await loadPage();
  try {
    const startBefore = document.getElementById('start-time').value;
    // +27 t 15 min krever 25 t bulk (maks er 24) ⇒ fall tilbake til å ankre
    // på klar-tiden og flytte starten, med hevetiden uendret.
    const readyInput = document.getElementById('ready-time');
    readyInput.value = minToHM(hmToMin(startBefore) + 27 * 60 + 15);
    fire(window, readyInput, 'input');

    assert.equal(document.getElementById('time-value').textContent, '14',
      'hevetiden skal være uendret');
    assert.equal(document.getElementById('start-time').value,
      minToHM(hmToMin(startBefore) + 11 * 60),
      'starten skal flyttes så totaltiden (16 t 15 min) treffer ny klar-tid');
  } finally {
    close();
  }
});

test('tidsplan: i kald modus er det kjøleskapsfasen som strekkes', async () => {
  const { window, document, close } = await loadPage();
  try {
    fire(window, document.querySelector('button[data-mode="cold"]'), 'click');
    const startBefore = document.getElementById('start-time').value;
    const readyBefore = document.getElementById('ready-time').value;
    assert.equal(document.getElementById('cold-time-value').textContent, '12');

    const readyInput = document.getElementById('ready-time');
    readyInput.value = minToHM(hmToMin(readyBefore) + 2 * 60);
    fire(window, readyInput, 'input');

    assert.equal(document.getElementById('cold-time-value').textContent, '14',
      'kald etterheving skal øke med to timer');
    assert.equal(document.getElementById('bulk-time-value').textContent, '2',
      'bulkhevingen skal være uendret');
    assert.equal(document.getElementById('start-time').value, startBefore,
      'starten skal stå fast');
  } finally {
    close();
  }
});

test('vannrad: gram-hintet ved vanntemp-slideren følger oppskriftens vannmengde', async () => {
  const { document, close } = await loadPage();
  try {
    const grams = document.getElementById('water-temp-grams').textContent;
    const water = document.getElementById('water-amount').textContent;
    assert.equal(grams, `til ${water} g vann`);
  } finally {
    close();
  }
});

test('surdeig: klampet bulk-anbefaling viser hint med "~" og kald-tillegget', async () => {
  const { window, document, close } = await loadPage();
  try {
    fire(window, document.querySelector('button[data-leaven="sourdough"]'), 'click');
    fire(window, document.querySelector('button[data-mode="cold"]'), 'click');

    // 10 % surdeig i kald modus krever mer bulk enn slideren (6 t) tillater.
    const inoc = document.getElementById('sour-inoculation');
    inoc.value = '10';
    fire(window, inoc, 'input');

    const note = document.getElementById('sour-clamp-note');
    assert.equal(note.hidden, false, 'klampe-hintet skal være synlig');
    assert.match(note.textContent, /~\d+ t/, 'omtrentlig timetall via approxHours-markøren');
    assert.match(note.textContent, /kald etterheving/, 'nøstet i18n-param er slått opp');
    assert.equal(document.getElementById('bulk-time').value, '6', 'klampet til feltets maks');

    // Nok surdeig: anbefalingen er innenfor området, og hintet forsvinner.
    inoc.value = '40';
    fire(window, inoc, 'input');
    assert.equal(note.hidden, true);
    assert.equal(note.textContent, '');
  } finally {
    close();
  }
});

test('legg til tilsetning: ny rad, ingrediensrad og mer vann', async () => {
  const { window, document, close } = await loadPage();
  try {
    const waterBefore = document.getElementById('water-amount').textContent;
    fire(window, document.getElementById('add-addin-btn'), 'click');

    assert.equal(document.querySelectorAll('#addin-list .flour-row').length, 1);
    const out = document.querySelector('#addin-ingredients .ingredient');
    assert.match(out.textContent, /Havregryn/);
    assert.match(out.textContent, /10%/);
    assert.notEqual(document.getElementById('water-amount').textContent, waterBefore);
  } finally {
    close();
  }
});

test('tilsetning: glideren stopper ved taket for summen', async () => {
  const { window, document, close } = await loadPage();
  try {
    const add = document.getElementById('add-addin-btn');
    fire(window, add, 'click');
    fire(window, add, 'click');
    const sliders = document.querySelectorAll('#addin-list .flour-slider');
    sliders[0].value = '45';
    fire(window, sliders[0], 'input');
    assert.equal(sliders[0].value, '40', 'den andre har 10 %, så taket på 50 gir 40');
    assert.equal(window.getComputedStyle(add).display, 'none');
  } finally {
    close();
  }
});

test('kjøkkenmaskin: bulkhevingen kan gå under 4 t, og løftes igjen for eltefri', async () => {
  const { window, document, close } = await loadPage();
  try {
    const slider = document.getElementById('rise-time');
    fire(window, document.querySelector('button[data-method="mixer"]'), 'click');
    assert.equal(slider.min, '1');
    slider.value = '2';
    fire(window, slider, 'input');
    assert.equal(document.getElementById('time-value').textContent, '2');
    assert.match(document.getElementById('plan-steps').textContent, /elting/i);
    assert.equal(window.getComputedStyle(document.getElementById('water-temp-inline')).display, 'none');

    fire(window, document.querySelector('button[data-method="noKnead"]'), 'click');
    assert.equal(slider.min, '4');
    assert.equal(document.getElementById('time-value').textContent, '4');
    assert.doesNotMatch(document.getElementById('plan-steps').textContent, /elting/i);
  } finally {
    close();
  }
});

test('kjøkkenmaskin: kort bulkheving overlever omstart', async () => {
  const { document, close } = await loadPage({ seedState: { method: 'mixer', riseHours: 2 } });
  try {
    assert.equal(document.getElementById('rise-time').value, '2');
    assert.equal(document.getElementById('time-value').textContent, '2');
  } finally {
    close();
  }
});
