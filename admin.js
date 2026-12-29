/* ==========================================================================
   Emre Özkul Portfolio — Admin Panel Controller
   ========================================================================== */

(function () {
  'use strict';

  const API_BASE = window.location.protocol === 'file:' ? 'http://127.0.0.1:8765' : '';
  const TOKEN_KEY = 'emre_admin_token';
  let token = sessionStorage.getItem(TOKEN_KEY) || '';
  let state = {
    profile: {},
    projects: [],
    press: [],
    blockedDates: [],
    appointments: [],
    security: { totpEnabled: false, activeSessions: 1, lockedIpsCount: 0, recentLogs: [] },
    filter: 'ALL'
  };

  const loginView = document.getElementById('loginView');
  const adminView = document.getElementById('adminView');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');
  const toastEl = document.getElementById('toast');

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function api(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(
      API_BASE + path,
      Object.assign({ credentials: 'same-origin' }, options, { headers })
    );
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      logoutLocal();
      throw new Error(data.error || 'Oturum süresi doldu.');
    }
    if (!res.ok) throw new Error(data.error || 'İşlem başarısız oldu.');
    return data;
  }

  function logoutLocal() {
    token = '';
    sessionStorage.removeItem(TOKEN_KEY);
    adminView.classList.add('hidden');
    loginView.classList.remove('hidden');
    const totpWrap = document.getElementById('loginTotpWrap');
    const totpInput = document.getElementById('loginTotpCode');
    if (totpWrap) totpWrap.classList.add('hidden');
    if (totpInput) totpInput.value = '';
  }

  function showDashboard() {
    loginView.classList.add('hidden');
    adminView.classList.remove('hidden');
    resetInactivityTimer();
  }

  /* ---------- Login (Password + Optional 2FA) ---------- */
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    const password = document.getElementById('loginPassword').value.trim();
    const totpInput = document.getElementById('loginTotpCode');
    const totpWrap = document.getElementById('loginTotpWrap');
    const totpCode = totpInput ? totpInput.value.trim() : '';

    try {
      const res = await fetch(API_BASE + '/api/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, totpCode })
      });
      const data = await res.json().catch(() => ({}));
      if (data.requiresTotp) {
        if (totpWrap) totpWrap.classList.remove('hidden');
        if (totpInput) totpInput.focus();
        loginError.textContent = data.message || 'Lütfen Google Authenticator 6 haneli kodunu girin.';
        return;
      }
      if (!res.ok) {
        loginError.textContent = data.error || 'Şifre hatalı veya giriş başarısız.';
        return;
      }
      token = data.token;
      sessionStorage.setItem(TOKEN_KEY, token);
      document.getElementById('loginPassword').value = '';
      if (totpInput) totpInput.value = '';
      if (totpWrap) totpWrap.classList.add('hidden');
      showDashboard();
      await loadOverview();
      showToast('Admin paneline giriş yapıldı.');
    } catch (err) {
      loginError.textContent = (err && err.message) || 'Yerel sunucuya bağlanılamadı.';
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
      await api('/api/logout', { method: 'POST' });
    } catch {}
    logoutLocal();
    showToast('Çıkış yapıldı.');
  });

  document.getElementById('refreshBtn').addEventListener('click', async () => {
    try {
      await loadOverview();
      showToast('Veriler güncellendi.');
    } catch (err) {
      showToast(err.message);
    }
  });

  /* ---------- Tabs ---------- */
  const tabTitles = {
    appointments: 'Randevu Talepleri',
    profile: 'Profil & İletişim Bilgileri',
    projects: 'Proje Yönetimi',
    press: 'Basın & Etkinlikler',
    settings: 'Güvenlik & Ayarlar'
  };

  document.querySelectorAll('.side-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.side-link').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      document.getElementById(`tab-${tab}`).classList.add('active');
      document.getElementById('pageHeading').textContent = tabTitles[tab] || '';
    });
  });

  /* ---------- Load Overview ---------- */
  async function loadOverview() {
    const data = await api('/api/admin/overview');
    state.profile = data.profile || {};
    state.projects = data.projects || [];
    state.press = data.press || [];
    state.blockedDates = data.blockedDates || [];
    state.appointments = data.appointments || [];
    state.security = data.security || { totpEnabled: false, activeSessions: 1, lockedIpsCount: 0, recentLogs: [] };

    document.getElementById('statTotal').textContent = data.stats.totalAppointments;
    document.getElementById('statNew').textContent = data.stats.newAppointments;
    document.getElementById('statConfirmed').textContent = data.stats.confirmedAppointments;
    document.getElementById('statProjects').textContent = data.stats.totalProjects;
    document.getElementById('navNewBadge').textContent = data.stats.newAppointments;

    const pwAlert = document.getElementById('defaultPwAlert');
    if (data.isDefaultPassword) pwAlert.classList.remove('hidden');
    else pwAlert.classList.add('hidden');

    renderAppointments();
    renderAvailabilityToggle();
    renderBlockedDates();
    fillProfileForm();
    renderAdminProjects();
    renderAdminPress();
    renderSecurityPanel();

    const syncEl = document.getElementById('syncIndicator');
    if (syncEl) {
      const nowStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      syncEl.textContent = `Otomatik: 30 dk · Son: ${nowStr}`;
    }
  }

  /* ---------- Appointments Tab ---------- */
  document.querySelectorAll('#apptFilters .filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#apptFilters .filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.filter = pill.dataset.filter;
      renderAppointments();
    });
  });

  function formatDateTR(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  function extractPhoneForWa(contact) {
    const digits = String(contact || '').replace(/\D+/g, '');
    if (digits.length === 10 && digits.startsWith('5')) return '90' + digits;
    if (digits.length === 11 && digits.startsWith('05')) return '90' + digits.slice(1);
    if (digits.length === 12 && digits.startsWith('905')) return digits;
    return null;
  }

  function renderAppointments() {
    const list = document.getElementById('apptList');
    const items =
      state.filter === 'ALL'
        ? state.appointments
        : state.appointments.filter((a) => a.status === state.filter);

    if (items.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          Henüz bu kategoride randevu talebi yok. Ana sitedeki randevu formu doldurulduğunda talepler otomatik olarak burada listelenir.
        </div>`;
      return;
    }

    list.innerHTML = items
      .map((a) => {
        const waDigits = extractPhoneForWa(a.contact);
        const waReply = waDigits
          ? `<a class="btn btn-wa btn-sm" target="_blank" rel="noopener noreferrer" href="https://wa.me/${waDigits}?text=${encodeURIComponent(
              `Merhaba ${a.name}, web sitem üzerinden ilettiğiniz randevu talebiniz (${a.topic}) elime ulaştı.`
            )}">WhatsApp Yanıtla</a>`
          : '';

        return `
          <article class="appt-card" data-id="${escapeHtml(a.id)}">
            <div class="appt-top">
              <div>
                <div class="appt-name">${escapeHtml(a.name)}</div>
                <div class="appt-meta">${escapeHtml(a.contact)}${a.email ? ` · ${escapeHtml(a.email)}` : ''} · ${escapeHtml(formatDateTR(a.createdAt))} · ${escapeHtml(a.channel || 'Web')}</div>
              </div>
              <span class="status-chip status-${escapeHtml(a.status)}">${escapeHtml(a.status)}</span>
            </div>
            <div class="appt-details">
              <span><strong>Konu:</strong> ${escapeHtml(a.topic)}</span>
              <span><strong>Tarih:</strong> ${escapeHtml(a.date || 'Belirtilmedi')}</span>
              <span><strong>Saat:</strong> ${escapeHtml(a.time || 'Esnek')}</span>
            </div>
            <div class="appt-msg">${escapeHtml(a.message)}</div>
            <div class="appt-actions">
              <select class="appt-status-select" data-id="${escapeHtml(a.id)}">
                ${['Yeni', 'Onaylandı', 'Tamamlandı', 'İptal']
                  .map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>Durum: ${s}</option>`)
                  .join('')}
              </select>
              ${waReply}
              <button class="btn btn-danger btn-sm appt-delete-btn" data-id="${escapeHtml(a.id)}">Sil</button>
            </div>
          </article>`;
      })
      .join('');

    list.querySelectorAll('.appt-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await api(`/api/admin/appointments/${sel.dataset.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value })
          });
          await loadOverview();
          showToast(`Randevu durumu "${sel.value}" olarak güncellendi.`);
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    list.querySelectorAll('.appt-delete-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Bu randevu kaydını silmek istediğinize emin misiniz?')) return;
        try {
          await api(`/api/admin/appointments/${btn.dataset.id}`, { method: 'DELETE' });
          await loadOverview();
          showToast('Randevu silindi.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  /* ---------- Input Mask Helpers (Letters / Digits / TR +90 5 Phone) ---------- */
  function sanitizeLettersOnly(val) {
    return String(val || '').replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ\s]/g, '');
  }

  function capitalizeTurkishWords(val) {
    const cleaned = sanitizeLettersOnly(val);
    return cleaned.replace(/(^|\s+)([a-zA-ZçğıöşüÇĞİÖŞÜ])([a-zA-ZçğıöşüÇĞİÖŞÜ]*)/g, (_, sp, first, rest) => {
      return sp + first.toLocaleUpperCase('tr-TR') + rest.toLocaleLowerCase('tr-TR');
    });
  }

  function sanitizeDigitsOnly(val, maxLen) {
    return String(val || '').replace(/\D+/g, '').slice(0, maxLen);
  }

  function formatDateDigits(val) {
    const d = sanitizeDigitsOnly(val, 8);
    if (d.length <= 2) return d;
    if (d.length <= 4) return d.slice(0, 2) + '.' + d.slice(2);
    return d.slice(0, 2) + '.' + d.slice(2, 4) + '.' + d.slice(4);
  }

  function formatTrMobile(raw) {
    let digits = String(raw || '').replace(/\D+/g, '');
    if (digits.startsWith('90')) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = digits.slice(1);
    if (digits.startsWith('5')) digits = digits.slice(1);
    const rest = digits.slice(0, 9);
    const p1 = rest.slice(0, 2);
    const p2 = rest.slice(2, 5);
    const p3 = rest.slice(5, 7);
    const p4 = rest.slice(7, 9);
    let out = '+90 5' + p1;
    if (p2) out += ' ' + p2;
    if (p3) out += ' ' + p3;
    if (p4) out += ' ' + p4;
    return out;
  }

  function bindAdminInputGuards() {
    ['pfName', 'pfBirthPlace'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const pos = el.selectionStart;
        const beforeLen = el.value.length;
        const formatted = capitalizeTurkishWords(el.value);
        if (el.value !== formatted) {
          el.value = formatted;
          const nextPos = Math.max(0, (pos || 0) + (formatted.length - beforeLen));
          try { el.setSelectionRange(nextPos, nextPos); } catch {}
        }
      });
    });

    const startEl = document.getElementById('pfAssuvaStart');
    if (startEl) {
      startEl.addEventListener('input', () => {
        startEl.value = sanitizeDigitsOnly(startEl.value, 4);
      });
    }

    const bDateEl = document.getElementById('pfBirthDate');
    if (bDateEl) {
      bDateEl.addEventListener('input', () => {
        bDateEl.value = formatDateDigits(bDateEl.value);
      });
    }

    const phoneEl = document.getElementById('pfPhone');
    if (phoneEl) {
      phoneEl.addEventListener('focus', () => {
        if (!phoneEl.value.startsWith('+90 5')) phoneEl.value = '+90 5';
        setTimeout(() => {
          if (phoneEl.selectionStart < 5) {
            phoneEl.setSelectionRange(phoneEl.value.length, phoneEl.value.length);
          }
        }, 0);
      });
      phoneEl.addEventListener('keydown', (e) => {
        const pos = phoneEl.selectionStart;
        const end = phoneEl.selectionEnd;
        if ((e.key === 'Backspace' && pos <= 5 && end <= 5) || (e.key === 'Delete' && pos < 5)) {
          e.preventDefault();
        }
      });
      phoneEl.addEventListener('input', () => {
        phoneEl.value = formatTrMobile(phoneEl.value);
      });
    }
  }
  bindAdminInputGuards();

  /* ---------- Profile Tab ---------- */
  function renderPhotoPreview() {
    const el = document.getElementById('adminPhotoPreview');
    const photoSrc = state.profile.photo || state.profile.coverPhoto || '';
    if (photoSrc) {
      el.innerHTML = `<img src="${escapeHtml(photoSrc)}" alt="Emre Özkul Profil Fotoğrafı" />`;
    } else {
      el.textContent = 'EÖ';
    }
  }

  function fillProfileForm() {
    const p = state.profile;
    document.getElementById('pfName').value = p.name || '';
    document.getElementById('pfRole').value = p.role || '';
    document.getElementById('pfCompany').value = p.company || '';
    document.getElementById('pfLocation').value = p.location || '';
    const addrEl = document.getElementById('pfAddress');
    if (addrEl) addrEl.value = p.address || '';
    document.getElementById('pfUniversity').value = p.university || '';
    document.getElementById('pfAssuvaStart').value = p.assuvaStartYear || '';
    document.getElementById('pfBirthDate').value = p.birthDate || '';
    document.getElementById('pfBirthPlace').value = p.birthPlace || '';
    document.getElementById('pfPhone').value = formatTrMobile(p.phoneDisplay || '+90 554 126 44 23');
    document.getElementById('pfEmail').value = p.email || '';
    document.getElementById('pfLinkedin').value = p.linkedin || '';
    document.getElementById('pfGithub').value = p.github || '';
    document.getElementById('pfCoverPhoto').value = p.coverPhoto || '';
    document.getElementById('pfCoverCaption').value = p.coverCaption || '';
    document.getElementById('pfHeroDesc').value = p.heroDesc || '';
    document.getElementById('pfQuote').value = p.quote || '';
    document.getElementById('pfQuoteCite').value = p.quoteCite || '';
    document.getElementById('pfAboutLead').value = p.aboutLead || '';
    document.getElementById('pfAboutP1').value = p.aboutP1 || '';
    document.getElementById('pfAboutP2').value = p.aboutP2 || '';
    const availEl = document.getElementById('pfAvailability');
    if (availEl) availEl.value = p.availabilityStatus || 'available';
    const showConsEl = document.getElementById('pfShowConsulting');
    if (showConsEl) showConsEl.checked = p.showConsulting !== false;
    renderPhotoPreview();
  }

  async function uploadImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await api('/api/admin/upload', {
            method: 'POST',
            body: JSON.stringify({ dataUrl: reader.result })
          });
          resolve(res.path);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Dosya okunamadı.'));
      reader.readAsDataURL(file);
    });
  }

  document.getElementById('profilePhotoFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast('Fotoğraf yükleniyor...');
      const path = await uploadImageFile(file);
      state.profile.photo = path;
      renderPhotoPreview();
      showToast('Fotoğraf yüklendi. Kaydet butonuna basarak yayınlayın.');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('clearPhotoBtn').addEventListener('click', () => {
    state.profile.photo = '';
    renderPhotoPreview();
    showToast('Fotoğraf kaldırıldı. Kaydet butonuna basın.');
  });

  document.getElementById('coverPhotoFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast('Kapak fotoğrafı yükleniyor...');
      const path = await uploadImageFile(file);
      document.getElementById('pfCoverPhoto').value = path;
      state.profile.coverPhoto = path;
      showToast('Kapak fotoğrafı yüklendi. Kaydet butonuna basarak yayınlayın.');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formattedPhone = formatTrMobile(document.getElementById('pfPhone').value);
    if (!/^\+90 5\d{2} \d{3} \d{2} \d{2}$/.test(formattedPhone)) {
      showToast('Lütfen +90 5 ile başlayan eksiksiz bir TR telefon numarası girin.');
      return;
    }
    const updated = Object.assign({}, state.profile, {
      name: sanitizeLettersOnly(document.getElementById('pfName').value).replace(/\s+/g, ' ').trim(),
      role: document.getElementById('pfRole').value.trim(),
      company: document.getElementById('pfCompany').value.trim(),
      location: document.getElementById('pfLocation').value.trim(),
      address: document.getElementById('pfAddress')?.value.trim() || '',
      university: document.getElementById('pfUniversity').value.trim(),
      assuvaStartYear: sanitizeDigitsOnly(document.getElementById('pfAssuvaStart').value, 4),
      birthDate: formatDateDigits(document.getElementById('pfBirthDate').value),
      birthPlace: sanitizeLettersOnly(document.getElementById('pfBirthPlace').value).replace(/\s+/g, ' ').trim(),
      phoneDisplay: formattedPhone,
      email: document.getElementById('pfEmail').value.trim(),
      linkedin: document.getElementById('pfLinkedin').value.trim(),
      github: document.getElementById('pfGithub').value.trim(),
      coverPhoto: document.getElementById('pfCoverPhoto').value.trim(),
      coverCaption: document.getElementById('pfCoverCaption').value.trim(),
      heroDesc: document.getElementById('pfHeroDesc').value.trim(),
      quote: document.getElementById('pfQuote').value.trim(),
      quoteCite: document.getElementById('pfQuoteCite').value.trim(),
      aboutLead: document.getElementById('pfAboutLead').value.trim(),
      aboutP1: document.getElementById('pfAboutP1').value.trim(),
      aboutP2: document.getElementById('pfAboutP2').value.trim(),
      availabilityStatus: document.getElementById('pfAvailability')?.value || 'available',
      showConsulting: document.getElementById('pfShowConsulting')?.checked !== false
    });
    try {
      await api('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ profile: updated })
      });
      await loadOverview();
      showToast('Profil bilgileri canlı siteye kaydedildi!');
    } catch (err) {
      showToast(err.message);
    }
  });

  /* ---------- Projects Tab ---------- */
  const projectEditorForm = document.getElementById('projectEditorForm');

  function renderAdminProjects() {
    const container = document.getElementById('adminProjectsList');
    container.innerHTML = state.projects
      .map(
        (p) => `
          <div class="item-row-card">
            <div class="item-row-info">
              <div class="item-row-code">${escapeHtml(p.code || 'PROJE')}</div>
              <div class="item-row-title">${escapeHtml(p.title)}</div>
              <p class="item-row-desc">${escapeHtml((p.description || '').slice(0, 140))}...</p>
            </div>
            <div class="inline-btns">
              <button type="button" class="btn btn-secondary btn-sm proj-edit-btn" data-id="${escapeHtml(p.id)}">Düzenle</button>
              <button type="button" class="btn btn-danger btn-sm proj-del-btn" data-id="${escapeHtml(p.id)}">Sil</button>
            </div>
          </div>`
      )
      .join('');

    container.querySelectorAll('.proj-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openProjectEditor(btn.dataset.id));
    });

    container.querySelectorAll('.proj-del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Bu projeyi silmek istediğinize emin misiniz?')) return;
        const next = state.projects.filter((p) => p.id !== btn.dataset.id);
        try {
          await api('/api/admin/content', {
            method: 'PUT',
            body: JSON.stringify({ projects: next })
          });
          await loadOverview();
          showToast('Proje silindi.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  function openProjectEditor(id) {
    const p = id ? state.projects.find((item) => item.id === id) : null;
    document.getElementById('projEditorTitle').textContent = p ? 'Proje Düzenle' : 'Yeni Proje Ekle';
    document.getElementById('peId').value = p ? p.id : '';
    document.getElementById('peTitle').value = p ? p.title : '';
    document.getElementById('peCode').value = p ? p.code || '' : '';
    document.getElementById('peReleaseDate').value = p ? p.releaseDate || '' : '';
    document.getElementById('peBadge1').value = p ? p.badge1 || '' : '';
    document.getElementById('peBadge2').value = p ? p.badge2 || '' : '';
    document.getElementById('peDesc').value = p ? p.description || '' : '';
    document.getElementById('peHighlights').value = p ? (p.highlights || []).join('\n') : '';
    document.getElementById('peTags').value = p ? (p.tags || []).join(', ') : '';
    document.getElementById('peImage').value = p ? p.image || '' : '';
    document.getElementById('peCaption').value = p ? p.imageCaption || '' : '';
    document.getElementById('peFeatured').checked = p ? Boolean(p.featured) : true;
    projectEditorForm.classList.remove('hidden');
    projectEditorForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  document.getElementById('addProjectBtn').addEventListener('click', () => openProjectEditor(null));
  document.getElementById('cancelProjEdit').addEventListener('click', () => {
    projectEditorForm.classList.add('hidden');
  });

  document.getElementById('peImageFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      showToast('Görsel yükleniyor...');
      const path = await uploadImageFile(file);
      document.getElementById('peImage').value = path;
      showToast('Proje görseli yüklendi.');
    } catch (err) {
      showToast(err.message);
    }
  });

  projectEditorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const existingId = document.getElementById('peId').value;
    const existing = state.projects.find((p) => p.id === existingId);
    const entry = {
      id: existingId || 'prj-' + Date.now(),
      code: document.getElementById('peCode').value.trim(),
      releaseDate: document.getElementById('peReleaseDate').value.trim(),
      badge1: document.getElementById('peBadge1').value.trim(),
      badge2: document.getElementById('peBadge2').value.trim(),
      badgeColor: existing ? existing.badgeColor : 'amber',
      title: document.getElementById('peTitle').value.trim(),
      description: document.getElementById('peDesc').value.trim(),
      highlights: document
        .getElementById('peHighlights')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      tags: document
        .getElementById('peTags')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      image: document.getElementById('peImage').value.trim(),
      imageCaption: document.getElementById('peCaption').value.trim(),
      containImage: existing ? Boolean(existing.containImage) : false,
      featured: document.getElementById('peFeatured').checked,
      specs: existing ? existing.specs || [] : []
    };

    const next = existingId
      ? state.projects.map((p) => (p.id === existingId ? entry : p))
      : [...state.projects, entry];

    try {
      await api('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ projects: next })
      });
      projectEditorForm.classList.add('hidden');
      await loadOverview();
      showToast('Proje canlı siteye kaydedildi!');
    } catch (err) {
      showToast(err.message);
    }
  });

  /* ---------- Press Tab ---------- */
  const pressEditorForm = document.getElementById('pressEditorForm');

  function renderAdminPress() {
    const container = document.getElementById('adminPressList');
    container.innerHTML = state.press
      .map(
        (item) => `
          <div class="item-row-card">
            <div class="item-row-info">
              <div class="item-row-code">${escapeHtml(item.source)}</div>
              <div class="item-row-title">${escapeHtml(item.title)}</div>
              <p class="item-row-desc">${escapeHtml(item.summary)}</p>
            </div>
            <div class="inline-btns">
              <button type="button" class="btn btn-secondary btn-sm press-edit-btn" data-id="${escapeHtml(item.id)}">Düzenle</button>
              <button type="button" class="btn btn-danger btn-sm press-del-btn" data-id="${escapeHtml(item.id)}">Sil</button>
            </div>
          </div>`
      )
      .join('');

    container.querySelectorAll('.press-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openPressEditor(btn.dataset.id));
    });

    container.querySelectorAll('.press-del-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Bu basın/etkinlik kaydını silmek istediğinize emin misiniz?')) return;
        const next = state.press.filter((x) => x.id !== btn.dataset.id);
        try {
          await api('/api/admin/content', {
            method: 'PUT',
            body: JSON.stringify({ press: next })
          });
          await loadOverview();
          showToast('Kayıt silindi.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  function openPressEditor(id) {
    const item = id ? state.press.find((x) => x.id === id) : null;
    document.getElementById('pressEditorTitle').textContent = item ? 'Kaydı Düzenle' : 'Yeni Basın / Etkinlik Ekle';
    document.getElementById('prId').value = item ? item.id : '';
    document.getElementById('prSource').value = item ? item.source : '';
    document.getElementById('prTag').value = item ? item.tag : '';
    document.getElementById('prTitle').value = item ? item.title : '';
    document.getElementById('prSummary').value = item ? item.summary : '';
    pressEditorForm.classList.remove('hidden');
  }

  document.getElementById('addPressBtn').addEventListener('click', () => openPressEditor(null));
  document.getElementById('cancelPressEdit').addEventListener('click', () => {
    pressEditorForm.classList.add('hidden');
  });

  pressEditorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('prId').value;
    const entry = {
      id: id || 'press-' + Date.now(),
      source: document.getElementById('prSource').value.trim(),
      tag: document.getElementById('prTag').value.trim(),
      title: document.getElementById('prTitle').value.trim(),
      summary: document.getElementById('prSummary').value.trim()
    };
    const next = id
      ? state.press.map((x) => (x.id === id ? entry : x))
      : [...state.press, entry];

    try {
      await api('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ press: next })
      });
      pressEditorForm.classList.add('hidden');
      await loadOverview();
      showToast('Basın / etkinlik kaydı güncellendi!');
    } catch (err) {
      showToast(err.message);
    }
  });

  /* ---------- Export Appointments to Excel (CSV UTF-8 BOM) ---------- */
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      if (!state.appointments.length) {
        showToast('Dışa aktarılacak randevu kaydı bulunmuyor.');
        return;
      }
      const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['Kayıt No', 'Oluşturma', 'Ad Soyad', 'Telefon', 'Konu', 'Tarih', 'Saat', 'Kanal', 'Durum', 'Mesaj'];
      const rows = state.appointments.map((a) => [
        a.id,
        formatDateTR(a.createdAt),
        a.name,
        a.contact,
        a.topic,
        a.date,
        a.time,
        a.channel,
        a.status,
        a.message
      ]);
      const csvText = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const today = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `randevular_${today}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Randevular Excel (CSV) olarak indirildi.');
    });
  }

  /* ---------- Instant Müsait / Müsait Değil Toggle ---------- */
  function renderAvailabilityToggle() {
    const isOpen = state.profile.acceptingAppointments !== false;
    const box = document.getElementById('availToggleBox');
    const pill = document.getElementById('availStatePill');
    const desc = document.getElementById('availStateDesc');
    const btnAvail = document.getElementById('btnSetAvailable');
    const btnUnavail = document.getElementById('btnSetUnavailable');
    if (!box || !pill || !btnAvail || !btnUnavail) return;

    box.classList.toggle('is-open', isOpen);
    box.classList.toggle('is-closed', !isOpen);
    btnAvail.classList.toggle('active', isOpen);
    btnUnavail.classList.toggle('active', !isOpen);
    pill.textContent = isOpen ? '● MÜSAİT — RANDEVU AÇIK' : '● MÜSAİT DEĞİL — RANDEVU KAPALI';
    if (desc) {
      desc.textContent = isOpen
        ? 'Müşteriler siteden randevu alabilir. “Müsait Değil” seçildiğinde randevu formu anında kilitlenir.'
        : 'Randevu alımı şu an KAPALI. Müşteriler sitede “Müsait Değil” uyarısını görür ve randevu gönderemez.';
    }
  }

  async function setAppointmentAvailability(accepting) {
    const btnAvail = document.getElementById('btnSetAvailable');
    const btnUnavail = document.getElementById('btnSetUnavailable');
    if (btnAvail) btnAvail.disabled = true;
    if (btnUnavail) btnUnavail.disabled = true;
    try {
      const nextProfile = Object.assign({}, state.profile, {
        acceptingAppointments: accepting,
        availabilityStatus: accepting ? 'available' : 'busy'
      });
      await api('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ profile: nextProfile })
      });
      await loadOverview();
      showToast(accepting ? '✓ Durum: Müsait — Randevu alımı AÇILDI!' : '✕ Durum: Müsait Değil — Randevu alımı KAPATILDI!');
    } catch (err) {
      showToast(err.message);
    } finally {
      if (btnAvail) btnAvail.disabled = false;
      if (btnUnavail) btnUnavail.disabled = false;
    }
  }

  const btnSetAvailable = document.getElementById('btnSetAvailable');
  const btnSetUnavailable = document.getElementById('btnSetUnavailable');
  if (btnSetAvailable) btnSetAvailable.addEventListener('click', () => setAppointmentAvailability(true));
  if (btnSetUnavailable) btnSetUnavailable.addEventListener('click', () => setAppointmentAvailability(false));

  /* ---------- Blocked / Unavailable Dates Manager ---------- */
  const blockDateInput = document.getElementById('blockDateInput');
  const blockedDateForm = document.getElementById('blockedDateForm');

  if (blockDateInput) {
    const d = new Date();
    const minStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    blockDateInput.setAttribute('min', minStr);
  }

  function renderBlockedDates() {
    const list = document.getElementById('blockedDatesList');
    if (!list) return;
    if (!state.blockedDates.length) {
      list.innerHTML = '<span class="hint">Kapalı gün eklenmedi — tüm ileri tarihler randevuya açık.</span>';
      return;
    }
    list.innerHTML = state.blockedDates
      .map((b) => {
        const trDate = (b.date || '').split('-').reverse().join('.');
        return `<span class="blocked-chip">${escapeHtml(trDate)}${b.note ? ` · ${escapeHtml(b.note)}` : ''}<button type="button" class="unblock-btn" data-date="${escapeHtml(b.date)}" aria-label="Günü aç">✕</button></span>`;
      })
      .join('');

    list.querySelectorAll('.unblock-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const next = state.blockedDates.filter((x) => x.date !== btn.dataset.date);
        try {
          await api('/api/admin/content', {
            method: 'PUT',
            body: JSON.stringify({ blockedDates: next })
          });
          await loadOverview();
          showToast('Gün tekrar randevuya açıldı.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  if (blockedDateForm) {
    blockedDateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = document.getElementById('blockDateInput').value;
      const note = document.getElementById('blockNoteInput').value.trim();
      if (!date) return;
      const exists = state.blockedDates.some((b) => b.date === date);
      const next = exists
        ? state.blockedDates.map((b) => (b.date === date ? { date, note } : b))
        : [...state.blockedDates, { date, note }].sort((a, b) => a.date.localeCompare(b.date));
      try {
        await api('/api/admin/content', {
          method: 'PUT',
          body: JSON.stringify({ blockedDates: next })
        });
        blockedDateForm.reset();
        await loadOverview();
        showToast('Seçilen gün randevuya kapatıldı.');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  /* ---------- Password Tab ---------- */
  document.getElementById('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('curPw').value;
    const newPassword = document.getElementById('newPw').value;
    const newPassword2 = document.getElementById('newPw2').value;
    if (newPassword !== newPassword2) {
      showToast('Yeni şifreler eşleşmiyor.');
      return;
    }
    try {
      await api('/api/admin/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      e.target.reset();
      await loadOverview();
      showToast('Yönetici şifresi güncellendi!');
    } catch (err) {
      showToast(err.message);
    }
  });

  /* ---------- Security Center (2FA, Logs, Backup, Logout All, Auto-Lock) ---------- */
  const logTypeLabels = {
    LOGIN_OK: { label: 'Giriş Başarılı', cls: 'ok' },
    LOGIN_FAIL: { label: 'Hatalı Şifre', cls: 'warn' },
    LOGIN_LOCKED: { label: 'IP Kilitlendi', cls: 'danger' },
    TOTP_FAIL: { label: 'Hatalı 2FA', cls: 'danger' },
    TOTP_ENABLED: { label: '2FA Açıldı', cls: 'ok' },
    TOTP_DISABLED: { label: '2FA Kapatıldı', cls: 'warn' },
    LOGOUT: { label: 'Çıkış', cls: 'info' },
    LOGOUT_ALL: { label: 'Toplu Çıkış', cls: 'warn' },
    PASSWORD_CHANGED: { label: 'Şifre Değişti', cls: 'info' },
    BACKUP_EXPORT: { label: 'Yedek İndirildi', cls: 'info' },
    BACKUP_RESTORE: { label: 'Yedek Yüklendi', cls: 'warn' },
    APPT_SPAM_BLOCKED: { label: 'Spam Engellendi', cls: 'danger' }
  };

  function renderSecurityPanel() {
    const sec = state.security || {};
    const badge = document.getElementById('totpStatusBadge');
    const offBox = document.getElementById('totpOffBox');
    const onBox = document.getElementById('totpOnBox');
    const setupBox = document.getElementById('totpSetupBox');

    if (badge && offBox && onBox) {
      if (sec.totpEnabled) {
        badge.textContent = 'AKTİF';
        badge.classList.add('active');
        offBox.classList.add('hidden');
        onBox.classList.remove('hidden');
        if (setupBox) setupBox.classList.add('hidden');
      } else {
        badge.textContent = 'KAPALI';
        badge.classList.remove('active');
        offBox.classList.remove('hidden');
        onBox.classList.add('hidden');
      }
    }

    const activeEl = document.getElementById('secActiveSessions');
    const lockedEl = document.getElementById('secLockedIps');
    if (activeEl) activeEl.textContent = String(sec.activeSessions ?? 1);
    if (lockedEl) lockedEl.textContent = String(sec.lockedIpsCount ?? 0);

    const logsList = document.getElementById('securityLogsList');
    if (logsList) {
      const logs = Array.isArray(sec.recentLogs) ? sec.recentLogs : [];
      if (!logs.length) {
        logsList.innerHTML = '<span class="hint">Henüz güvenlik kaydı bulunmuyor.</span>';
      } else {
        logsList.innerHTML = logs
          .map((l) => {
            const meta = logTypeLabels[l.type] || { label: l.type, cls: 'info' };
            return `
              <div class="sec-log-row">
                <span class="sec-log-time">${escapeHtml(formatDateTR(l.time))}</span>
                <span class="sec-log-type ${meta.cls}">${escapeHtml(meta.label)}</span>
                <span class="sec-log-ip">${escapeHtml(l.ip)}</span>
                <span>${escapeHtml(l.detail)}</span>
              </div>
            `;
          })
          .join('');
      }
    }
  }

  const start2faBtn = document.getElementById('start2faBtn');
  if (start2faBtn) {
    start2faBtn.addEventListener('click', async () => {
      try {
        const res = await api('/api/admin/2fa/setup', { method: 'POST', body: '{}' });
        document.getElementById('totpSecretText').textContent = res.secret;
        document.getElementById('totpQrImg').src =
          'https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=' +
          encodeURIComponent(res.otpauthUrl);
        document.getElementById('totpSetupBox').classList.remove('hidden');
        showToast('QR kod hazır. Authenticator uygulamasıyla okutun.');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  const enable2faBtn = document.getElementById('enable2faBtn');
  if (enable2faBtn) {
    enable2faBtn.addEventListener('click', async () => {
      const code = document.getElementById('totpVerifyInput').value.trim();
      if (!/^\d{6}$/.test(code)) {
        showToast('Lütfen 6 haneli doğrulama kodunu girin.');
        return;
      }
      try {
        await api('/api/admin/2fa/enable', { method: 'POST', body: JSON.stringify({ code }) });
        document.getElementById('totpVerifyInput').value = '';
        await loadOverview();
        showToast('2FA başarıyla aktifleştirildi!');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  const disable2faBtn = document.getElementById('disable2faBtn');
  if (disable2faBtn) {
    disable2faBtn.addEventListener('click', async () => {
      const pw = document.getElementById('disable2faPw').value;
      if (!pw) {
        showToast('2FA kapatmak için mevcut şifrenizi girin.');
        return;
      }
      try {
        await api('/api/admin/2fa/disable', { method: 'POST', body: JSON.stringify({ password: pw }) });
        document.getElementById('disable2faPw').value = '';
        await loadOverview();
        showToast('2FA devre dışı bırakıldı.');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  const logoutAllBtn = document.getElementById('logoutAllBtn');
  if (logoutAllBtn) {
    logoutAllBtn.addEventListener('click', async () => {
      if (!confirm('Tüm cihazlardaki açık admin oturumları kapatılacak. Devam edilsin mi?')) return;
      try {
        await api('/api/admin/logout-all', { method: 'POST', body: '{}' });
        logoutLocal();
        showToast('Tüm cihazlardaki oturumlar sonlandırıldı.');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  const downloadBackupBtn = document.getElementById('downloadBackupBtn');
  if (downloadBackupBtn) {
    downloadBackupBtn.addEventListener('click', async () => {
      try {
        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(API_BASE + '/api/admin/backup', { credentials: 'same-origin', headers });
        if (!res.ok) throw new Error('Yedek indirilemedi.');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `emre_ozkul_yedek_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        await loadOverview();
        showToast('Tam yedek (.json) indirildi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  const restoreBackupFile = document.getElementById('restoreBackupFile');
  if (restoreBackupFile) {
    restoreBackupFile.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!confirm('Seçilen yedek dosyası mevcut site verilerinin üzerine yazılacak. Onaylıyor musunuz?')) {
        e.target.value = '';
        return;
      }
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        await api('/api/admin/restore', { method: 'POST', body: JSON.stringify(parsed) });
        await loadOverview();
        showToast('Yedek başarıyla geri yüklendi!');
      } catch (err) {
        showToast(err.message || 'Geçersiz yedek dosyası.');
      } finally {
        e.target.value = '';
      }
    });
  }

  /* ---------- 15-Minute Inactivity Auto-Lock ---------- */
  const INACTIVITY_LOCK_MS = 15 * 60 * 1000;
  let inactivityTimer = null;

  function resetInactivityTimer() {
    clearTimeout(inactivityTimer);
    if (!adminView || adminView.classList.contains('hidden')) return;
    inactivityTimer = setTimeout(async () => {
      try {
        await api('/api/logout', { method: 'POST', body: '{}' });
      } catch {}
      logoutLocal();
      showToast('15 dakika hareketsizlik nedeniyle oturum otomatik kilitlendi.');
    }, INACTIVITY_LOCK_MS);
  }

  ['mousemove', 'keydown', 'click', 'touchstart'].forEach((evt) => {
    document.addEventListener(evt, resetInactivityTimer, { passive: true });
  });

  /* ---------- Auto-resume session (Cookie or SessionStorage) & live polling ---------- */
  loadOverview()
    .then(() => showDashboard())
    .catch(() => {
      if (token) logoutLocal();
    });

  const HALF_HOUR_MS = 30 * 60 * 1000;
  setInterval(() => {
    if (!adminView.classList.contains('hidden')) {
      loadOverview()
        .then(() => showToast('Randevular otomatik olarak güncellendi (30 dk).'))
        .catch(() => {});
    }
  }, HALF_HOUR_MS);
})();
