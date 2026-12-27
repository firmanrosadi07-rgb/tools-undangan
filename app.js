'use strict';
/* ============================================================
   Tools Undangan — aplikasi statis (tanpa server/database)
   Data tersimpan di localStorage key: toolsUndangan.v1
   Tautan tamu: #/u/<JSON base64url> + ?to=Nama Tamu
   ============================================================ */
var LS_KEY = 'toolsUndangan.v1';

/* ---------- helper umum ---------- */
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function uid(){ return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function $(sel, root){ return (root || document).querySelector(sel); }
function $all(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function toast(msg){
  var t = $('#toast'); if(!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('show'); }, 2800);
}
function copyText(txt, msg){
  function done(){ toast(msg || 'Disalin.'); }
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(done, function(){ fallbackCopy(txt); done(); });
  } else { fallbackCopy(txt); done(); }
}
function fallbackCopy(txt){
  var ta = document.createElement('textarea');
  ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch(e){}
  document.body.removeChild(ta);
}

/* ---------- format tanggal Indonesia ---------- */
// (dipindah ke blok __PURE__ di bawah — dipakai invitationText)

/* Fungsi murni di bawah ini tidak memakai DOM — bisa diuji
   langsung dengan Node (lihat README bagian Verifikasi). */
// __PURE_START__
var HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function fmtDate(iso){
  if(!iso) return '-';
  var p = iso.split('-'); if(p.length !== 3) return iso;
  var d = new Date(+p[0], +p[1] - 1, +p[2]);
  if(isNaN(d.getTime())) return iso;
  return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
}
function fmtDateShort(iso){
  if(!iso) return '-';
  var p = iso.split('-'); if(p.length !== 3) return iso;
  return (+p[2]) + ' ' + BULAN[+p[1] - 1] + ' ' + p[0];
}
function fmtJam(jam){
  if(!jam) return '';
  var p = jam.split(':');
  return p[0] + '.' + (p[1] || '00') + ' WIB';
}
function utf8ToB64url(str){
  var bytes = new TextEncoder().encode(str);
  var bin = ''; var CH = 0x8000;
  for (var i = 0; i < bytes.length; i += CH){
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlToUtf8(b64){
  var s = String(b64).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  var bin = atob(s);
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function encodeInvitation(inv){ return utf8ToB64url(JSON.stringify(inv)); }
function decodeInvitation(str){ return JSON.parse(b64urlToUtf8(str)); }
function normalizeWa(num){
  var d = String(num || '').replace(/\D/g, '');
  if(!d) return '';
  if(d.indexOf('62') === 0) return d;
  if(d.charAt(0) === '0') return '62' + d.slice(1);
  return '62' + d;
}
function waLink(num, text){ return 'https://wa.me/' + normalizeWa(num) + '?text=' + encodeURIComponent(text); }
function calendarLink(inv){
  // Google Calendar: acara akad
  function dt(iso, jam){
    var p = (iso || '').split('-'); if(p.length !== 3) return null;
    var j = (jam || '08:00').split(':');
    var d = new Date(+p[0], +p[1] - 1, +p[2], +(j[0] || 8), +(j[1] || 0));
    function pad(n){ return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  }
  var start = dt(inv.akadTanggal, inv.akadJam); if(!start) return '';
  var end = dt(inv.akadTanggal, inv.akadJam) || start;
  var q = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Pernikahan ' + (inv.priaNama || '') + ' & ' + (inv.wanitaNama || ''),
    dates: start + '/' + end,
    details: 'Akad nikah ' + (inv.priaNama || '') + ' & ' + (inv.wanitaNama || ''),
    location: inv.akadTempat || ''
  });
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}
function invitationText(inv, guestName, link){
  var L = [];
  if(guestName) L.push('Kepada Yth.', 'Bapak/Ibu/Saudara/i ' + guestName, '');
  L.push('Assalamu\u2019alaikum warahmatullahi wabarakatuh,', '');
  if(inv.quote) L.push('\u201C' + inv.quote + '\u201D', '');
  L.push('Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i pada acara pernikahan kami:', '');
  L.push((inv.priaNama || 'Mempelai Pria') + ' & ' + (inv.wanitaNama || 'Mempelai Wanita'), '');
  if(inv.priaNama || inv.wanitaNama){
    L.push((inv.priaNama || '') + (inv.priaAyah || inv.priaIbu ? ' — Putra dari Bpk. ' + (inv.priaAyah || '-') + ' & Ibu ' + (inv.priaIbu || '-') : ''));
    L.push((inv.wanitaNama || '') + (inv.wanitaAyah || inv.wanitaIbu ? ' — Putri dari Bpk. ' + (inv.wanitaAyah || '-') + ' & Ibu ' + (inv.wanitaIbu || '-') : ''));
    L.push('');
  }
  L.push('AKAD NIKAH');
  L.push(fmtDate(inv.akadTanggal) + ' | ' + fmtJam(inv.akadJam));
  L.push(inv.akadTempat || '-');
  if(inv.akadMaps) L.push(inv.akadMaps);
  L.push('');
  L.push('RESEPSI');
  L.push(fmtDate(inv.resepsiTanggal || inv.akadTanggal) + ' | ' + fmtJam(inv.resepsiJam));
  L.push(inv.resepsiTempat || '-');
  if(inv.resepsiMaps) L.push(inv.resepsiMaps);
  L.push('');
  if(inv.danaNomor || (inv.rekening && inv.rekening.length)){
    L.push('AMPLOP DIGITAL');
    if(inv.danaNomor) L.push('DANA: ' + inv.danaNomor + (inv.danaNama ? ' (' + inv.danaNama + ')' : ''));
    (inv.rekening || []).forEach(function(r){ if(r.nomor) L.push(r.bank + ': ' + r.nomor + (r.nama ? ' (' + r.nama + ')' : '')); });
    L.push('');
  }
  if(link) L.push('Lihat undangan lengkapnya di sini:', link, '');
  L.push('Kehadiran Bapak/Ibu/Saudara/i merupakan suatu kehormatan dan kebahagiaan bagi kami.', 'Terima kasih.');
  return L.join('\n');
}
// __PURE_END__

/* ---------- tema ---------- */
var THEMES = [
  { id: 'minimalis', label: 'Minimalis Modern', page: '#fdfdfa' },
  { id: 'floral', label: 'Floral Watercolor', page: '#fff7f8' },
  { id: 'jawa', label: 'Adat Jawa', page: '#fbf3e4' },
  { id: 'syari', label: 'Islami / Syar\u2019i', page: '#f2f9f4' },
  { id: 'sunda', label: 'Adat Sunda', page: '#f0f7f4' },
  { id: 'luxury', label: 'Dark Luxury / Emas', page: '#170a2b' }
];
function themeLabel(id){ var t = THEMES.filter(function(x){ return x.id === id; })[0]; return t ? t.label : id; }
function themePage(id){ var t = THEMES.filter(function(x){ return x.id === id; })[0]; return t ? t.page : '#ffffff'; }

/* ---------- data ---------- */
function blankInvitation(){
  return {
    id: uid(), tema: 'luxury',
    priaNama: '', priaAyah: '', priaIbu: '',
    wanitaNama: '', wanitaAyah: '', wanitaIbu: '',
    quote: '',
    akadTanggal: '', akadJam: '08:00', akadTempat: '', akadMaps: '',
    resepsiTanggal: '', resepsiJam: '11:00', resepsiTempat: '', resepsiMaps: '',
    cover: '', galeri: [], musik: '',
    danaNama: '', danaNomor: '',
    rekening: [], loveStory: [],
    ownerWa: '', tamu: [],
    dibuat: Date.now()
  };
}
function demoInvitation(){
  var d = blankInvitation();
  d.tema = 'luxury';
  d.priaNama = 'Rizky Pratama'; d.priaAyah = 'Bambang Sutrisno'; d.priaIbu = 'Siti Maryam';
  d.wanitaNama = 'Andini Rahmawati'; d.wanitaAyah = 'Dedi Kurniawan'; d.wanitaIbu = 'Ratna Dewi';
  d.quote = 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. (QS. Ar-Rum: 21)';
  d.akadTanggal = '2027-02-13'; d.akadJam = '08:00';
  d.akadTempat = 'Masjid Agung Sukabumi, Kota Sukabumi';
  d.akadMaps = 'https://maps.google.com/?q=Masjid+Agung+Sukabumi';
  d.resepsiTanggal = '2027-02-13'; d.resepsiJam = '11:00';
  d.resepsiTempat = 'Aula Serbaguna Sukabumi, Kota Sukabumi';
  d.resepsiMaps = 'https://maps.google.com/?q=Aula+Serbaguna+Sukabumi';
  d.cover = 'https://picsum.photos/seed/nikah-andini-rizky/900/1400';
  d.galeri = [
    'https://picsum.photos/seed/galeri-a1/600/600',
    'https://picsum.photos/seed/galeri-a2/600/600',
    'https://picsum.photos/seed/galeri-a3/600/600',
    'https://picsum.photos/seed/galeri-a4/600/600'
  ];
  d.musik = '';
  d.danaNama = 'Rizky Pratama'; d.danaNomor = '081234567890';
  d.rekening = [{ bank: 'BCA', nomor: '1234567890', nama: 'Rizky Pratama' }];
  d.loveStory = [
    { judul: 'Pertemuan Pertama', isi: 'Kami bertemu di sebuah acara keluarga pada tahun 2023. Dari obrolan singkat itu, semuanya bermula.' },
    { judul: 'Lamaran', isi: 'Pada awal 2026, Rizky datang bersama keluarga untuk melamar Andini. Dengan restu kedua orang tua, kami mantap melangkah ke jenjang pernikahan.' }
  ];
  d.ownerWa = '6281234567890';
  d.tamu = [
    { id: uid(), nama: 'Budi Santoso', nomor: '081234567891' },
    { id: uid(), nama: 'Siti Aminah', nomor: '081234567892' }
  ];
  return d;
}

/* ---------- state (localStorage) ---------- */
function loadState(){
  try{
    var raw = localStorage.getItem(LS_KEY);
    if(raw){ var st = JSON.parse(raw); if(st && Array.isArray(st.invitations)) return st; }
  }catch(e){}
  return null;
}
function saveState(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }catch(e){ toast('Gagal menyimpan (penyimpanan penuh?).'); } }
var state = loadState();
if(!state){ state = { invitations: [demoInvitation()] }; saveState(); }
function findInv(id){ return state.invitations.filter(function(x){ return x.id === id; })[0] || null; }

/* ---------- tautan undangan ---------- */
function pageBase(){ return location.href.split('#')[0].split('?')[0]; }
function invitationLink(inv, guestName){
  var base = pageBase();
  var q = guestName ? '?to=' + encodeURIComponent(guestName) : '';
  return base + q + '#/u/' + encodeInvitation(inv);
}

/* ---------- router ---------- */
function route(){
  document.body.style.background = '';
  var hash = location.hash || '';
  var params = new URLSearchParams(location.search);
  var to = params.get('to') || '';
  if(hash.indexOf('#/u/') === 0){
    var data = hash.slice(4);
    try{ var inv = decodeInvitation(data); renderGuest(inv, to); }
    catch(e){ renderError('Tautan undangan tidak valid atau rusak.'); }
    return;
  }
  if(hash.indexOf('#/edit/') === 0){ renderBuilder(hash.slice(7)); return; }
  if(hash === '#/new'){ renderBuilder(null); return; }
  renderDashboard();
}
window.addEventListener('hashchange', route);

/* ---------- dashboard ---------- */
function renderDashboard(){
  editing = null;
  document.body.style.background = '';
  var app = $('#app');
  var cards = state.invitations.map(function(inv){
    var link = invitationLink(inv);
    var coverHtml = inv.cover
      ? '<img src="' + esc(inv.cover) + '" alt="" onerror="this.style.display=\'none\'">'
      : '';
    return '' +
    '<article class="card" data-id="' + esc(inv.id) + '">' +
      '<div class="card-cover">' + coverHtml + '<span class="theme-tag">' + esc(themeLabel(inv.tema)) + '</span></div>' +
      '<div class="card-body">' +
        '<h3>' + esc(inv.priaNama || 'Mempelai Pria') + ' &amp; ' + esc(inv.wanitaNama || 'Mempelai Wanita') + '</h3>' +
        '<div class="card-meta">' + esc(fmtDate(inv.akadTanggal)) + ' &bull; ' + esc(inv.akadTempat || '-') + '<br>' +
        esc(inv.tamu.length) + ' tamu &bull; Dibuat ' + esc(new Date(inv.dibuat).toLocaleDateString('id-ID')) + '</div>' +
        '<div class="card-actions">' +
          '<a class="btn btn-dark btn-sm" href="' + esc(link) + '" target="_blank" rel="noopener">Lihat Undangan</a>' +
          '<button class="btn btn-outline btn-sm" data-action="copy-link" data-id="' + esc(inv.id) + '">Salin Tautan Undangan</button>' +
          '<button class="btn btn-outline btn-sm" data-action="edit" data-id="' + esc(inv.id) + '">Edit</button>' +
          '<button class="btn btn-outline btn-sm" data-action="dup" data-id="' + esc(inv.id) + '">Duplikat</button>' +
          '<button class="btn btn-danger btn-sm" data-action="del" data-id="' + esc(inv.id) + '">Hapus</button>' +
          '<button class="btn btn-wa btn-sm" data-action="wa-full" data-id="' + esc(inv.id) + '">Kirim ke WhatsApp &mdash; Isi Undangan Utuh</button>' +
          '<button class="btn btn-wa btn-sm" data-action="wa-pdf" data-id="' + esc(inv.id) + '">Kirim PDF Undangan ke WhatsApp</button>' +
          '<button class="btn btn-outline btn-sm" data-action="pdf" data-id="' + esc(inv.id) + '">Unduh PDF</button>' +
          '<button class="btn btn-outline btn-sm" data-action="copy-text" data-id="' + esc(inv.id) + '">Salin Teks Undangan</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }).join('');
  app.innerHTML =
    '<header class="topbar"><div class="topbar-inner">' +
      '<div class="brandline">Tools Undangan</div>' +
      '<h1>Undangan Digital</h1>' +
      '<p>Buat undangan pernikahan, kelola daftar tamu, dan bagikan lewat WhatsApp. Data tersimpan di browser ini saja (tanpa server).</p>' +
    '</div></header>' +
    '<main class="wrap">' +
      '<div class="toolbar">' +
        '<a class="btn" href="#/new">+ Buat Undangan Baru</a>' +
        '<span class="spacer"></span>' +
        '<span class="muted">' + state.invitations.length + ' undangan</span>' +
      '</div>' +
      (state.invitations.length
        ? '<div class="grid">' + cards + '</div>'
        : '<div class="empty"><h3>Belum ada undangan</h3><p>Klik &ldquo;Buat Undangan Baru&rdquo; untuk membuat undangan pertama Anda.</p></div>') +
      '<div class="footer-note">Undangan demo &ldquo;Andini &amp; Rizky&rdquo; sudah tersedia sebagai contoh. ' +
      'Hapus bila tidak diperlukan. <a href="README.md" target="_blank" rel="noopener">Panduan penggunaan (README)</a></div>' +
    '</main>';
}

/* ---------- print / PDF ---------- */
function printInvitation(inv, mode){
  var root = $('#print-root');
  root.innerHTML = guestHTML(inv, '', { forPrint: true });
  document.body.classList.add('printing');
  function after(){
    document.body.classList.remove('printing');
    window.removeEventListener('afterprint', after);
    if(mode === 'wa') toast('PDF tersimpan. Buka file PDF-nya, lalu bagikan ke WhatsApp dari galeri/file Anda.');
    else toast('Di dialog print, pilih "Save as PDF".');
  }
  window.addEventListener('afterprint', after);
  toast(mode === 'wa' ? 'Membuka dialog print — pilih "Save as PDF", lalu bagikan PDF-nya ke WhatsApp.' : 'Membuka dialog print — pilih "Save as PDF".');
  setTimeout(function(){ window.print(); }, 450);
}

/* ---------- aksi dashboard (delegasi klik) ---------- */
document.addEventListener('click', function(ev){
  var el = ev.target.closest('[data-action]');
  if(!el) return;
  var action = el.getAttribute('data-action');
  var id = el.getAttribute('data-id');
  // Di builder, pakai salinan yang sedang diedit (belum tersimpan);
  // di tampilan lain, pakai data tersimpan.
  var inv = (id && editing && editing.id === id) ? editing : (id ? findInv(id) : null);

  if(action === 'copy-link' && inv){
    copyText(invitationLink(inv), 'Tautan undangan disalin.');
  } else if(action === 'edit' && inv){
    location.hash = '#/edit/' + inv.id;
  } else if(action === 'dup' && inv){
    var c = clone(inv); c.id = uid(); c.dibuat = Date.now();
    c.priaNama = (c.priaNama || 'Mempelai Pria') + ' (Salinan)';
    state.invitations.unshift(c); saveState(); renderDashboard();
    toast('Undangan diduplikat.');
  } else if(action === 'del' && inv){
    if(confirm('Hapus undangan "' + (inv.priaNama || '') + ' & ' + (inv.wanitaNama || '') + '"? Tindakan ini tidak bisa dibatalkan.')){
      state.invitations = state.invitations.filter(function(x){ return x.id !== inv.id; });
      saveState(); renderDashboard(); toast('Undangan dihapus.');
    }
  } else if(action === 'wa-full' && inv){
    // Buka WhatsApp tanpa nomor tujuan: pengguna memilih kontak sendiri
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(invitationText(inv, null, invitationLink(inv))), '_blank');
    toast('Membuka WhatsApp dengan isi undangan lengkap. Pilih kontak penerima.');
  } else if(action === 'wa-pdf' && inv){
    printInvitation(inv, 'wa');
  } else if(action === 'pdf' && inv){
    printInvitation(inv, 'pdf');
  } else if(action === 'copy-text' && inv){
    copyText(invitationText(inv, null, invitationLink(inv)), 'Teks undangan disalin.');
  } else if(action === 'copy-guest-link' && inv){
    var g = inv.tamu.filter(function(t){ return t.id === el.getAttribute('data-guest'); })[0];
    if(g) copyText(invitationLink(inv, g.nama), 'Tautan untuk ' + g.nama + ' disalin.');
  } else if(action === 'wa-guest' && inv){
    var g2 = inv.tamu.filter(function(t){ return t.id === el.getAttribute('data-guest'); })[0];
    if(g2 && g2.nomor){
      window.open(waLink(g2.nomor, invitationText(inv, g2.nama, invitationLink(inv, g2.nama))), '_blank');
    } else if(g2){ toast('Nomor WhatsApp tamu belum diisi.'); }
  } else if(action === 'del-guest' && inv){
    var gid = el.getAttribute('data-guest');
    inv.tamu = inv.tamu.filter(function(t){ return t.id !== gid; });
    saveState(); renderGuestList(inv); toast('Tamu dihapus.');
  } else if(action === 'copy-env'){
    copyText(el.getAttribute('data-copy') || '', 'Nomor disalin.');
  } else if(action === 'rsvp-choice'){
    $all('.gv-choice button').forEach(function(b){ b.classList.remove('active'); });
    el.classList.add('active');
    var jumlah = $('#rsvp-jumlah');
    if(jumlah) jumlah.style.display = el.getAttribute('data-value') === 'Hadir' ? '' : 'none';
  } else if(action === 'rsvp-send'){
    sendRsvp(el);
  } else if(action === 'music-toggle'){
    toggleMusic(el);
  } else if(action === 'open-inv'){
    var sec = $('#gv-content');
    if(sec) sec.scrollIntoView({ behavior: 'smooth' });
    var audio = $('#gv-audio');
    if(audio && audio.dataset.autoplay === '1'){ audio.play().catch(function(){}); }
  }
});

/* ---------- builder ---------- */
var editing = null; // salinan undangan yang sedang diedit

function renderBuilder(id){
  editing = id ? clone(findInv(id) || blankInvitation()) : blankInvitation();
  var isNew = !id;
  var app = $('#app');
  var themeOpts = THEMES.map(function(t){
    return '<option value="' + t.id + '"' + (editing.tema === t.id ? ' selected' : '') + '>' + esc(t.label) + '</option>';
  }).join('');
  function val(v){ return esc(v || ''); }
  app.innerHTML =
  '<header class="topbar"><div class="topbar-inner">' +
    '<div class="brandline">Tools Undangan</div>' +
    '<h1>' + (isNew ? 'Buat Undangan Baru' : 'Edit Undangan') + '</h1>' +
    '<p>Isi semua data di bawah ini. Preview tampilan tamu diperbarui otomatis saat Anda mengetik.</p>' +
  '</div></header>' +
  '<main class="wrap">' +
    '<a class="back-link" href="#/">&larr; Kembali ke Dashboard</a>' +
    '<div class="builder">' +
    '<form class="panel" id="builder-form" onsubmit="return false;">' +
      '<h2>Data Undangan</h2>' +
      '<label for="f-tema">Tema</label>' +
      '<select id="f-tema">' + themeOpts + '</select>' +
      '<h3>Mempelai Pria</h3>' +
      '<label for="f-pria-nama">Nama lengkap</label><input id="f-pria-nama" value="' + val(editing.priaNama) + '" placeholder="cth: Rizky Pratama">' +
      '<div class="row2"><div><label for="f-pria-ayah">Nama ayah</label><input id="f-pria-ayah" value="' + val(editing.priaAyah) + '" placeholder="cth: Bambang Sutrisno"></div>' +
      '<div><label for="f-pria-ibu">Nama ibu</label><input id="f-pria-ibu" value="' + val(editing.priaIbu) + '" placeholder="cth: Siti Maryam"></div></div>' +
      '<h3>Mempelai Wanita</h3>' +
      '<label for="f-wanita-nama">Nama lengkap</label><input id="f-wanita-nama" value="' + val(editing.wanitaNama) + '" placeholder="cth: Andini Rahmawati">' +
      '<div class="row2"><div><label for="f-wanita-ayah">Nama ayah</label><input id="f-wanita-ayah" value="' + val(editing.wanitaAyah) + '" placeholder="cth: Dedi Kurniawan"></div>' +
      '<div><label for="f-wanita-ibu">Nama ibu</label><input id="f-wanita-ibu" value="' + val(editing.wanitaIbu) + '" placeholder="cth: Ratna Dewi"></div></div>' +
      '<h3>Kata Pengantar / Quote</h3>' +
      '<label for="f-quote">Quote atau ayat</label><textarea id="f-quote" placeholder="cth: Dan di antara tanda-tanda (kebesaran)-Nya ialah ... (QS. Ar-Rum: 21)">' + val(editing.quote) + '</textarea>' +
      '<h3>Akad Nikah</h3>' +
      '<div class="row2"><div><label for="f-akad-tanggal">Tanggal</label><input id="f-akad-tanggal" type="date" value="' + val(editing.akadTanggal) + '"></div>' +
      '<div><label for="f-akad-jam">Jam</label><input id="f-akad-jam" type="time" value="' + val(editing.akadJam) + '"></div></div>' +
      '<label for="f-akad-tempat">Tempat</label><input id="f-akad-tempat" value="' + val(editing.akadTempat) + '" placeholder="cth: Masjid Agung Sukabumi">' +
      '<label for="f-akad-maps">Tautan Google Maps</label><input id="f-akad-maps" value="' + val(editing.akadMaps) + '" placeholder="https://maps.google.com/?q=...">' +
      '<h3>Resepsi</h3>' +
      '<div class="row2"><div><label for="f-resepsi-tanggal">Tanggal</label><input id="f-resepsi-tanggal" type="date" value="' + val(editing.resepsiTanggal) + '"></div>' +
      '<div><label for="f-resepsi-jam">Jam</label><input id="f-resepsi-jam" type="time" value="' + val(editing.resepsiJam) + '"></div></div>' +
      '<label for="f-resepsi-tempat">Tempat</label><input id="f-resepsi-tempat" value="' + val(editing.resepsiTempat) + '" placeholder="cth: Aula Serbaguna Sukabumi">' +
      '<label for="f-resepsi-maps">Tautan Google Maps</label><input id="f-resepsi-maps" value="' + val(editing.resepsiMaps) + '" placeholder="https://maps.google.com/?q=...">' +
      '<h3>Foto &amp; Musik</h3>' +
      '<label for="f-cover">Foto sampul (URL gambar)</label><input id="f-cover" value="' + val(editing.cover) + '" placeholder="https://.../foto.jpg">' +
      '<small class="hint">Gunakan tautan gambar langsung (berakhiran .jpg/.png) — mis. dari Google Drive (ubah ke tautan publik) atau hosting gambar.</small>' +
      '<label for="f-galeri">Galeri (maks 6 foto, satu URL per baris)</label><textarea id="f-galeri" placeholder="https://.../foto1.jpg&#10;https://.../foto2.jpg">' + val((editing.galeri || []).join('\n')) + '</textarea>' +
      '<label for="f-musik">Musik latar (URL audio MP3, opsional)</label><input id="f-musik" value="' + val(editing.musik) + '" placeholder="https://.../lagu.mp3">' +
      '<h3>Amplop Digital</h3>' +
      '<div class="row2"><div><label for="f-dana-nama">Nama pemilik DANA</label><input id="f-dana-nama" value="' + val(editing.danaNama) + '"></div>' +
      '<div><label for="f-dana-nomor">Nomor DANA</label><input id="f-dana-nomor" value="' + val(editing.danaNomor) + '" placeholder="08xxxxxxxxxx"></div></div>' +
      '<label for="f-rekening">Rekening bank (satu per baris, format: BANK | nomor | atas nama)</label>' +
      '<textarea id="f-rekening" placeholder="BCA | 1234567890 | Rizky Pratama&#10;Mandiri | 0987654321 | Rizky Pratama">' + val((editing.rekening || []).map(function(r){ return [r.bank, r.nomor, r.nama].join(' | '); }).join('\n')) + '</textarea>' +
      '<h3>Love Story (opsional)</h3>' +
      '<label for="f-lovestory">Kisah cinta (satu momen per baris, format: Judul &mdash; isi)</label>' +
      '<textarea id="f-lovestory" placeholder="Pertemuan Pertama — Kami bertemu di acara keluarga tahun 2023.&#10;Lamaran — Rizky melamar Andini bersama keluarga.">' + val((editing.loveStory || []).map(function(s){ return s.judul ? s.judul + ' — ' + s.isi : s.isi; }).join('\n')) + '</textarea>' +
      '<h3>WhatsApp Pemilik (untuk RSVP tamu)</h3>' +
      '<label for="f-owner-wa">Nomor WhatsApp Anda</label><input id="f-owner-wa" value="' + val(editing.ownerWa) + '" placeholder="08xxxxxxxxxx">' +
      '<small class="hint">Konfirmasi kehadiran tamu akan dikirim ke nomor ini lewat WhatsApp.</small>' +
      '<h3>Daftar Tamu</h3>' +
      '<p class="muted">Tambahkan tamu beserta nomor WhatsApp-nya. Per tamu bisa dikirimi undangan personal lewat tombol WhatsApp.</p>' +
      '<ul class="tamu-list" id="tamu-list"></ul>' +
      '<div class="tamu-add">' +
        '<input id="f-tamu-nama" placeholder="Nama tamu">' +
        '<input id="f-tamu-nomor" placeholder="Nomor WA (08xx)">' +
        '<button type="button" class="btn btn-dark" id="btn-tambah-tamu">+ Tambah</button>' +
      '</div>' +
      '<div style="display:flex;gap:10px;margin-top:26px;flex-wrap:wrap">' +
        '<button type="button" class="btn" id="btn-simpan" style="flex:1">Simpan Undangan</button>' +
        '<a class="btn btn-outline" href="#/" style="text-align:center;text-decoration:none">Batal</a>' +
      '</div>' +
    '</form>' +
    '<div class="preview-sticky"><div class="preview-box"><div class="preview-head">Preview Tampilan Tamu</div>' +
      '<div class="preview-frame" id="preview"></div>' +
    '</div></div>' +
    '</div>' +
  '</main>';

  renderGuestList(editing);
  refreshPreview();
  $('#builder-form').addEventListener('input', refreshPreview);
  $('#btn-tambah-tamu').addEventListener('click', function(){
    var nama = $('#f-tamu-nama').value.trim();
    var nomor = $('#f-tamu-nomor').value.trim();
    if(!nama){ toast('Isi dulu nama tamu.'); return; }
    editing.tamu.push({ id: uid(), nama: nama, nomor: nomor });
    $('#f-tamu-nama').value = ''; $('#f-tamu-nomor').value = '';
    renderGuestList(editing);
  });
  $('#btn-simpan').addEventListener('click', function(){
    var inv = collectForm();
    if(!inv.priaNama || !inv.wanitaNama){ toast('Isi dulu nama kedua mempelai.'); return; }
    if(!inv.akadTanggal){ toast('Isi dulu tanggal akad.'); return; }
    var i = state.invitations.findIndex(function(x){ return x.id === inv.id; });
    if(i >= 0) state.invitations[i] = inv; else state.invitations.unshift(inv);
    saveState();
    toast('Undangan disimpan.');
    location.hash = '#/';
  });
}

function renderGuestList(inv){
  var list = $('#tamu-list'); if(!list) return;
  if(!inv.tamu.length){ list.innerHTML = '<li><span class="muted">Belum ada tamu. Tambahkan di bawah.</span></li>'; return; }
  list.innerHTML = inv.tamu.map(function(t){
    return '<li>' +
      '<span class="tamu-nama">' + esc(t.nama) + '</span>' +
      '<span class="tamu-nomor">' + esc(t.nomor || '-') + '</span>' +
      '<button type="button" class="btn btn-wa btn-sm" data-action="wa-guest" data-id="' + esc(inv.id) + '" data-guest="' + esc(t.id) + '">Kirim ke WhatsApp</button>' +
      '<button type="button" class="btn btn-outline btn-sm" data-action="copy-guest-link" data-id="' + esc(inv.id) + '" data-guest="' + esc(t.id) + '">Salin Tautan</button>' +
      '<button type="button" class="btn btn-danger btn-sm" data-action="del-guest" data-id="' + esc(inv.id) + '" data-guest="' + esc(t.id) + '">Hapus</button>' +
    '</li>';
  }).join('');
}

function collectForm(){
  function v(id){ var el = $('#' + id); return el ? el.value.trim() : ''; }
  function lines(id){ return v(id).split('\n').map(function(s){ return s.trim(); }).filter(Boolean); }
  var inv = clone(editing);
  inv.tema = v('f-tema') || 'luxury';
  inv.priaNama = v('f-pria-nama'); inv.priaAyah = v('f-pria-ayah'); inv.priaIbu = v('f-pria-ibu');
  inv.wanitaNama = v('f-wanita-nama'); inv.wanitaAyah = v('f-wanita-ayah'); inv.wanitaIbu = v('f-wanita-ibu');
  inv.quote = v('f-quote');
  inv.akadTanggal = v('f-akad-tanggal'); inv.akadJam = v('f-akad-jam') || '08:00';
  inv.akadTempat = v('f-akad-tempat'); inv.akadMaps = v('f-akad-maps');
  inv.resepsiTanggal = v('f-resepsi-tanggal') || inv.akadTanggal; inv.resepsiJam = v('f-resepsi-jam') || '11:00';
  inv.resepsiTempat = v('f-resepsi-tempat'); inv.resepsiMaps = v('f-resepsi-maps');
  inv.cover = v('f-cover');
  inv.galeri = lines('f-galeri').slice(0, 6);
  inv.musik = v('f-musik');
  inv.danaNama = v('f-dana-nama'); inv.danaNomor = v('f-dana-nomor');
  inv.rekening = lines('f-rekening').map(function(line){
    var p = line.split('|').map(function(s){ return s.trim(); });
    return { bank: p[0] || '', nomor: p[1] || '', nama: p[2] || '' };
  }).filter(function(r){ return r.nomor; });
  inv.loveStory = lines('f-lovestory').map(function(line){
    var m = line.match(/^(.*?)\s*[—–-]\s*(.+)$/);
    return m ? { judul: m[1].trim(), isi: m[2].trim() } : { judul: '', isi: line };
  });
  inv.ownerWa = v('f-owner-wa');
  inv.tamu = editing.tamu || [];
  return inv;
}

function refreshPreview(){
  var box = $('#preview'); if(!box || !editing) return;
  try{ box.innerHTML = guestHTML(collectForm(), 'Tamu Undangan', { preview: true }); }
  catch(e){ box.innerHTML = '<p class="muted" style="padding:16px">Preview belum bisa ditampilkan.</p>'; }
}

/* ---------- tampilan tamu ---------- */
function guestHTML(inv, guestName, opts){
  opts = opts || {};
  var tema = inv.tema || 'luxury';
  var coverStyle = inv.cover
    ? ' style="background-image:linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url(\'' + esc(inv.cover) + '\')"'
    : '';
  var coverCls = inv.cover ? 'gv-cover has-img' : 'gv-cover';
  var akadISO = (inv.akadTanggal || '') + 'T' + (inv.akadJam || '08:00') + ':00';

  var galeri = (inv.galeri || []).filter(Boolean).map(function(u){
    return '<img src="' + esc(u) + '" alt="Foto" loading="lazy" onerror="this.style.display=\'none\'">';
  }).join('');

  var story = (inv.loveStory || []).filter(function(s){ return s.isi; }).map(function(s){
    return '<div><h4>' + esc(s.judul || 'Kisah Kami') + '</h4><p>' + esc(s.isi) + '</p></div>';
  }).join('');

  var envRows = '';
  if(inv.danaNomor){
    envRows += '<div class="gv-env-row"><div><div class="gv-env-num">' + esc(inv.danaNomor) + '</div>' +
      '<div class="gv-env-meta">DANA' + (inv.danaNama ? ' — ' + esc(inv.danaNama) : '') + '</div></div>' +
      '<button type="button" class="gv-copy-btn" data-action="copy-env" data-copy="' + esc(inv.danaNomor) + '">Salin</button></div>';
  }
  (inv.rekening || []).forEach(function(r){
    if(!r.nomor) return;
    envRows += '<div class="gv-env-row"><div><div class="gv-env-num">' + esc(r.nomor) + '</div>' +
      '<div class="gv-env-meta">' + esc(r.bank || 'Bank') + (r.nama ? ' — ' + esc(r.nama) : '') + '</div></div>' +
      '<button type="button" class="gv-copy-btn" data-action="copy-env" data-copy="' + esc(r.nomor) + '">Salin</button></div>';
  });

  var cal = calendarLink(inv);
  var mapsAkad = inv.akadMaps ? '<a class="gv-btn-outline" href="' + esc(inv.akadMaps) + '" target="_blank" rel="noopener">Lihat Lokasi (Maps)</a>' : '';
  var mapsResepsi = inv.resepsiMaps ? '<a class="gv-btn-outline" href="' + esc(inv.resepsiMaps) + '" target="_blank" rel="noopener">Lihat Lokasi (Maps)</a>' : '';
  var calBtn = cal ? '<a class="gv-btn-outline" href="' + esc(cal) + '" target="_blank" rel="noopener">Simpan ke Kalender</a>' : '';

  var musicBtn = '';
  var audioTag = '';
  if(inv.musik && !opts.forPrint){
    musicBtn = '<button type="button" class="gv-music-btn" data-action="music-toggle" aria-label="Putar musik">&#9834;</button>';
    audioTag = '<audio id="gv-audio" src="' + esc(inv.musik) + '" loop preload="none"></audio>';
  }

  var rsvp = '';
  if(!opts.forPrint){
    rsvp =
    '<section class="gv-section" id="gv-rsvp"><h2 class="gv-section-title">Konfirmasi Kehadiran (RSVP)</h2>' +
    '<p class="gv-section-sub">Mohon konfirmasi kehadiran Anda. Jawaban terkirim lewat WhatsApp ke pemilik undangan.</p>' +
    '<div class="gv-rsvp">' +
      '<label for="rsvp-nama">Nama Anda</label>' +
      '<input class="gv-input" id="rsvp-nama" value="' + esc(guestName || '') + '" placeholder="Nama Anda">' +
      '<label>Kehadiran</label>' +
      '<div class="gv-choice">' +
        '<button type="button" data-action="rsvp-choice" data-value="Hadir">Hadir</button>' +
        '<button type="button" data-action="rsvp-choice" data-value="Tidak Hadir">Tidak Hadir</button>' +
      '</div>' +
      '<div id="rsvp-jumlah-wrap" style="display:none;margin-top:12px">' +
        '<label for="rsvp-jumlah">Jumlah tamu (termasuk Anda)</label>' +
        '<select class="gv-input" id="rsvp-jumlah"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select>' +
      '</div>' +
      '<label for="rsvp-ucapan" style="margin-top:12px">Ucapan / doa (opsional)</label>' +
      '<textarea class="gv-input" id="rsvp-ucapan" placeholder="Tulis ucapan untuk kedua mempelai..."></textarea>' +
      '<button type="button" class="gv-btn btn-block" data-action="rsvp-send" style="width:100%;margin-top:14px">Kirim Konfirmasi via WhatsApp</button>' +
    '</div></section>';
  }

  return '' +
  '<div class="guest-view tema-' + esc(tema) + '">' + audioTag + musicBtn +
    '<section class="' + coverCls + '"' + coverStyle + '>' +
      '<div class="gv-kicker">Undangan Pernikahan</div>' +
      '<h1>' + esc(inv.priaNama || 'Mempelai Pria') + '<div class="gv-amp">&amp;</div>' + esc(inv.wanitaNama || 'Mempelai Wanita') + '</h1>' +
      '<div class="gv-date">' + esc(fmtDate(inv.akadTanggal)) + '</div>' +
      (guestName ? '<div class="gv-to">Kepada Yth.<br><strong>' + esc(guestName) + '</strong></div>' : '') +
      '<button type="button" class="gv-btn gv-open-btn" data-action="open-inv">Buka Undangan</button>' +
    '</section>' +
    '<div id="gv-content">' +
    (inv.quote ? '<section class="gv-section"><p class="gv-quote">&ldquo;' + esc(inv.quote) + '&rdquo;</p></section>' : '') +
    '<section class="gv-section"><h2 class="gv-section-title">Menghitung Hari</h2>' +
      '<p class="gv-section-sub">Menuju hari bahagia kami</p>' +
      '<div class="gv-countdown" data-countdown-to="' + esc(akadISO) + '">' +
        '<div class="cd-box"><div class="cd-num" data-cd="d">0</div><div class="cd-lab">Hari</div></div>' +
        '<div class="cd-box"><div class="cd-num" data-cd="h">0</div><div class="cd-lab">Jam</div></div>' +
        '<div class="cd-box"><div class="cd-num" data-cd="m">0</div><div class="cd-lab">Menit</div></div>' +
        '<div class="cd-box"><div class="cd-num" data-cd="s">0</div><div class="cd-lab">Detik</div></div>' +
      '</div></section>' +
    '<section class="gv-section"><h2 class="gv-section-title">Mempelai</h2>' +
      '<div class="gv-names">' + esc(inv.priaNama || '-') + '</div>' +
      '<div class="gv-parents">Putra dari Bpk. ' + esc(inv.priaAyah || '-') + ' &amp; Ibu ' + esc(inv.priaIbu || '-') + '</div>' +
      '<div style="font-size:22px;color:var(--accent);margin:14px 0 2px">&amp;</div>' +
      '<div class="gv-names">' + esc(inv.wanitaNama || '-') + '</div>' +
      '<div class="gv-parents">Putri dari Bpk. ' + esc(inv.wanitaAyah || '-') + ' &amp; Ibu ' + esc(inv.wanitaIbu || '-') + '</div>' +
    '</section>' +
    '<section class="gv-section"><h2 class="gv-section-title">Rangkaian Acara</h2>' +
      '<div class="gv-card"><h3>Akad Nikah</h3>' +
        '<div class="gv-when">' + esc(fmtDate(inv.akadTanggal)) + ' &bull; ' + esc(fmtJam(inv.akadJam)) + '</div>' +
        '<div class="gv-where">' + esc(inv.akadTempat || '-') + '</div>' +
        mapsAkad + calBtn +
      '</div>' +
      '<div class="gv-card"><h3>Resepsi</h3>' +
        '<div class="gv-when">' + esc(fmtDate(inv.resepsiTanggal || inv.akadTanggal)) + ' &bull; ' + esc(fmtJam(inv.resepsiJam)) + '</div>' +
        '<div class="gv-where">' + esc(inv.resepsiTempat || '-') + '</div>' +
        mapsResepsi +
      '</div>' +
    '</section>' +
    (galeri ? '<section class="gv-section"><h2 class="gv-section-title">Galeri</h2><div class="gv-gallery">' + galeri + '</div></section>' : '') +
    (story ? '<section class="gv-section"><h2 class="gv-section-title">Kisah Kami</h2><div class="gv-story">' + story + '</div></section>' : '') +
    (envRows ? '<section class="gv-section"><h2 class="gv-section-title">Amplop Digital</h2>' +
      '<p class="gv-section-sub">Kehadiran Anda sudah cukup. Namun bila ingin berbagi tanda kasih, silakan melalui:</p>' + envRows + '</section>' : '') +
    rsvp +
    '<footer class="gv-footer">Merupakan suatu kehormatan dan kebahagiaan bagi kami sekeluarga<br>apabila Bapak/Ibu/Saudara/i berkenan hadir.<br><br>' +
    esc(inv.priaNama || '') + ' &amp; ' + esc(inv.wanitaNama || '') + '</footer>' +
    '</div>' +
  '</div>';
}

function renderGuest(inv, guestName){
  editing = null;
  document.body.style.background = themePage(inv.tema);
  $('#app').innerHTML = guestHTML(inv, guestName, {});
  tickCountdown();
}
function renderError(msg){
  $('#app').innerHTML = '<div class="gv-error"><h2>Undangan tidak dapat dibuka</h2><p class="muted">' + esc(msg) + '</p><p><a href="#/">Kembali ke Dashboard</a></p></div>';
}

/* ---------- countdown ---------- */
function tickCountdown(){
  $all('[data-countdown-to]').forEach(function(box){
    var target = new Date(box.getAttribute('data-countdown-to')).getTime();
    var diff = target - Date.now();
    var d = 0, h = 0, m = 0, s = 0;
    if(diff > 0){
      d = Math.floor(diff / 86400000);
      h = Math.floor(diff % 86400000 / 3600000);
      m = Math.floor(diff % 3600000 / 60000);
      s = Math.floor(diff % 60000 / 1000);
    }
    var set = function(k, v){ var el = box.querySelector('[data-cd="' + k + '"]'); if(el) el.textContent = v; };
    set('d', d); set('h', h); set('m', m); set('s', s);
  });
}
setInterval(tickCountdown, 1000);

/* ---------- RSVP & musik ---------- */
function currentGuestInv(){
  // Cari undangan dari hash saat ini (tampilan tamu)
  var hash = location.hash || '';
  if(hash.indexOf('#/u/') === 0){
    try{ return decodeInvitation(hash.slice(4)); }catch(e){ return null; }
  }
  return null;
}
function sendRsvp(btn){
  var inv = currentGuestInv() || editing;
  if(!inv){ toast('Undangan tidak ditemukan.'); return; }
  if(!inv.ownerWa){ toast('Nomor WhatsApp pemilik belum diisi pada undangan ini.'); return; }
  var nama = ($('#rsvp-nama') || {}).value || 'Tamu';
  var pilihan = $('.gv-choice button.active');
  if(!pilihan){ toast('Pilih dulu: Hadir atau Tidak Hadir.'); return; }
  var hadir = pilihan.getAttribute('data-value');
  var jumlah = ($('#rsvp-jumlah') || {}).value || '1';
  var ucapan = ($('#rsvp-ucapan') || {}).value || '';
  var lines = ['Halo, saya ' + nama + '.', 'Konfirmasi kehadiran untuk pernikahan ' + (inv.priaNama || '') + ' & ' + (inv.wanitaNama || '') + ' (' + fmtDateShort(inv.akadTanggal) + '): ' + hadir + '.'];
  if(hadir === 'Hadir') lines.push('Jumlah tamu: ' + jumlah + ' orang.');
  if(ucapan) lines.push('Ucapan: ' + ucapan);
  window.open(waLink(inv.ownerWa, lines.join('\n')), '_blank');
}
function toggleMusic(btn){
  var audio = $('#gv-audio');
  if(!audio) return;
  if(audio.paused){ audio.play().catch(function(){ toast('Musik tidak bisa diputar (periksa URL audio).'); }); btn.textContent = '\u23F8'; }
  else { audio.pause(); btn.textContent = '\u266A'; }
}

/* ---------- boot ---------- */
if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', route);
} else { route(); }
