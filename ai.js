// ai.js: karyawan MILL.AI menjawab tugas dengan Gemini
// API key TIDAK ditulis di file ini. Key diminta saat dipakai dan disimpan di browser HP.
(() => {
  const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  const KEY = 'mill-key';
  let busy = false;

  // Matikan simulasi lama
  const last = setInterval(() => {}, 99999);
  for (let i = 1; i <= last; i++) clearInterval(i);
  seed = () => ({ tasks: [], feed: [], rev: 0, nid: 1, auto: false, sel: 0, ai: 1 });
  if (!S.ai) S = seed();

  function getKey() {
    let k = localStorage.getItem(KEY);
    if (!k) {
      k = (prompt('Tempel API key Gemini kamu:') || '').trim();
      if (k) localStorage.setItem(KEY, k);
    }
    return k;
  }

  async function ask(task) {
    const key = getKey();
    if (!key) throw new Error('API key belum diisi');
    const e = E[task.a];
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: `Kamu ${e.n}, ${e.r} di perusahaan MILL.AI. Kerjakan tugas dari CEO dalam bahasa Indonesia sederhana. Langsung beri hasilnya, ringkas, tanpa markdown. Jangan mengaku sudah melakukan hal yang tidak bisa kamu lakukan.` }] },
      contents: [{ parts: [{ text: task.title }] }]
    });
    let error;
    for (const model of MODELS) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body
      });
      const data = await res.json();
      if (res.ok) {
        const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        if (text) return text;
        error = 'Jawaban kosong';
      } else {
        error = data.error?.message || 'Error ' + res.status;
        if (/api key/i.test(error)) { localStorage.removeItem(KEY); break; }
      }
    }
    throw new Error(error);
  }

  async function run() {
    if (busy) return;
    const t = S.tasks.find(t => t.st == 'doing') || S.tasks.find(t => t.st == 'todo' && !t.err);
    if (!t) return;
    busy = true;
    t.st = 'doing'; t.pg = 50; delete t.err;
    log(`${E[t.a].n} mulai mengerjakan "${t.title}"`);
    save(); render();
    try {
      t.out = await ask(t);
      t.st = 'done';
      log(`${E[t.a].n} menyelesaikan "${t.title}"`);
    } catch (x) {
      t.st = 'todo'; t.err = x.message;
      log(`Gagal: ${x.message}`);
    }
    busy = false;
    save(); render();
  }

  const oldRender = render;
  render = () => {
    oldRender();
    $('mets').firstElementChild?.remove(); // angka rupiah lama hanya simulasi
    const list = S.tasks.filter(t => t.a == S.sel).reverse();
    if (!list.length) return;
    $('edl').innerHTML = list.map(t => `<div class="t ${t.pr}"><b>${esc(t.title)}</b>
      <small>${t.st == 'done' ? 'Selesai' : t.st == 'doing' ? 'Sedang berpikir...' : t.err ? 'Gagal: ' + esc(t.err) + '. Tekan Mulai di Task Management.' : 'Antrean'}</small>
      ${t.out ? `<div style="white-space:pre-wrap;margin:8px 0">${esc(t.out)}</div><button class="s" data-copy="${t.id}">Salin hasil</button>` : ''}</div>`).join('');
  };

  $('edl').addEventListener('click', e => {
    const t = S.tasks.find(t => t.id == e.target.dataset.copy);
    if (t) navigator.clipboard.writeText(t.out).then(() => e.target.textContent = 'Tersalin');
  });

  $('auto').parentElement.style.display = 'none';
  document.querySelector('#v-dash .sub').textContent = 'Beri perintah, karyawan menjawab satu per satu.';
  setInterval(run, 4000);
  setInterval(() => { if (view == 'off') render(); }, 2500);
  save(); render();
})();
