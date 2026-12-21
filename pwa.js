/* Giliran Sihat: app (PWA) layer. Bottom tab bar + "Lagi" sheet on phones,
   install hint, and service worker registration. Works alongside index.html's
   own render(): it mirrors #tabs, #role and the language buttons, and clicks
   the original controls so all app logic stays in one place. */
(() => {
  const $ = s => document.querySelector(s);
  const T = (ms, en) => (document.documentElement.lang === 'en' ? en : ms);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (standalone) document.body.classList.add('gs-app');

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }

  /* ---------- bottom tab bar ---------- */
  const MAIN = [
    ['portal', 'ph-device-mobile', 'Portal', 'Portal'],
    ['kaunter', 'ph-identification-card', 'Kaunter', 'Counter'],
    ['bilik', 'ph-door-open', 'Bilik', 'Rooms'],
    ['tv', 'ph-television-simple', 'TV', 'TV']
  ];
  const tab = document.createElement('nav');
  tab.id = 'gsTab';
  tab.setAttribute('aria-label', 'Menu');
  document.body.appendChild(tab);

  const more = document.createElement('div');
  more.id = 'gsMore';
  more.setAttribute('aria-hidden', 'true');
  document.body.appendChild(more);

  const inst = document.createElement('div');
  inst.id = 'gsInstall';
  inst.setAttribute('role', 'region');
  document.body.appendChild(inst);

  let sheetOpen = false;
  const current = () => $('#tabs a[aria-current=page]')?.getAttribute('href')?.slice(1) || 'portal';
  const badge = () => $('#tabs a[href="#kaunter"] .badge')?.textContent || '';

  function paintTab() {
    const cur = current();
    const inMore = !MAIN.some(m => m[0] === cur);
    tab.innerHTML = MAIN.map(([k, ic, ms, en]) => {
      const on = k === cur;
      const b = k === 'kaunter' && badge() ? `<span class="badge">${badge()}</span>` : '';
      return `<a href="#${k}"${on ? ' aria-current="page"' : ''}><i class="ph${on ? '-fill' : ''} ${ic}"></i>${T(ms, en)}${b}</a>`;
    }).join('') +
      `<button type="button" data-gs-more aria-expanded="${sheetOpen}"${inMore ? ' aria-current="page"' : ''}><i class="ph${inMore || sheetOpen ? '-fill' : ''} ph-dots-three-circle"></i>${T('Lagi', 'More')}</button>`;
  }

  function paintMore() {
    const cur = current();
    const links = [...document.querySelectorAll('#tabs a')].filter(a => !MAIN.some(m => '#' + m[0] === a.getAttribute('href')));
    const role = $('#role');
    const lang = document.documentElement.lang === 'en' ? 'en' : 'ms';
    more.innerHTML = `<div class="scrim" data-gs-close></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${T('Lagi', 'More')}">
      <div class="grab"></div>
      <h3>${T('Lagi', 'More')}</h3>
      <div class="grp">${links.map(a => {
        const k = a.getAttribute('href');
        const ic = a.querySelector('i')?.className || 'ph ph-circle';
        return `<a class="row" href="${k}"${k === '#' + cur ? ' aria-current="page"' : ''}><i class="${ic}"></i>${a.textContent.trim()}<i class="ph ph-caret-right sp"></i></a>`;
      }).join('')}</div>
      <div class="grp">
        <label class="row"><i class="ph ph-user-switch"></i>${T('Cuba sebagai', 'Try as')}<select data-gs-role>${role ? role.innerHTML : ''}</select></label>
        <div class="row"><i class="ph ph-translate"></i>${T('Bahasa', 'Language')}<span class="seg2"><button type="button" data-gs-lang="ms" aria-pressed="${lang === 'ms'}">BM</button><button type="button" data-gs-lang="en" aria-pressed="${lang === 'en'}">EN</button></span></div>
        <button class="row" type="button" data-gs-click="#fast"><i class="ph ph-fast-forward"></i>${T('Cepatkan masa +15 min', 'Skip ahead 15 min')}<span class="sp">${$('#clock .clock')?.textContent || ''}</span></button>
        <button class="row" type="button" data-gs-click="#reset"><i class="ph ph-arrow-counter-clockwise"></i>${T('Set semula data demo', 'Reset demo data')}</button>
      </div>
      ${standalone ? '' : `<div class="grp"><button class="row" type="button" data-gs-install><i class="ph ph-download-simple"></i>${T('Pasang sebagai aplikasi', 'Install as an app')}<i class="ph ph-caret-right sp"></i></button></div>`}
      <p class="fine">${$('#foot')?.textContent || ''}</p>
    </div>`;
    if (role) more.querySelector('[data-gs-role]').value = role.value;
  }

  function openSheet(on) {
    sheetOpen = on;
    if (on) paintMore();
    more.classList.toggle('on', on);
    more.setAttribute('aria-hidden', String(!on));
    document.body.classList.toggle('gs-sheet', on);
    paintTab();
  }

  /* ---------- install hint ---------- */
  let deferred = null;
  const DISMISS = 'giliran-sihat-install-hidden';
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; showInstall(); });
  addEventListener('appinstalled', () => { inst.classList.remove('on'); document.body.classList.remove('gs-inst'); deferred = null; });

  function showInstall(force) {
    if (standalone) return;
    if (!force && (localStorage.getItem(DISMISS) || !matchMedia('(max-width:640px)').matches)) return;
    if (!force && !ios && !deferred) return;
    const share = '<i class="ph ph-export ios" aria-label="Kongsi"></i>';
    const msg = deferred
      ? T('Pasang di skrin utama. Buka terus seperti aplikasi, boleh guna tanpa internet.', 'Add it to your home screen. Opens like an app and works offline.')
      : ios
        ? T(`Tekan ${share} <b style="display:inline">Kongsi</b>, kemudian <b style="display:inline">Tambah ke Skrin Utama</b>.`, `Tap ${share} <b style="display:inline">Share</b>, then <b style="display:inline">Add to Home Screen</b>.`)
        : T('Buka menu pelayar, kemudian pilih <b style="display:inline">Pasang aplikasi</b> atau <b style="display:inline">Tambah ke skrin utama</b>.', 'Open the browser menu, then choose <b style="display:inline">Install app</b> or <b style="display:inline">Add to Home screen</b>.');
    inst.innerHTML = `<img src="/icons/apple-touch-icon.png" alt=""><p><b>${T('Pasang Giliran Sihat', 'Install Giliran Sihat')}</b>${msg}</p>${deferred ? `<button class="go" type="button" data-gs-prompt>${T('Pasang', 'Install')}</button>` : ''}<button class="x" type="button" data-gs-hide aria-label="${T('Tutup', 'Close')}"><i class="ph ph-x"></i></button>`;
    inst.classList.add('on');
    document.body.classList.add('gs-inst');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-gs-more],[data-gs-close],[data-gs-lang],[data-gs-click],[data-gs-install],[data-gs-prompt],[data-gs-hide],#gsMore a.row');
    if (!el) return;
    const d = el.dataset;
    if ('gsMore' in d) return openSheet(!sheetOpen);
    if ('gsClose' in d) return openSheet(false);
    if (el.matches('#gsMore a.row')) return openSheet(false);
    if (d.gsLang) { $('#lang-' + d.gsLang)?.click(); return paintMore(); }
    if (d.gsClick) { $(d.gsClick)?.click(); return openSheet(false); }
    if ('gsInstall' in d) {
      openSheet(false);
      if (deferred) { deferred.prompt(); deferred.userChoice.finally(() => { deferred = null; }); }
      else showInstall(true);
      return;
    }
    if ('gsPrompt' in d && deferred) { deferred.prompt(); deferred.userChoice.finally(() => { deferred = null; inst.classList.remove('on'); document.body.classList.remove('gs-inst'); }); return; }
    if ('gsHide' in d) { inst.classList.remove('on'); document.body.classList.remove('gs-inst'); try { localStorage.setItem(DISMISS, '1'); } catch (x) {} }
  });
  document.addEventListener('change', e => {
    if (!e.target.matches('[data-gs-role]')) return;
    const r = $('#role');
    if (!r) return;
    r.value = e.target.value;
    r.dispatchEvent(new Event('change', { bubbles: true }));
    openSheet(false);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOpen) openSheet(false); });
  addEventListener('hashchange', () => sheetOpen && openSheet(false));

  /* index.html re-renders #tabs on every change: mirror it */
  const tabs = $('#tabs');
  if (tabs) new MutationObserver(() => { paintTab(); if (sheetOpen) paintMore(); }).observe(tabs, { childList: true, subtree: true, characterData: true });
  paintTab();
  setTimeout(() => showInstall(false), 2500);
})();
