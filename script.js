// script.js
// Funcionalidad principal: guardar reportes en localStorage, mostrar toasts, admin demo,
// chat demo y manejo de forms. Código didáctico y listo para adaptar a backend real.

(() => {
  // --- Helpers ---
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  function toast(msg, time = 3500) {
    const wrap = $('#toastWrap');
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.style.transform = 'translateX(0)', 20);
    const h = setTimeout(() => {
      t.style.opacity = '0';
      setTimeout(()=> t.remove(), 300);
    }, time);
    return () => (clearTimeout(h), t.remove());
  }

  function uid() {
    return 'r_' + Math.random().toString(36).slice(2,9);
  }

  // --- Persistence (localStorage) ---
  const STORAGE_KEY = 'tvireports_v1';
  function loadReports() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch(e) {
      console.error(e);
      return [];
    }
  }
  function saveReports(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  // --- Elements ---
  const reportForm = $('#reportForm');
  const typeEl = $('#type');
  const descEl = $('#description');
  const evidenceEl = $('#evidence');
  const previewArea = $('#previewArea');
  const clearBtn = $('#clearForm');

  // Chat / appointment
  const chatForm = $('#chatForm');
  const chatInput = $('#chatInput');
  const chatWindow = $('#chatWindow');
  const appointmentForm = $('#appointmentForm');

  // Admin modal
  const adminBtn = $('#adminBtn');
  const adminModal = $('#adminModal');
  const closeAdmin = $('#closeAdmin');
  const closeAdmin2 = $('#closeAdmin2');
  const loginAdmin = $('#loginAdmin');
  const adminPass = $('#adminPass');
  const adminPanel = $('#adminPanel');
  const adminAuth = $('#adminAuth');
  const reportsList = $('#reportsList');
  const exportReports = $('#exportReports');

  // --- Report preview handling ---
  let currentEvidenceData = null; // data URL for preview
  evidenceEl.addEventListener('change', (ev) => {
    previewArea.innerHTML = '';
    const f = ev.target.files[0];
    if (!f) { currentEvidenceData = null; previewArea.setAttribute('aria-hidden','true'); return; }
    const reader = new FileReader();
    reader.onload = e => {
      const url = e.target.result;
      currentEvidenceData = { name: f.name, type: f.type, data: url };
      // show preview
      previewArea.setAttribute('aria-hidden','false');
      if (f.type.startsWith('image/')) {
        const img = document.createElement('img'); img.src = url; img.alt = 'Evidencia';
        previewArea.appendChild(img);
      } else if (f.type.startsWith('video/')) {
        const v = document.createElement('video'); v.src = url; v.controls = true; v.width = 180;
        previewArea.appendChild(v);
      } else {
        const p = document.createElement('div'); p.textContent = f.name; previewArea.appendChild(p);
      }
    };
    reader.readAsDataURL(f);
  });

  // --- Report form submit ---
  reportForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = typeEl.value.trim();
    const desc = descEl.value.trim();
    if (!type || !desc) return toast('Por favor completa tipo y descripción.');

    const reports = loadReports();
    const r = {
      id: uid(),
      type,
      description: desc,
      evidence: currentEvidenceData ? { name: currentEvidenceData.name, type: currentEvidenceData.type, data: currentEvidenceData.data } : null,
      createdAt: new Date().toISOString(),
      status: 'Pendiente'
    };
    reports.unshift(r);
    saveReports(reports);

    // Reset
    reportForm.reset(); previewArea.innerHTML=''; previewArea.setAttribute('aria-hidden','true'); currentEvidenceData = null;
    toast('Reporte enviado. Gracias por denunciar de forma anónima.');
  });

  clearBtn.addEventListener('click', () => {
    reportForm.reset(); previewArea.innerHTML=''; previewArea.setAttribute('aria-hidden','true'); currentEvidenceData = null;
  });

  // --- Chat demo ---
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    addChatBubble(text, 'me');
    chatInput.value = '';
    // Simulate a supportive reply (demo)
    setTimeout(() => {
      addChatBubble('Gracias por compartir. Si quieres, puedes solicitar una cita con un orientador.', 'them');
    }, 700);
  });

  function addChatBubble(text, who='them') {
    const b = document.createElement('div');
    b.className = 'bubble ' + (who === 'me' ? 'me' : 'them');
    b.textContent = text;
    chatWindow.appendChild(b);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }

  // --- Appointment form ---
  appointmentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = $('#apptDate').value;
    const time = $('#apptTime').value;
    if (!date || !time) return toast('Selecciona fecha y hora.');
    toast(`Cita solicitada: ${date} ${time}. El orientador confirmará.`);
    appointmentForm.reset();
  });

  // --- Admin modal logic ---
  adminBtn.addEventListener('click', () => {
    adminModal.setAttribute('aria-hidden','false');
  });
  closeAdmin.addEventListener('click', ()=> adminModal.setAttribute('aria-hidden','true'));
  closeAdmin2.addEventListener('click', ()=> adminModal.setAttribute('aria-hidden','true'));

  // simple demo auth
  loginAdmin.addEventListener('click', () => {
    const val = adminPass.value.trim();
    // demo password: 'admin123' (solo para demo)
    if (val === 'admin123') {
      adminAuth.style.display = 'none';
      adminPanel.style.display = 'block';
      renderReports();
    } else {
      toast('Contraseña incorrecta. (demo: admin123)');
    }
  });

  // export reports as JSON file
  exportReports.addEventListener('click', () => {
    const list = loadReports();
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reportes_tv.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Exportando JSON de reportes...');
  });

  // render list in admin
  function renderReports() {
    const list = loadReports();
    reportsList.innerHTML = '';
    if (!list.length) {
      reportsList.innerHTML = '<p class="muted">No hay reportes aún.</p>'; return;
    }
    list.forEach(r => {
      const item = document.createElement('div');
      item.className = 'card';
      const created = new Date(r.createdAt).toLocaleString();
      item.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div>
            <strong>${r.type}</strong>
            <div class="muted" style="font-size:0.9rem">${created} • ${r.status}</div>
            <p style="margin:8px 0">${escapeHtml(r.description.substring(0,250))}${r.description.length>250 ? '...' : ''}</p>
            ${r.evidence ? `<div style="margin-top:8px">
              <button class="btn ghost view-evidence" data-id="${r.id}">Ver evidencia</button>
            </div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button class="btn small mark-att" data-id="${r.id}">${r.status === 'Pendiente' ? 'Marcar atendido' : 'Marcar pendiente'}</button>
            <button class="btn ghost del-report" data-id="${r.id}">Eliminar</button>
          </div>
        </div>
      `;
      reportsList.appendChild(item);
    });

    // attach actions
    $$('.del-report').forEach(b => b.addEventListener('click', (ev) => {
      const id = ev.currentTarget.dataset.id;
      if (!confirm('Eliminar este reporte?')) return;
      const newList = loadReports().filter(x => x.id !== id);
      saveReports(newList);
      renderReports();
      toast('Reporte eliminado');
    }));

    $$('.mark-att').forEach(b => b.addEventListener('click', (ev) => {
      const id = ev.currentTarget.dataset.id;
      const arr = loadReports();
      const idx = arr.findIndex(x => x.id === id);
      if (idx === -1) return;
      arr[idx].status = arr[idx].status === 'Pendiente' ? 'Atendido' : 'Pendiente';
      saveReports(arr);
      renderReports();
      toast('Estado actualizado');
    }));

    $$('.view-evidence').forEach(b => b.addEventListener('click', (ev) => {
      const id = ev.currentTarget.dataset.id;
      const arr = loadReports();
      const r = arr.find(x=>x.id===id);
      if (!r || !r.evidence) return toast('No hay evidencia');
      openEvidenceModal(r.evidence);
    }));
  }

  // open simple evidence modal
  function openEvidenceModal(e) {
    const m = document.createElement('div');
    m.className = 'modal';
    m.style.opacity = '1';
    m.style.pointerEvents = 'auto';
    m.innerHTML = `<div class="modal-content card">
      <button class="close">&times;</button>
      <h4>Evidencia: ${escapeHtml(e.name)}</h4>
      <div style="margin-top:12px">${e.type.startsWith('image/') ? `<img src="${e.data}" style="max-width:100%;border-radius:8px" />` : `<video controls src="${e.data}" style="max-width:100%;border-radius:8px"></video>`}</div>
    </div>`;
    document.body.appendChild(m);
    m.querySelector('.close').addEventListener('click', ()=> m.remove());
    m.addEventListener('click', (ev)=> { if(ev.target === m) m.remove(); });
  }

  // small escape to avoid injection (we control content but good practice)
  function escapeHtml(s='') {
    return s.replace(/[&<>"'`]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[c]));
  }

  // --- Admin modal close by click outside ---
  adminModal.addEventListener('click', (ev) => {
    if (ev.target === adminModal) adminModal.setAttribute('aria-hidden','true');
  });

  // --- small initialization: show a welcome toast ---
  document.addEventListener('DOMContentLoaded', () => {
    toast('Bienvenido a Tu Voz Importa — demo local');
  });

  // --- utility: small keyboard shortcut to open admin (Ctrl+M) for testing ---
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
      adminModal.setAttribute('aria-hidden','false');
      adminPass.focus();
    }
  });

})();
