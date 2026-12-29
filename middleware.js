// Kunci kata laluan untuk demo Giliran Sihat. Dijalankan sebelum mana-mana fail laman dihantar.
// Kata laluan TIDAK disimpan di sini. Ia dibaca daripada pemboleh ubah persekitaran DEMO_PASSWORD di Vercel.
// Jika pemboleh ubah itu tiada, demo kekal terkunci. Ujian: ujian/kunci.js
// Suis: DEMO_LOCK=off di Vercel membuka demo tanpa kata laluan. Nilai lain, atau tiada nilai, bermakna terkunci.
const SW_PADAM = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);await self.registration.unregister()})()))";
const HARI = 7, NAMA = '__Host-giliran-sihat-demo', LAMBAT = 700, MAKS = 200;
const enc = new TextEncoder();

const teks = {
  ms: { tajuk: 'Sekarang giliran anda.', ayat: 'Masukkan kata laluan yang kami beri untuk membuka demo klinik ini.', label: 'Kata laluan', lihat: 'Tunjuk', sorok: 'Sorok', butang: 'Buka demo', tunggu: 'Menyemak', salah: 'Kata laluan itu tidak betul. Semak dan cuba lagi.', gagal: 'Kata laluan tidak dapat disemak. Semak sambungan anda dan cuba lagi.', tiada: 'Demo ini belum dibuka. Sila hubungi kami untuk masa tayangan.', bawah: 'Semua data ialah data contoh. Demo oleh AR EENERGY.', lain: 'English', kod: 'en' },
  en: { tajuk: 'It is your turn now.', ayat: 'Enter the password we gave you to open this clinic demo.', label: 'Password', lihat: 'Show', sorok: 'Hide', butang: 'Open the demo', tunggu: 'Checking', salah: 'That password is not right. Check it and try again.', gagal: 'We could not check the password. Check your connection and try again.', tiada: 'This demo is not open yet. Please ask us for a time to see it.', bawah: 'All data is sample data. A demo by AR EENERGY.', lain: 'Bahasa Melayu', kod: 'ms' },
};

const kunci = (rahsia) => crypto.subtle.importKey('raw', enc.encode(rahsia), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const heks = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const bait = (h) => new Uint8Array((h.match(/../g) ?? []).map((x) => parseInt(x, 16)));

// Kedua-dua nilai ditandatangani dahulu, jadi masa semakan tidak membocorkan huruf yang betul.
async function sama(a, b) {
  const k = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return crypto.subtle.verify('HMAC', k, await crypto.subtle.sign('HMAC', k, enc.encode(a)), enc.encode(b));
}

async function buatTiket(rahsia) {
  const tamat = Math.floor(Date.now() / 1000) + HARI * 86400;
  return tamat + '.' + heks(await crypto.subtle.sign('HMAC', await kunci(rahsia), enc.encode('giliran-sihat-demo|' + tamat)));
}

async function tiketSah(kuki, rahsia) {
  const nilai = (kuki || '').split(/;\s*/).find((c) => c.startsWith(NAMA + '='))?.slice(NAMA.length + 1);
  const m = /^(\d{10})\.([0-9a-f]{64})$/.exec(nilai || '');
  if (!m || +m[1] * 1000 < Date.now()) return false;
  return crypto.subtle.verify('HMAC', await kunci(rahsia), bait(m[2]), enc.encode('giliran-sihat-demo|' + m[1]));
}

const kepala = (tambah = {}) => ({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'no-referrer', ...tambah });
const terus = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export default async function middleware(request) {
  if (process.env.DEMO_LOCK === 'off') return new Response(null, { headers: { 'x-middleware-next': '1', 'X-Robots-Tag': 'noindex, nofollow' } });
  const url = new URL(request.url), rahsia = process.env.DEMO_PASSWORD || '';
  if (rahsia && await tiketSah(request.headers.get('cookie'), rahsia)) return terus();
  // Ikon dan manifest tidak rahsia, dan telefon memintanya tanpa kuki semasa memasang aplikasi.
  if (/^\/(manifest\.webmanifest|icons\/[\w-]+\.(svg|png))$/.test(url.pathname)) return terus();
  // Salinan luar talian yang lama dipadam: pelayar menerima sw.js ini selagi tiada kata laluan yang sah.
  if (url.pathname === '/sw.js') return new Response(SW_PADAM, { headers: kepala({ 'Content-Type': 'text/javascript' }) });

  const lg = url.searchParams.get('lang') === 'en' ? 'en' : 'ms', skrip = request.headers.get('x-demo') === '1';
  if (request.method === 'POST' && rahsia) {
    let cuba = '';
    try { cuba = String((await request.formData()).get('password') || ''); } catch { /* bukan borang: dikira salah */ }
    if (cuba && cuba.length <= MAKS && await sama(cuba, rahsia)) {
      // Alamat balik mesti kekal di laman ini, jadi garis condong di hadapan dijadikan satu.
      const balik = url.pathname.replace(/^[/\\]+/, '/') + url.search;
      return new Response(null, { status: skrip ? 204 : 303, headers: kepala({ 'Set-Cookie': `${NAMA}=${await buatTiket(rahsia)}; Path=/; Max-Age=${HARI * 86400}; HttpOnly; Secure; SameSite=Lax`, ...(skrip ? {} : { Location: balik }) }) });
    }
    await new Promise((r) => setTimeout(r, LAMBAT));
    return skrip ? new Response(null, { status: 401, headers: kepala() }) : halaman(lg, 'salah');
  }
  // Gambar, skrip dan data tidak perlu halaman penuh.
  if (!skrip && request.method === 'GET' && /\.(?!html$)[a-z0-9]+$/i.test(url.pathname)) return new Response(null, { status: 401, headers: kepala() });
  return halaman(lg, rahsia ? '' : 'tiada');
}

const gaya = `
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;padding:22px clamp(16px,3vw,44px);font-size:17px;line-height:1.5}
header,footer{display:flex;justify-content:space-between;align-items:center;gap:16px;position:relative}
header b{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:650}
header svg{width:34px;height:34px;flex:none}
a{color:inherit;text-underline-offset:4px;padding:10px 0}
footer{font-size:15px}
main{position:relative;align-self:center;width:100%;max-width:1160px;margin:auto;padding:36px 0;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(300px,430px);gap:clamp(32px,6vw,96px);align-items:center}
h1{font-size:clamp(44px,6.4vw,92px);line-height:1.02;letter-spacing:-.03em;font-weight:650;text-wrap:balance}
.kad{position:relative;padding:28px}
.kad p.ay{margin-bottom:20px;text-wrap:pretty}
label{display:block;font-weight:600;margin-bottom:6px}
.kt{position:relative}
input{width:100%;height:54px;padding:0 88px 0 16px;font:inherit;color:inherit;border:1.5px solid;border-radius:12px}
button{font:inherit;font-weight:600;cursor:pointer;touch-action:manipulation}
#lh{position:absolute;right:6px;top:5px;height:44px;padding:0 12px;border:0;background:none;color:inherit;text-decoration:underline;text-underline-offset:4px}
.bk{width:100%;min-height:54px;border:0;border-radius:12px;transition:transform .16s cubic-bezier(.23,1,.32,1)}
.bk:active{transform:scale(.98)}
.bk[aria-disabled]{opacity:.75}
.er{font-weight:600;font-size:16px;min-height:24px;margin:8px 0 12px}
.lukis{position:absolute;pointer-events:none}
:focus-visible{outline:3px solid;outline-offset:2px}
@media(prefers-reduced-motion:no-preference){h1,.kad{animation:m .6s cubic-bezier(.23,1,.32,1) backwards}.kad{animation-delay:.08s}@keyframes m{from{transform:translateY(16px)}}}
@media(max-width:820px){main{grid-template-columns:1fr;gap:24px;padding:26px 0;align-content:center}h1{font-size:clamp(38px,11.5vw,72px)}.kad{padding:22px 20px}}
/* Rupa Giliran Sihat */
body{background:radial-gradient(1100px 700px at 10% -10%,#f7f7f8,#0000 60%),radial-gradient(900px 700px at 110% 110%,#d6d6da,#0000 60%),#e6e6e8;color:#1c1c1e;font-family:Figtree,system-ui,sans-serif}
h1{font-family:Newsreader,Georgia,serif;font-weight:400;font-size:clamp(52px,7.6vw,112px)}
header b{font-family:Newsreader,Georgia,serif;font-weight:500;font-size:22px}
.kad{padding:84px 28px 28px;border-radius:20px;background:linear-gradient(180deg,#fcfcfd,#f2f2f4);filter:drop-shadow(0 18px 22px #00000024);-webkit-mask:radial-gradient(circle 11px at 0 62px,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 62px,#0000 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 62px,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 62px,#0000 98%,#000) right/51% 100% no-repeat}
.kad:before{content:"A 012";position:absolute;left:28px;top:14px;font:500 28px/1.2 Newsreader,Georgia,serif;color:#a93a28}
.kad:after{content:"";position:absolute;left:22px;right:22px;top:61px;border-top:2px dashed #c4c4ca}
input{background:#fff;border-color:#808086;border-radius:14px}
.bk{background:linear-gradient(180deg,#3a3a3c,#1c1c1e);color:#fff;border-radius:99px}
.er{color:#a82019}
:focus-visible{outline-color:#1c1c1e}
@media(max-width:820px){.kad{padding:80px 20px 22px}}`;

function halaman(lg, keadaan) {
  const t = teks[lg], nonce = heks(crypto.getRandomValues(new Uint8Array(12)));
  const csp = `default-src 'none'; style-src 'nonce-${nonce}' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self'`;
  const borang = keadaan === 'tiada' ? `<p class="er">${t.tiada}</p>` : `<p class="ay">${t.ayat}</p><form method="post" data-t="${t.tunggu}" data-s="${t.salah}" data-g="${t.gagal}">
<label for="pw">${t.label}</label>
<div class="kt"><input id="pw" name="password" type="password" required maxlength="${MAKS}" autocomplete="current-password" autocapitalize="none" spellcheck="false" aria-describedby="er"${keadaan === 'salah' ? ' aria-invalid="true"' : ''}><button id="lh" type="button" data-a="${t.lihat}" data-b="${t.sorok}" hidden>${t.lihat}</button></div>
<p class="er" id="er" role="alert">${keadaan === 'salah' ? t.salah : ''}</p>
<button class="bk">${t.butang}</button></form>`;
  return new Response(`<!doctype html><html lang="${lg}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#e6e6e8"><title>Giliran Sihat · ${t.label}</title>
<link rel="icon" href="data:,"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..700&family=Newsreader:opsz,wght@6..72,400..500&display=swap">
<style nonce="${nonce}">${gaya}</style></head>
<body><header><b><svg aria-hidden="true" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#2c2c2e"/><g transform="translate(17 17) scale(2.75)"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="#fff"/><path d="M4 12h4l1.6-3 2.4 6 1.8-3H20" fill="none" stroke="#D4543F" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>Giliran Sihat</b><a id="bh" href="?lang=${t.kod}" lang="${t.kod}" hreflang="${t.kod}">${t.lain}</a></header>
<main><h1>${t.tajuk}</h1><div class="kad">${borang}</div></main><footer>${t.bawah}</footer>
<script nonce="${nonce}">(()=>{const $=q=>document.querySelector(q),f=$('form'),bh=$('#bh');
if('serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(r=>r.forEach(x=>x.unregister()));if(window.caches)caches.keys().then(k=>k.forEach(x=>caches.delete(x)));
if(bh)bh.onclick=()=>{bh.href=bh.getAttribute('href').split('#')[0]+location.hash};
if(!f)return;const i=$('#pw'),l=$('#lh'),e=$('#er'),b=$('.bk'),asal=b.textContent;let sibuk=false;
l.hidden=false;l.onclick=()=>{const s=i.type==='password';i.type=s?'text':'password';l.textContent=s?l.dataset.b:l.dataset.a;i.focus()};
f.onsubmit=async v=>{v.preventDefault();if(sibuk)return;sibuk=true;b.setAttribute('aria-disabled','true');b.textContent=f.dataset.t;e.textContent='';i.removeAttribute('aria-invalid');let k='g';
try{const r=await fetch(location.pathname+location.search,{method:'POST',headers:{'x-demo':'1'},body:new URLSearchParams({password:i.value})});if(r.status===204){location.reload();return}if(r.status===401)k='s'}catch(x){}
sibuk=false;b.removeAttribute('aria-disabled');b.textContent=asal;e.textContent=f.dataset[k];if(k==='s'){i.setAttribute('aria-invalid','true');i.select()}i.focus()}})()</script></body></html>`, { status: 401, headers: kepala({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp }) });
}
