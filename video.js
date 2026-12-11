// video.js: menu Produksi Video. Dimuat SETELAH ai.js.
// Memakai S, E, addTask, log, save, render, $, esc dari index.html dan ai.js.
(() => {
  const KEY = 'mill-video';

  // ---------- Waktu: selalu WIB (Asia/Jakarta), bukan UTC ----------
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const wib = () => { const o = {}; fmt.formatToParts(new Date()).forEach(p => o[p.type] = p.value); return o };
  const today = () => { const p = wib(); return `${p.year}-${p.month}-${p.day}` };
  const nowHM = () => { const p = wib(); return `${p.hour}:${p.minute}` };
  const nowMin = () => { const p = wib(); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) / 60000 };
  const atMin = (d, h) => { const [y, m, dd] = d.split('-').map(Number), [hh, mm] = h.split(':').map(Number); return Date.UTC(y, m - 1, dd, hh, mm) / 60000 };
  const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  const okHM = h => /^\d{2}:\d{2}$/.test(h || '');
  function left(d, h) {
    const m = atMin(d, h) - nowMin(), a = Math.abs(m);
    const t = a >= 1440 ? Math.floor(a / 1440) + ' hari' : a >= 60 ? Math.floor(a / 60) + ' jam ' + (a % 60) + ' menit' : a + ' menit';
    return { m, txt: m < 0 ? 'terlambat ' + t : t + ' lagi', cls: m < 0 ? 'late' : m <= 60 ? 'soon' : '' };
  }

  // ---------- Peran: mengikuti peran MILL ----------
  // Lina (Konten & Brand): naskah, caption. Sari (Frontend & UI): storyboard.
  // Raka (Analis Data): cek fakta. Tala (Keuangan & Legal): keamanan dan hak cipta.
  // Dimas (Engineering): catatan teknis. Bima (Growth & Sales): balasan komentar.
  const ctx = v => `Video: ${v.title}\nPlatform: ${v.platform}\nArahan CEO: ${(v.brief || '').trim() || '-'}`;
  const nas = v => `\n\nNaskah:\n${(v.f.naskah || '').slice(0, 3000)}`;
  const FIELDS = [
    { k: 'naskah', t: 'Naskah', who: 'Lina', p: v => `${ctx(v)}\n\nTulis naskah video pendek sekitar 30 sampai 45 detik. Buka dengan kalimat yang langsung menarik perhatian. Tulis kalimat yang diucapkan, dibagi per bagian.` },
    { k: 'caption', t: 'Caption dan hashtag', who: 'Lina', p: v => `${ctx(v)}${nas(v)}\n\nTulis satu caption singkat untuk video ini, lalu lima hashtag yang relevan.` },
    { k: 'storyboard', t: 'Storyboard', who: 'Sari', p: v => `${ctx(v)}${nas(v)}\n\nSusun storyboard per adegan. Tiap adegan: nomor, visual yang tampil, teks di layar, dan durasi dalam detik.` },
    { k: 'cekfakta', t: 'Cek fakta', who: 'Raka', p: v => `${ctx(v)}${nas(v)}\n\nPeriksa klaim faktual dan angka di naskah. Untuk tiap klaim tulis: aman, perlu sumber, atau meragukan. Jangan mengarang sumber atau data.` },
    { k: 'keamanan', t: 'Cek keamanan dan hak cipta', who: 'Tala', p: v => `${ctx(v)}${nas(v)}\n\nPeriksa dari sisi keamanan konten: klaim menyesatkan, musik atau gambar yang rawan hak cipta, data pribadi, dan aturan platform. Tulis temuan dan saran perbaikan singkat. Jangan mengaku sudah memastikan hal hukum yang tidak bisa kamu pastikan.` },
    { k: 'teknis', t: 'Catatan teknis', who: 'Dimas', p: v => `${ctx(v)}${nas(v)}\n\nBeri catatan teknis produksi dan unggah: rasio layar, resolusi, durasi, format file, saran subtitle, dan jam unggah yang masuk akal. Ringkas.` },
    { k: 'komentar', t: 'Balasan komentar', who: 'Bima', p: v => `${ctx(v)}${nas(v)}\n\nTulis lima balasan komentar siap pakai untuk komentar yang mungkin muncul: pertanyaan, pujian, kritik, dan spam. Nada ramah dan singkat.` }
  ];
  const LBL = Object.fromEntries(FIELDS.map(f => [f.k, f.t]).concat([['link', 'Tautan video jadi']]));
  // Daftar centang. Jumlahnya selalu dihitung dari CHECK.length, jadi pesan tidak bisa salah hitung lagi.
  const CHECK = [
    { t: 'Naskah sudah saya baca dan setujui', need: ['naskah'] },
    { t: 'Storyboard sesuai dengan naskah', need: ['storyboard'] },
    { t: 'Caption dan hashtag sudah pas', need: ['caption'] },
    { t: 'Fakta di naskah sudah dicek', need: ['cekfakta'] },
    { t: 'Aman dari masalah hak cipta dan aturan platform', need: ['keamanan'] },
    { t: 'Catatan teknis dan tautan video jadi sudah terisi', need: ['teknis', 'link'] },
    { t: 'Balasan komentar sudah siap dipakai', need: ['komentar'] }
  ];
  const PLATFORM = ['TikTok', 'Instagram Reels', 'YouTube Shorts', 'YouTube', 'Facebook'];
  const emp = f => E.find(e => e.n === f.who) || E[0];

  // ---------- Data ----------
  let D;
  try { D = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (!D || !Array.isArray(D.v)) D = { v: [], tk: [], nid: 1, due: '12:30', sel: null };
  if (!Array.isArray(D.tk)) D.tk = [];
  if (!okHM(D.due)) D.due = '12:30';
  D.v.forEach(v => {
    v.f = v.f || {}; v.pend = v.pend || {}; v.brief = v.brief || ''; v.link = v.link || '';
    v.chk = CHECK.map((_, i) => !!(v.chk && v.chk[i]));
    if (!['draft', 'approved', 'uploaded'].includes(v.status)) v.status = 'draft';
  });
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const cur = () => D.v.find(v => v.id === D.sel);
  const mk = () => ({ id: D.nid++, title: 'Video baru', brief: '', platform: PLATFORM[0], date: today(), f: {}, link: '', chk: CHECK.map(() => false), status: 'draft', ai: false, pend: {} });
  const filled = (v, k) => k === 'link' ? !!(v.link || '').trim() : !!(v.f[k] || '').trim();
  const nFilled = v => FIELDS.filter(f => filled(v, f.k)).length;
  let warn = '';

  // ---------- Pengisian oleh AI ----------
  const taskOf = (v, k) => S.tasks.find(t => t.vid === v.id && t.vf === k);
  const failed = t => !!t && t.st === 'todo' && !!t.err;
  function queue(v, fd) {
    addTask(`${fd.t}: ${v.title || 'video'}`, emp(fd).id, 'sedang');
    const t = S.tasks[S.tasks.length - 1];
    t.prompt = fd.p(v); t.vid = v.id; t.vf = fd.k;
    v.pend[fd.k] = 1; save();
  }
  function startAI(v) {
    FIELDS.forEach(fd => { const t = taskOf(v, fd.k); if (failed(t)) { S.tasks = S.tasks.filter(x => x !== t); delete v.pend[fd.k]; } });
    v.ai = true; keep(); tickAI();
  }
  function tickAI() {
    let ch = false;
    D.v.forEach(v => {
      FIELDS.forEach(fd => {
        if (!v.pend[fd.k]) return;
        const t = taskOf(v, fd.k);
        if (!t) { delete v.pend[fd.k]; ch = true; return; }
        if (t.st === 'done' && t.out) { if (v.status === 'draft' && !filled(v, fd.k)) v.f[fd.k] = t.out; delete v.pend[fd.k]; ch = true; }
      });
      if (!v.ai) return;
      if (v.status !== 'draft') { v.ai = false; ch = true; return; }
      const dasar = filled(v, 'naskah');
      FIELDS.forEach(fd => {
        if (filled(v, fd.k) || v.pend[fd.k]) return;
        if (fd.k !== 'naskah' && !dasar) return;   // yang lain menunggu naskah
        queue(v, fd); ch = true;
      });
      if (!FIELDS.some(fd => v.pend[fd.k] && !failed(taskOf(v, fd.k)))) { v.ai = false; ch = true; }
    });
    if (ch) { keep(); paint(); }
  }

  // ---------- Tampilan: daftar ----------
  const lateNow = v => okDate(v.date) && atMin(v.date, D.due) < nowMin();
  function renderList() {
    $('list').innerHTML = D.v.length ? [...D.v].reverse().map(v => {
      const st = v.status === 'approved' ? '<span class="chip ok">Disetujui CEO</span>' : v.status === 'uploaded' ? '<span class="chip ok">Sudah upload</span>' : '';
      const lt = v.status === 'draft' && lateNow(v) ? '<span class="chip warn">Lewat jam setor</span>' : '';
      return `<button class="item" data-id="${v.id}" aria-current="${v.id === D.sel}"><b>${esc(v.title || 'Tanpa judul')}</b><small>${esc(v.date)} · ${nFilled(v)} dari ${FIELDS.length} hasil</small>${st}${lt}</button>`;
    }).join('') : '<div class="empty">Belum ada video.</div>';
  }

  // ---------- Tampilan: detail ----------
  function renderDetail() {
    const v = cur(), box = $('detail');
    warn = '';
    if (!v) { box.dataset.id = ''; box.innerHTML = '<div class="empty">Pilih video di kiri, atau tekan Tambah video.</div>'; return; }
    box.dataset.id = v.id;
    const lock = v.status !== 'draft', ro = lock ? ' readonly' : '';
    const btn = v.status === 'draft' ? '<button class="btn" data-act="approve">Setujui</button>'
      : (v.status === 'approved' ? '<button class="btn" data-act="upload">Tandai sudah upload</button>' : '') + '<button class="btn ghost" data-act="unlock">Buka kunci</button>';
    box.innerHTML = `<div class="panel">
      <div class="row">
        <label>Judul<input data-k="title" value="${esc(v.title)}"${ro}></label>
        <label>Platform<select data-k="platform"${lock ? ' disabled' : ''}>${PLATFORM.map(p => `<option${p === v.platform ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
        <label>Tanggal tayang<input type="date" data-k="date" value="${esc(v.date)}"${ro}></label>
      </div>
      <label>Arahan untuk karyawan <span class="hint">topik, sasaran, gaya</span><textarea data-k="brief" style="min-height:70px"${ro}>${esc(v.brief)}</textarea></label>
      <p class="hint" style="margin-top:10px" id="dueline"></p>
      <div class="bar"><button class="btn" data-act="ai" id="aibtn">Isi dengan AI</button><span class="hint" id="aist"></span></div>
      ${FIELDS.map(fd => `<label>${fd.t} <span class="hint">${esc(emp(fd).n)}, ${esc(emp(fd).r)}</span><span class="chip" id="cs-${fd.k}" hidden></span><textarea id="f-${fd.k}" data-f="${fd.k}"${ro}>${esc(v.f[fd.k] || '')}</textarea></label>`).join('')}
      <label>Tautan video jadi<input type="url" data-k="link" placeholder="https://" value="${esc(v.link)}"${ro}></label>
      <h3 style="margin-top:18px">Checklist persetujuan</h3>
      <div class="checks">${CHECK.map((c, i) => `<label><input type="checkbox" data-c="${i}"${v.chk[i] ? ' checked' : ''}${lock ? ' disabled' : ''}> ${esc(c.t)}</label>`).join('')}</div>
      <div class="note" id="msg"></div>
      <div class="bar">${btn}<button class="btn ghost" data-act="sum">Salin ringkasan</button><button class="btn danger" data-act="del">Hapus video</button></div>
      <textarea id="exp" readonly aria-label="Ringkasan"></textarea>
    </div>`;
    paint(); refreshDue();
  }
  function paintMsg(v) {
    const n = v.chk.filter(Boolean).length, tot = CHECK.length;
    $('msg').textContent = v.status === 'approved' ? `Disetujui CEO pada ${v.at || '-'}. Isi dan centang terkunci. Tekan Buka kunci kalau mau mengubah.`
      : v.status === 'uploaded' ? `Sudah diupload. Isi dan centang terkunci. Tekan Buka kunci kalau mau mengubah.`
      : warn || (n === tot ? `Semua ${tot} poin tercentang. Siap disetujui.` : `Baru ${n} dari ${tot} poin tercentang.`);
  }
  function paint() {
    renderList();
    const v = cur();
    if (!v || $('detail').dataset.id != v.id || !$('aibtn')) return;
    let anyFail = false;
    FIELDS.forEach(fd => {
      const t = taskOf(v, fd.k), c = $('cs-' + fd.k), el = $('f-' + fd.k), val = v.f[fd.k] || '';
      if (el && el.value !== val && document.activeElement !== el) el.value = val;
      let txt = '';
      if (v.pend[fd.k] && t) {
        if (failed(t)) { anyFail = true; txt = 'Gagal: ' + String(t.err).slice(0, 40); }
        else txt = t.st === 'doing' ? 'AI sedang menulis' : 'Antre di AI';
      } else if (v.ai && !filled(v, fd.k) && fd.k !== 'naskah' && !filled(v, 'naskah')) txt = 'Menunggu naskah';
      c.hidden = !txt; c.textContent = txt; c.className = 'chip warn';
    });
    const b = $('aibtn');
    b.disabled = v.status !== 'draft' || v.ai;
    b.textContent = v.ai ? 'AI sedang bekerja...' : anyFail ? 'Coba lagi yang gagal' : 'Isi dengan AI';
    $('aist').textContent = v.ai ? 'Hasil muncul sendiri di kolom. Naskah ditulis dulu, lalu yang lain.' : anyFail ? 'Ada yang gagal. Tekan Coba lagi.' : 'Hanya mengisi kolom yang masih kosong.';
    paintMsg(v);
  }
  function refreshDue() {
    document.querySelectorAll('#v-video .due[data-d]').forEach(el => {
      if (!okDate(el.dataset.d) || !okHM(el.dataset.h)) { el.textContent = ''; return; }
      const l = left(el.dataset.d, el.dataset.h);
      el.textContent = `${el.dataset.p} ${el.dataset.h.replace(':', '.')} WIB, ${l.txt}`;
      el.className = 'due ' + l.cls;
    });
    const v = cur(), dl = $('dueline');
    if (v && dl) {
      if (v.status === 'draft' && okDate(v.date)) { const l = left(v.date, D.due); dl.innerHTML = `Jam setor ${esc(D.due.replace(':', '.'))} WIB: <span class="due ${l.cls}" style="margin:0">${l.txt}</span>`; }
      else dl.textContent = '';
    }
    $('clk').textContent = 'WIB ' + nowHM();
  }

  // ---------- Aksi pada video ----------
  function approve(v) {
    const n = v.chk.filter(Boolean).length, tot = CHECK.length;
    if (n < tot) warn = `Belum bisa disetujui. Baru ${n} dari ${tot} poin tercentang.`;
    else {
      const i = CHECK.findIndex(c => c.need.some(k => !filled(v, k)));
      if (i >= 0) warn = `Poin "${CHECK[i].t}" belum bisa dipakai: ${CHECK[i].need.filter(k => !filled(v, k)).map(k => LBL[k]).join(' dan ')} masih kosong.`;
      else {
        warn = ''; v.status = 'approved'; v.ai = false; v.at = `${today()} ${nowHM()} WIB`;
        log(`CEO menyetujui video "${v.title}"`); save(); keep(); renderDetail(); renderList(); return;
      }
    }
    paintMsg(v);
  }
  function ringkasan(v) {
    return [v.title, `${v.platform}, tayang ${v.date}`, '', 'CAPTION', v.f.caption || '-', '', 'NASKAH', v.f.naskah || '-', '', 'TAUTAN VIDEO', v.link || '-'].join('\n');
  }
  let delArm = 0;
  $('detail').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'), v = cur();
    if (!b || !v) return;
    const a = b.dataset.act;
    if (a === 'ai') startAI(v);
    else if (a === 'approve') approve(v);
    else if (a === 'upload') { v.status = 'uploaded'; log(`Video "${v.title}" ditandai sudah upload`); save(); keep(); renderDetail(); }
    else if (a === 'unlock') {
      if (!confirm('Buka kunci video ini? Semua centang dikosongkan dan harus disetujui ulang.')) return;
      v.status = 'draft'; v.chk = CHECK.map(() => false); delete v.at; keep(); renderDetail();
    }
    else if (a === 'sum') {
      const x = $('exp'); x.style.display = 'block'; x.value = ringkasan(v); x.select();
      try { navigator.clipboard.writeText(x.value).then(() => b.textContent = 'Tersalin', () => { }); } catch (_) { }
    }
    else if (a === 'del') {
      if (!delArm) { delArm = 1; b.textContent = 'Klik lagi untuk menghapus'; setTimeout(() => { delArm = 0; if (b.isConnected) b.textContent = 'Hapus video'; }, 4000); return; }
      delArm = 0; D.v = D.v.filter(x => x !== v); D.sel = D.v.length ? D.v[D.v.length - 1].id : null; keep(); renderList(); renderDetail();
    }
  });
  $('detail').addEventListener('input', e => {
    const v = cur(), t = e.target;
    if (!v || v.status !== 'draft') return;
    if (t.dataset.k) { v[t.dataset.k] = t.value; if (t.dataset.k === 'date') refreshDue(); }
    else if (t.dataset.f) v.f[t.dataset.f] = t.value;
    else return;
    keep(); renderList();
  });
  $('detail').addEventListener('change', e => {
    const v = cur(), t = e.target;
    if (!v) return;
    if (t.dataset.c !== undefined && v.status === 'draft') { v.chk[+t.dataset.c] = t.checked; warn = ''; keep(); paintMsg(v); }
    else if (t.dataset.k === 'platform' && v.status === 'draft') { v.platform = t.value; keep(); }
  });
  $('list').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    D.sel = +b.dataset.id; keep(); renderList(); renderDetail();
  });
  $('add').onclick = () => {
    const v = mk(); D.v.push(v); D.sel = v.id; keep(); renderList(); renderDetail();
    const t = $('detail').querySelector('[data-k=title]'); if (t) { t.focus(); t.select(); }
  };

  // ---------- Jam setor (satu untuk semua hasil) ----------
  const jam = document.createElement('div');
  jam.className = 'panel'; jam.style.marginTop = '12px';
  jam.innerHTML = '<label for="jam" style="margin-top:0">Jam setor semua hasil (WIB)</label><input type="time" id="jam"><p class="hint" style="margin-top:6px">Berlaku untuk semua video. Bawaan 12.30.</p>';
  $('list').parentElement.appendChild(jam);
  $('jam').value = D.due;
  $('jam').addEventListener('change', e => { if (okHM(e.target.value)) { D.due = e.target.value; keep(); renderList(); refreshDue(); } });

  // ---------- Tugas dadakan ----------
  let lastSig = '';
  const tkTask = k => S.tasks.find(t => t.dk === k.id);
  function tkForm() {
    $('tw').innerHTML = `<div class="panel"><div class="row">
      <label>Tugas<input id="tkt" placeholder="Contoh: Cari 3 ide video untuk besok"></label>
      <label>Untuk<select id="tke">${E.map(x => `<option value="${x.id}">${esc(x.n)}, ${esc(x.r)}</option>`).join('')}</select></label>
      <label>Batas jam (WIB)<input type="time" id="tkh" value="${esc(D.due)}"></label></div>
      <div class="bar"><button class="btn" id="tkgo">Tambah tugas dadakan</button></div></div>
      <div id="tkl" style="margin-top:12px"></div>`;
    lastSig = ''; renderTk();
  }
  function renderTk() {
    if (!$('tkl')) return;
    const sig = JSON.stringify([D.tk, D.tk.map(k => { const t = tkTask(k); return t ? [t.st, t.err || '', t.out ? t.out.length : 0] : 0; })]);
    if (sig === lastSig) return; lastSig = sig;
    $('tkl').innerHTML = D.tk.length ? [...D.tk].reverse().map(k => {
      const t = tkTask(k), p = E[k.a] || E[0];
      const s = !t ? 'tugas AI sudah dihapus' : t.st === 'done' ? 'hasil siap' : t.st === 'doing' ? 'AI sedang bekerja' : t.err ? 'gagal: ' + esc(t.err) : 'antre di AI';
      return `<div class="panel tk"><b>${esc(k.title)}</b>${k.done ? ' <span class="chip ok">Selesai</span>' : `<span class="due" data-d="${esc(k.date)}" data-h="${esc(k.hm)}" data-p="Batas"></span>`}
        <p class="hint">${esc(p.n)}, ${esc(p.r)} · ${s}</p>
        ${t && t.out ? `<details><summary>Lihat hasil</summary><div style="white-space:pre-wrap;margin:8px 0">${esc(t.out)}</div></details>` : ''}
        <div class="bar" style="margin-top:10px"><button class="btn ghost" data-act="tdone" data-id="${k.id}">${k.done ? 'Buka lagi' : 'Tandai selesai'}</button>${t && t.out ? `<button class="btn ghost" data-act="tcopy" data-id="${k.id}">Salin hasil</button>` : ''}<button class="btn danger" data-act="tdel" data-id="${k.id}">Hapus</button></div></div>`;
    }).join('') : '<div class="empty">Belum ada tugas dadakan.</div>';
    refreshDue();
  }
  $('tw').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'tkgo') {
      const title = $('tkt').value.trim(), hm = $('tkh').value;
      if (!title) { $('tkt').focus(); return; }
      const k = { id: D.nid++, title, a: +$('tke').value, date: today(), hm: okHM(hm) ? hm : D.due, done: false };
      D.tk.push(k); addTask(title, k.a, 'sedang'); S.tasks[S.tasks.length - 1].dk = k.id; save(); keep(); $('tkt').value = ''; renderTk(); return;
    }
    const k = D.tk.find(x => x.id == b.dataset.id);
    if (!k) return;
    if (b.dataset.act === 'tdone') k.done = !k.done;
    else if (b.dataset.act === 'tdel') D.tk = D.tk.filter(x => x !== k);
    else if (b.dataset.act === 'tcopy') { const t = tkTask(k); try { navigator.clipboard.writeText(t.out).then(() => b.textContent = 'Tersalin', () => { }); } catch (_) { } return; }
    keep(); renderTk();
  });
  $('tw').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'tkt') $('tkgo').click(); });

  function tab(n) {
    $('t1').classList.toggle('on', n === 1); $('t2').classList.toggle('on', n === 2);
    $('t1').setAttribute('aria-pressed', n === 1); $('t2').setAttribute('aria-pressed', n === 2);
    $('vw').style.display = n === 1 ? '' : 'none'; $('tw').style.display = n === 2 ? 'block' : 'none';
    if (n === 2) tkForm();
  }
  $('t1').onclick = () => tab(1); $('t2').onclick = () => tab(2);
  $('t1').setAttribute('aria-pressed', 'true'); $('t2').setAttribute('aria-pressed', 'false');

  // ---------- Mulai ----------
  if (D.sel == null || !cur()) D.sel = D.v.length ? D.v[D.v.length - 1].id : null;
  renderList(); renderDetail(); refreshDue();
  setInterval(tickAI, 2000);
  setInterval(renderTk, 2000);
  setInterval(refreshDue, 1000);
})();
