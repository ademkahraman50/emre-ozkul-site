/* ==========================================================================
   Emre Özkul Portfolio — Dynamic Content Hydration, LiDAR Simulator,
   Appointment Persistence + Direct WhatsApp/SMS Dispatch
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- Always Scroll To Top On Page Reload ---------- */
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  function snapToTop() {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }
  window.addEventListener('beforeunload', snapToTop);
  window.addEventListener('load', () => {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    snapToTop();
    setTimeout(snapToTop, 40);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) snapToTop();
  });

  const API_BASE = window.location.protocol === 'file:' ? 'http://127.0.0.1:8765' : '';

  let currentProfile = {
    name: 'Emre Özkul',
    role: 'Elektrik-Elektronik Mühendisi',
    company: 'Assuva Uzay ve Havacılık Savunma Sanayi',
    location: 'Avanos, Nevşehir / Türkiye',
    phoneDisplay: '+90 554 126 44 23',
    phoneRaw: '905541264423',
    showConsulting: true
  };

  let projectsCatalog = {};
  let latestProjects = [];
  let latestTimeline = [];
  let blockedDates = [];
  let currentLang = localStorage.getItem('emre_site_lang') || 'tr';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- Mobile Menu Toggle ---------- */
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Scroll Reveal ---------- */
  function initReveal() {
    const reveals = document.querySelectorAll('.reveal:not(.visible)');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach((el) => io.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add('visible'));
    }
  }
  initReveal();

  /* ---------- Dynamic Content Hydration from /api/content ---------- */
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.textContent = val;
  }

  function applyProfile(profile) {
    if (!profile) return;
    currentProfile = Object.assign({}, currentProfile, profile);

    const initials = (profile.name || 'EÖ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');

    setText('heroName', profile.name);
    setText('heroRole', profile.role);
    setText('heroDesc', profile.heroDesc);
    if (profile.quote) setText('heroQuote', `“${profile.quote.replace(/^[“"]|[”"]$/g, '')}”`);
    if (profile.quoteCite) setText('heroQuoteCite', `— ${profile.quoteCite.replace(/^—\s*/, '')}`);
    setText(
      'heroEyebrow',
      `${(profile.company || '').toUpperCase()} · ${(profile.location || '').split('/')[0].trim().toUpperCase()}`
    );

    setText('aboutLead', profile.aboutLead);
    setText('aboutP1', profile.aboutP1);
    setText('aboutP2', profile.aboutP2);
    setText('profileName', profile.name);
    setText('profileRole', profile.role);
    setText('profileCompany', profile.companyShort || profile.company);
    setText('profileLocation', profile.location);

    const assuvaStartEl = document.getElementById('profileAssuvaStart');
    if (assuvaStartEl) {
      if (profile.assuvaStartYear) {
        assuvaStartEl.textContent = profile.assuvaStartYear;
        assuvaStartEl.classList.remove('muted-val');
      } else {
        assuvaStartEl.textContent = 'Admin’den eklenecek (2025+ aktif)';
        assuvaStartEl.classList.add('muted-val');
      }
    }

    const uniEl = document.getElementById('profileUniversity');
    if (uniEl) {
      uniEl.textContent = profile.university || 'Elektrik-Elektronik Mühendisliği';
    }
    const bDateEl = document.getElementById('profileBirthDate');
    if (bDateEl) {
      if (profile.birthDate) {
        bDateEl.textContent = profile.birthDate;
        bDateEl.classList.remove('muted-val');
      } else {
        bDateEl.textContent = 'Admin panelinden eklenecek';
        bDateEl.classList.add('muted-val');
      }
    }
    const bPlaceEl = document.getElementById('profileBirthPlace');
    if (bPlaceEl) {
      if (profile.birthPlace) {
        bPlaceEl.textContent = profile.birthPlace;
        bPlaceEl.classList.remove('muted-val');
      } else {
        bPlaceEl.textContent = 'Admin panelinden eklenecek';
        bPlaceEl.classList.add('muted-val');
      }
    }

    const avatarEl = document.getElementById('profileAvatar');
    if (avatarEl) {
      if (profile.photo) {
        avatarEl.innerHTML = `<img src="${escapeHtml(profile.photo)}" alt="${escapeHtml(profile.name)}" />`;
      } else {
        avatarEl.textContent = initials || 'EÖ';
      }
    }

    const consultingSection = document.getElementById('danismanlik');
    const navConsulting = document.getElementById('navConsultingLink');
    const showCons = profile.showConsulting !== false;
    if (consultingSection) consultingSection.classList.toggle('hidden', !showCons);
    if (navConsulting) navConsulting.classList.toggle('hidden', !showCons);

    const coverImg = document.getElementById('heroCoverImg');
    if (coverImg && profile.coverPhoto) {
      coverImg.src = profile.coverPhoto;
    }
    if (profile.coverCaption) {
      setText('heroCoverCaption', profile.coverCaption);
    }

    const phoneDisplay = profile.phoneDisplay || '+90 554 126 44 23';
    const phoneRaw = profile.phoneRaw || '905541264423';
    setText('contactSubPhone', phoneDisplay);
    setText('contactCompany', profile.company);
    setText('contactLocation', profile.location);

    const phoneLink = document.getElementById('contactPhoneLink');
    if (phoneLink) {
      phoneLink.textContent = phoneDisplay;
      phoneLink.href = `tel:+${phoneRaw}`;
    }

    const waLink = document.getElementById('contactWaLink');
    if (waLink) {
      const greeting = encodeURIComponent(
        `Merhaba ${profile.name || 'Emre Bey'}, web siteniz üzerinden ulaşıyorum.`
      );
      waLink.href = `https://wa.me/${phoneRaw}?text=${greeting}`;
    }

    const smsBtn = document.getElementById('smsSendBtn');
    if (smsBtn) {
      smsBtn.innerHTML = `<span>SMS ile Gönder (${escapeHtml(phoneDisplay)})</span>`;
    }

    const socialVal = document.getElementById('contactSocialVal');
    if (socialVal) {
      const links = [];
      if (profile.email) {
        links.push(`<a class="c-link" href="mailto:${escapeHtml(profile.email)}">${escapeHtml(profile.email)}</a>`);
      }
      if (profile.linkedin) {
        const href = profile.linkedin.startsWith('http') ? profile.linkedin : `https://${profile.linkedin}`;
        links.push(`<a class="c-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`);
      }
      if (profile.github) {
        const href = profile.github.startsWith('http') ? profile.github : `https://${profile.github}`;
        links.push(`<a class="c-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">GitHub</a>`);
      }
      if (links.length > 0) {
        socialVal.classList.remove('muted-placeholder');
        socialVal.innerHTML = links.join(' &nbsp;·&nbsp; ');
      }
    }
  }

  function renderProjects(projects) {
    const stack = document.getElementById('projectsStack');
    if (!stack || !Array.isArray(projects) || projects.length === 0) return;

    latestProjects = projects;
    projectsCatalog = {};
    let featuredIndex = 0;

    stack.innerHTML = projects
      .map((p) => {
        projectsCatalog[p.id] = p;
        const tagsHtml = (p.tags || [])
          .map((t) => `<span>${escapeHtml(t)}</span>`)
          .join('');

        if (p.featured && p.image) {
          const reverseClass = featuredIndex % 2 === 1 ? ' reverse' : '';
          featuredIndex++;
          const tagColorClass = p.badgeColor === 'cyan' ? 'tag-cyan' : 'tag-amber';
          const highlightsHtml = (p.highlights || [])
            .map((h) => {
              const idx = h.indexOf(':');
              if (idx > 0) {
                return `<li><strong>${escapeHtml(h.slice(0, idx + 1))}</strong>${escapeHtml(h.slice(idx + 1))}</li>`;
              }
              return `<li>${escapeHtml(h)}</li>`;
            })
            .join('');
          const specBtn =
            p.specs && p.specs.length > 0
              ? `<button class="detail-trigger" data-project="${escapeHtml(p.id)}">
                  <span>Teknik Özeti İncele</span>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M6 3L11 8L6 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </button>`
              : '';

          const mediaClass = p.containImage ? 'project-media contain-media' : 'project-media';
          return `
            <article class="project-card featured${reverseClass} reveal visible">
              <div class="${mediaClass}">
                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />
                ${p.code ? `<span class="media-badge">${escapeHtml(p.code)}</span>` : ''}
                ${p.releaseDate ? `<span class="release-badge">${escapeHtml(p.releaseDate)}</span>` : ''}
                ${p.imageCaption ? `<span class="media-caption">${escapeHtml(p.imageCaption)}</span>` : ''}
              </div>
              <div class="project-body">
                <div class="project-meta">
                  ${p.badge1 ? `<span class="tag ${tagColorClass}">${escapeHtml(p.badge1)}</span>` : ''}
                  ${p.badge2 ? `<span class="tag">${escapeHtml(p.badge2)}</span>` : ''}
                </div>
                <h3>${escapeHtml(p.title)}</h3>
                <p>${escapeHtml(p.description)}</p>
                ${highlightsHtml ? `<ul class="tech-highlights">${highlightsHtml}</ul>` : ''}
                <div class="project-tags">${tagsHtml}</div>
                ${specBtn}
              </div>
            </article>
          `;
        }

        return `
          <article class="project-card compact reveal visible">
            <div class="compact-icon" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect x="7" y="7" width="18" height="18" rx="3" stroke="#E5A93C" stroke-width="1.6"/>
                <rect x="12" y="12" width="8" height="8" rx="1" fill="#38BDF8" fill-opacity="0.25" stroke="#38BDF8" stroke-width="1.4"/>
                <path d="M12 3V7M20 3V7M12 25V29M20 25V29M3 12H7M3 20H7M25 12H29M25 20H29" stroke="#94A3B8" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="compact-body">
              <div class="project-meta">
                <span class="tag">${escapeHtml(p.code || p.badge1 || 'AR-GE PROJESİ')}</span>
              </div>
              <h3>${escapeHtml(p.title)}</h3>
              <p>${escapeHtml(p.description)}</p>
              <div class="project-tags">${tagsHtml}</div>
            </div>
          </article>
        `;
      })
      .join('');

    bindModalTriggers();
    bindLightboxImages();
  }

  function renderPress(pressItems) {
    const grid = document.getElementById('pressGrid');
    if (!grid || !Array.isArray(pressItems) || pressItems.length === 0) return;

    grid.innerHTML = pressItems
      .map(
        (item) => `
          <article class="press-card reveal visible">
            <span class="press-source">${escapeHtml(item.source)}</span>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.summary)}</p>
            <span class="press-tag">${escapeHtml(item.tag)}</span>
          </article>
        `
      )
      .join('');
  }

  function renderTimeline(items, profile) {
    const list = document.getElementById('timelineList');
    if (!list || !Array.isArray(items) || items.length === 0) return;

    list.innerHTML = items
      .map((item) => {
        const labelDate =
          item.isStart && profile && profile.assuvaStartYear
            ? `${profile.assuvaStartYear} — Günümüz`
            : item.isStart
            ? 'Assuva Görev Başlangıcı'
            : item.date;
        const descText =
          item.isStart && profile && profile.assuvaStartYear
            ? `${profile.assuvaStartYear} yılından bu yana Avanos, Nevşehir tesislerinde insansız kara, deniz ve hava savunma sistemleri AR-GE ekibinde aktif görev.`
            : item.desc;
        return `
          <li class="timeline-item">
            <span class="tl-date">${escapeHtml(labelDate)}</span>
            <div class="tl-content">
              <h4>${escapeHtml(item.title)}</h4>
              <p>${escapeHtml(descText)}</p>
            </div>
          </li>
        `;
      })
      .join('');
  }

  function renderBlockedDatesNotice() {
    const notice = document.getElementById('blockedDatesNotice');
    if (!notice) return;
    const todayISO = getTodayLocalISO();
    const upcoming = (blockedDates || []).filter((b) => b.date && b.date >= todayISO);
    if (upcoming.length === 0) {
      notice.classList.add('hidden');
      notice.textContent = '';
      return;
    }
    const listStr = upcoming
      .map((b) => `${b.date.split('-').reverse().join('.')}${b.note ? ` (${b.note})` : ''}`)
      .join(' · ');
    notice.textContent =
      currentLang === 'en'
        ? `Unavailable dates: ${listStr}`
        : `Müsait olmayan günler: ${listStr}`;
    notice.classList.remove('hidden');
  }

  fetch(API_BASE + '/api/content?ts=' + Date.now(), { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return;
      blockedDates = Array.isArray(data.blockedDates) ? data.blockedDates : [];
      latestTimeline = Array.isArray(data.timeline) ? data.timeline : [];
      applyProfile(data.profile);
      renderProjects(data.projects);
      renderPress(data.press);
      renderTimeline(data.timeline, data.profile);
      renderBlockedDatesNotice();
      applyLanguage(currentLang);
    })
    .catch(() => {
      bindLightboxImages();
      applyLanguage(currentLang);
    });

  /* ---------- Interactive LiDAR / Sensor / USV Route Simulator ---------- */
  const canvas = document.getElementById('lidarCanvas');
  const hudModeLabel = document.getElementById('hudModeLabel');
  const hudAzimuth = document.getElementById('hudAzimuth');
  const hudPoints = document.getElementById('hudPoints');
  const hudRange = document.getElementById('hudRange');
  const modeButtons = document.querySelectorAll('.mode-btn');

  if (canvas) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(W, H) * 0.42;

    let mode = 'lidar';
    let angle = 0;
    let frame = 0;
    const userPings = [];

    const contourPoints = [];
    for (let i = 0; i < 110; i++) {
      const a = (i / 110) * Math.PI * 2;
      const wall =
        maxR *
        (0.68 +
          0.16 * Math.sin(a * 3 + 0.5) +
          0.1 * Math.cos(a * 5 - 0.8) +
          0.05 * Math.sin(a * 9));
      contourPoints.push({
        angle: a,
        r: wall,
        x: cx + Math.cos(a) * wall,
        y: cy + Math.sin(a) * wall,
        intensity: 0.2
      });
    }

    const gasZones = [
      { x: cx - 85, y: cy - 58, r: 46, label: 'CH4 // 0.4%' },
      { x: cx + 92, y: cy + 44, r: 38, label: 'CO // NORMAL' }
    ];

    const waypoints = [
      { x: cx - 155, y: cy + 88, name: 'WP-01' },
      { x: cx - 60, y: cy - 72, name: 'WP-02' },
      { x: cx + 70, y: cy - 35, name: 'WP-03' },
      { x: cx + 150, y: cy + 62, name: 'WP-04' }
    ];

    const modeMeta = {
      lidar: { label: 'MODE: LIDAR_SLAM_3D', pts: '1,280 pts/s', range: '42.8 m' },
      gas: { label: 'MODE: 15_GAS_ARRAY', pts: '64 Hz / 15 CH', range: '25.0 m' },
      maritime: { label: 'MODE: USV_65KMH', pts: 'SONAR + INS', range: '15.0 km' }
    };

    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        mode = btn.dataset.mode;
        const meta = modeMeta[mode];
        if (hudModeLabel) hudModeLabel.textContent = meta.label;
        if (hudPoints) hudPoints.textContent = meta.pts;
        if (hudRange) hudRange.textContent = meta.range;
      });
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      userPings.push({ x, y, r: 4, alpha: 1 });
    });

    function angleDiff(a, b) {
      let d = (a - b) % (Math.PI * 2);
      if (d < 0) d += Math.PI * 2;
      return d;
    }

    function drawGrid() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR / 4) * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - maxR - 14, cy);
      ctx.lineTo(cx + maxR + 14, cy);
      ctx.moveTo(cx, cy - maxR - 14);
      ctx.lineTo(cx, cy + maxR + 14);
      ctx.stroke();
    }

    function drawSweep(colorRgb) {
      const sweepSpan = 0.52;
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const a1 = angle - (i / steps) * sweepSpan;
        const a2 = angle - ((i + 1) / steps) * sweepSpan;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, a2, a1);
        ctx.closePath();
        ctx.fillStyle = `rgba(${colorRgb}, ${((1 - i / steps) * 0.18).toFixed(3)})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
      ctx.strokeStyle = `rgba(${colorRgb}, 0.85)`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    function drawLidarMode() {
      drawSweep('56, 189, 248');
      ctx.beginPath();
      contourPoints.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      contourPoints.forEach((p) => {
        const diff = angleDiff(angle, p.angle);
        if (diff < 0.12) p.intensity = 1;
        else p.intensity = Math.max(0.18, p.intensity * 0.975);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.intensity > 0.7 ? 2.8 : 1.9, 0, Math.PI * 2);
        ctx.fillStyle =
          p.intensity > 0.75
            ? `rgba(229, 169, 60, ${p.intensity.toFixed(2)})`
            : `rgba(56, 189, 248, ${p.intensity.toFixed(2)})`;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#E5A93C';
      ctx.fill();
    }

    function drawGasMode() {
      drawSweep('229, 169, 60');
      gasZones.forEach((z, idx) => {
        const pulse = Math.sin(frame * 0.05 + idx) * 4;
        const grad = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.r + pulse);
        grad.addColorStop(0, idx === 0 ? 'rgba(229, 169, 60, 0.42)' : 'rgba(52, 211, 153, 0.34)');
        grad.addColorStop(1, 'rgba(7, 10, 15, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r + pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = idx === 0 ? 'rgba(229, 169, 60, 0.7)' : 'rgba(52, 211, 153, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(z.x, z.y, 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(z.label, z.x + 16, z.y + 4);
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
    }

    function drawMaritimeMode() {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 36; y < H; y += 34) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const wy = y + Math.sin(x * 0.025 + frame * 0.03 + y) * 5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }

      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      waypoints.forEach((wp, i) => {
        if (i === 0) ctx.moveTo(wp.x, wp.y);
        else ctx.lineTo(wp.x, wp.y);
      });
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);

      waypoints.forEach((wp) => {
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#070A0F';
        ctx.fill();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(wp.name, wp.x + 8, wp.y - 6);
      });

      const totalSegs = waypoints.length - 1;
      const tGlobal = ((frame * 0.004) % 1) * totalSegs;
      const seg = Math.min(Math.floor(tGlobal), totalSegs - 1);
      const localT = tGlobal - seg;
      const p1 = waypoints[seg];
      const p2 = waypoints[seg + 1];
      const bx = p1.x + (p2.x - p1.x) * localT;
      const by = p1.y + (p2.y - p1.y) * localT;
      const heading = Math.atan2(p2.y - p1.y, p2.x - p1.x);

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(heading);
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -5.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 5.5);
      ctx.closePath();
      ctx.fillStyle = '#E5A93C';
      ctx.fill();
      ctx.restore();
    }

    function drawUserPings() {
      for (let i = userPings.length - 1; i >= 0; i--) {
        const p = userPings[i];
        p.r += 1.4;
        p.alpha *= 0.955;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(229, 169, 60, ${p.alpha.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(229, 169, 60, ${p.alpha.toFixed(2)})`;
        ctx.fill();

        if (p.alpha < 0.03) userPings.splice(i, 1);
      }
    }

    function loop() {
      frame++;
      angle = (angle + 0.022) % (Math.PI * 2);
      drawGrid();
      if (mode === 'lidar') drawLidarMode();
      else if (mode === 'gas') drawGasMode();
      else drawMaritimeMode();
      drawUserPings();

      if (hudAzimuth && frame % 4 === 0) {
        const deg = ((angle * 180) / Math.PI).toFixed(1).padStart(5, '0');
        hudAzimuth.textContent = `AZM: ${deg}°`;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Technical Spec Modal ---------- */
  const modal = document.getElementById('projectModal');
  const modalCode = document.getElementById('modalCode');
  const modalTitle = document.getElementById('modalTitle');
  const modalSummary = document.getElementById('modalSummary');
  const modalSpecs = document.getElementById('modalSpecs');
  const modalClose = document.getElementById('modalClose');
  const modalCloseBtn = document.getElementById('modalCloseBtn');

  const fallbackDetails = {
    'robot-dog': {
      code: 'PRJ-01 // İNSANSIZ KARA ARACI',
      title: '“Avanos Assuva” Yerli Yazılımlı Robot Köpek',
      description:
        'Nevşehir Avanos merkezli Assuva Robotik Teknolojiler bünyesinde geliştirilen dört ayaklı robot köpek; güvenlik güçlerinin mağara, tünel, sığınak ve meskun mahal operasyonlarında personel riskini en aza indirmek amacıyla tasarlanmıştır.',
      specs: [
        { k: 'YAZILIM & DONANIM', v: '%100 Yerli Yazılım · %35 Yerli Donanım' },
        { k: 'ALGILAMA SENSÖRLERİ', v: 'LiDAR, Radar, Termal & EM (360°)' },
        { k: 'GAZ TESPİTİ', v: '15 Farklı Gaz Türü Algılama' },
        { k: 'İLETİŞİM & SUNUM', v: 'Uzaktan Haberleşme · 27 Dilde Sunum' }
      ]
    },
    'kamikaze-bot': {
      code: 'PRJ-02 // İNSANSIZ DENİZ ARACI',
      title: 'Modüler Kamikaze Bot & İnsansız Su Aracı',
      description:
        'Kara, hava ve deniz savunma vizyonu doğrultusunda geliştirilen insansız deniz aracı; düşük siluetli hafif kompozit gövdesi, sessiz sürüş sistemi ve su altı arama-keşif kabiliyetleriyle çok yönlü operasyonel kullanım sunar.',
      specs: [
        { k: 'ÖLÇÜ & GÖVDE', v: '~1 m × 40 cm · Modüler Kompozit' },
        { k: 'HIZ & MENZİL', v: '65 km/s Azami Hız · ~15 km Menzil' },
        { k: 'AKUSTİK İZ', v: 'Özel Sessiz Sürüş Sistemi' },
        { k: 'GÖREV KABİLİYETİ', v: 'Sonar, Su Altı Keşif & Görev Yükü' }
      ]
    }
  };

  function openModal(key) {
    const data = projectsCatalog[key] || fallbackDetails[key];
    if (!data || !modal) return;
    modalCode.textContent = data.code || 'PROJE';
    modalTitle.textContent = data.title || '';
    modalSummary.textContent = data.description || data.summary || '';
    modalSpecs.innerHTML = (data.specs || [])
      .map(
        (s) =>
          `<div class="modal-spec-cell"><span>${escapeHtml(s.k)}</span><strong>${escapeHtml(s.v)}</strong></div>`
      )
      .join('');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function bindModalTriggers() {
    document.querySelectorAll('.detail-trigger').forEach((btn) => {
      btn.onclick = () => openModal(btn.dataset.project);
    });
  }
  bindModalTriggers();

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) closeModal();
  });

  /* ---------- Input Sanitizers (Letters Only & TR +90 5 Phone) ---------- */
  const senderNameInput = document.getElementById('senderName');
  const senderContactInput = document.getElementById('senderContact');

  function sanitizeLettersOnly(val) {
    return String(val || '').replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ\s]/g, '');
  }

  function capitalizeTurkishWords(val) {
    const cleaned = sanitizeLettersOnly(val);
    return cleaned.replace(/(^|\s+)([a-zA-ZçğıöşüÇĞİÖŞÜ])([a-zA-ZçğıöşüÇĞİÖŞÜ]*)/g, (_, sp, first, rest) => {
      return sp + first.toLocaleUpperCase('tr-TR') + rest.toLocaleLowerCase('tr-TR');
    });
  }

  function formatTrMobile(raw) {
    let digits = String(raw || '').replace(/\D+/g, '');
    if (digits.startsWith('90')) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = digits.slice(1);
    if (digits.startsWith('5')) digits = digits.slice(1);
    // Keep at most 9 digits after "+90 5"
    const rest = digits.slice(0, 9);
    const p1 = rest.slice(0, 2); // 5XX
    const p2 = rest.slice(2, 5); // XXX
    const p3 = rest.slice(5, 7); // XX
    const p4 = rest.slice(7, 9); // XX
    let out = '+90 5' + p1;
    if (p2) out += ' ' + p2;
    if (p3) out += ' ' + p3;
    if (p4) out += ' ' + p4;
    return out;
  }

  function isValidTrMobile(val) {
    return /^\+90 5\d{2} \d{3} \d{2} \d{2}$/.test(String(val || '').trim());
  }

  if (senderNameInput) {
    senderNameInput.addEventListener('input', () => {
      const pos = senderNameInput.selectionStart;
      const beforeLen = senderNameInput.value.length;
      const formatted = capitalizeTurkishWords(senderNameInput.value);
      if (senderNameInput.value !== formatted) {
        senderNameInput.value = formatted;
        const diff = formatted.length - beforeLen;
        const nextPos = Math.max(0, (pos || 0) + diff);
        try {
          senderNameInput.setSelectionRange(nextPos, nextPos);
        } catch {}
      }
    });
    senderNameInput.addEventListener('blur', () => {
      senderNameInput.value = capitalizeTurkishWords(senderNameInput.value).replace(/\s+/g, ' ').trim();
    });
  }

  if (senderContactInput) {
    if (!senderContactInput.value || !senderContactInput.value.startsWith('+90 5')) {
      senderContactInput.value = '+90 5';
    }
    const protectPrefix = () => {
      if (senderContactInput.selectionStart < 5) {
        senderContactInput.setSelectionRange(senderContactInput.value.length, senderContactInput.value.length);
      }
    };
    senderContactInput.addEventListener('focus', () => {
      if (!senderContactInput.value.startsWith('+90 5')) senderContactInput.value = '+90 5';
      setTimeout(protectPrefix, 0);
    });
    senderContactInput.addEventListener('keydown', (e) => {
      const pos = senderContactInput.selectionStart;
      const end = senderContactInput.selectionEnd;
      if ((e.key === 'Backspace' && pos <= 5 && end <= 5) || (e.key === 'Delete' && pos < 5)) {
        e.preventDefault();
      }
    });
    senderContactInput.addEventListener('input', () => {
      senderContactInput.value = formatTrMobile(senderContactInput.value);
    });
  }

  /* ---------- Appointment Persistence + Direct WhatsApp / SMS ---------- */
  const contactForm = document.getElementById('contactForm');
  const webSendBtn = document.getElementById('webSendBtn');
  const smsSendBtn = document.getElementById('smsSendBtn');
  const formFeedback = document.getElementById('formFeedback');
  const apptDateInput = document.getElementById('apptDate');

  function getTodayLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  if (apptDateInput) {
    const todayISO = getTodayLocalISO();
    apptDateInput.setAttribute('min', todayISO);
    apptDateInput.addEventListener('change', () => {
      const minDate = getTodayLocalISO();
      apptDateInput.setAttribute('min', minDate);
      if (apptDateInput.value && apptDateInput.value < minDate) {
        apptDateInput.value = minDate;
        if (formFeedback) {
          formFeedback.textContent = 'Geçmiş bir tarih seçilemez; tarih bugüne ayarlandı.';
          formFeedback.classList.add('error');
        }
        return;
      }
      const blocked = blockedDates.find((b) => b.date === apptDateInput.value);
      if (blocked) {
        apptDateInput.value = '';
        if (formFeedback) {
          formFeedback.textContent = `Seçilen tarih müsait değil${blocked.note ? ` (${blocked.note})` : ''}. Lütfen başka bir gün seçin.`;
          formFeedback.classList.add('error');
        }
      }
    });
  }

  function collectAppointmentData(channel) {
    const name = capitalizeTurkishWords(document.getElementById('senderName').value).replace(/\s+/g, ' ').trim();
    const contact = formatTrMobile(document.getElementById('senderContact').value);
    const topic = document.getElementById('senderTopic').value;
    const dateVal = document.getElementById('apptDate').value;
    const timeVal = document.getElementById('apptTime').value;
    const message = document.getElementById('senderMessage').value.trim();

    if (!name || name.length < 2) {
      formFeedback.textContent = 'Lütfen geçerli bir Ad Soyad girin (yalnızca harf).';
      formFeedback.classList.add('error');
      return null;
    }

    if (!isValidTrMobile(contact)) {
      formFeedback.textContent = 'Lütfen +90 5 ile başlayan eksiksiz bir Türkiye cep numarası girin (Örn: +90 554 126 44 23).';
      formFeedback.classList.add('error');
      return null;
    }

    if (!message) {
      formFeedback.textContent = 'Lütfen mesaj alanını doldurun.';
      formFeedback.classList.add('error');
      return null;
    }

    const todayISO = getTodayLocalISO();
    if (dateVal && dateVal < todayISO) {
      formFeedback.textContent = 'Geçmiş bir tarih seçilemez. Lütfen bugün veya ileri bir tarih seçin.';
      formFeedback.classList.add('error');
      return null;
    }

    const blockedHit = dateVal && blockedDates.find((b) => b.date === dateVal);
    if (blockedHit) {
      formFeedback.textContent = `Seçilen tarih kapalı${blockedHit.note ? ` (${blockedHit.note})` : ''}. Lütfen başka bir gün seçin.`;
      formFeedback.classList.add('error');
      return null;
    }

    const formattedDate = dateVal ? dateVal.split('-').reverse().join('.') : 'Belirtilmedi';
    const text = [
      `Merhaba ${currentProfile.name || 'Emre Bey'}, web siteniz üzerinden randevu / iletişim talebi gönderiyorum.`,
      '',
      `• Ad Soyad: ${name}`,
      `• İletişim: ${contact}`,
      `• Konu: ${topic}`,
      `• Tercih Edilen Tarih: ${formattedDate}`,
      `• Saat Aralığı: ${timeVal}`,
      `• Mesaj: ${message}`
    ].join('\n');

    return {
      payload: { name, contact, topic, date: formattedDate, time: timeVal, message, channel },
      text
    };
  }

  async function saveAppointmentToServer(payload) {
    const res = await fetch(API_BASE + '/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || 'Randevu sunucuya kaydedilemedi.');
    }
    return json.appointment;
  }

  if (contactForm && formFeedback) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = collectAppointmentData('WhatsApp');
      if (!data) return;

      try {
        await saveAppointmentToServer(data.payload);
      } catch (err) {
        formFeedback.textContent = err.message;
        formFeedback.classList.add('error');
        return;
      }

      const phoneRaw = currentProfile.phoneRaw || '905541264423';
      const waUrl = `https://wa.me/${phoneRaw}?text=${encodeURIComponent(data.text)}`;
      formFeedback.classList.remove('error');
      formFeedback.textContent = `✓ Randevu Admin Paneline kaydedildi! WhatsApp ekranı ${currentProfile.phoneDisplay} için açılıyor...`;

      const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!win) window.location.href = waUrl;
      contactForm.reset();
      if (senderContactInput) senderContactInput.value = '+90 5';
    });
  }

  if (webSendBtn && formFeedback) {
    webSendBtn.addEventListener('click', async () => {
      const data = collectAppointmentData('Web / Admin Panel');
      if (!data) return;

      webSendBtn.disabled = true;
      try {
        const saved = await saveAppointmentToServer(data.payload);
        formFeedback.classList.remove('error');
        formFeedback.textContent = `✓ Randevu talebiniz başarıyla alındı ve Admin Paneline iletildi! (Kayıt No: ${saved.id})`;
        contactForm.reset();
        if (senderContactInput) senderContactInput.value = '+90 5';
      } catch (err) {
        formFeedback.textContent = err.message;
        formFeedback.classList.add('error');
      } finally {
        webSendBtn.disabled = false;
      }
    });
  }

  if (smsSendBtn && formFeedback) {
    smsSendBtn.addEventListener('click', async () => {
      const data = collectAppointmentData('SMS');
      if (!data) return;

      try {
        await saveAppointmentToServer(data.payload);
      } catch (err) {
        formFeedback.textContent = err.message;
        formFeedback.classList.add('error');
        return;
      }

      const phoneRaw = currentProfile.phoneRaw || '905541264423';
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const sep = isIOS ? '&' : '?';
      const smsUrl = `sms:+${phoneRaw}${sep}body=${encodeURIComponent(data.text)}`;

      formFeedback.classList.remove('error');
      formFeedback.textContent = `✓ Randevu Admin Paneline kaydedildi! SMS uygulaması ${currentProfile.phoneDisplay} için açılıyor...`;
      window.location.href = smsUrl;
      contactForm.reset();
      if (senderContactInput) senderContactInput.value = '+90 5';
    });
  }

  /* ---------- Consulting Quick Booking CTA ---------- */
  const bookConsultingBtn = document.getElementById('bookConsultingBtn');
  if (bookConsultingBtn) {
    bookConsultingBtn.addEventListener('click', () => {
      const topicEl = document.getElementById('senderTopic');
      if (topicEl) topicEl.value = 'Özel Ders / Teknik Danışmanlık';
      document.getElementById('iletisim')?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => document.getElementById('senderName')?.focus(), 450);
    });
  }

  /* ---------- TR / EN Language Switcher ---------- */
  const i18nDict = {
    tr: {
      nav_about: 'Hakkımda',
      nav_projects: 'Cihazlar',
      nav_skills: 'Uzmanlık',
      nav_consulting: 'Eğitim',
      nav_press: 'Basın',
      nav_book: 'Randevu Al',
      btn_projects: 'Cihazları İncele',
      btn_contact: 'Randevu & İletişim',
      btn_cv: 'PDF CV İndir',
      btn_qr: 'QR Kartvizit',
      spec_focus_k: 'ANA ODAK',
      spec_focus_v: 'İnsansız Sistemler',
      spec_plat_k: 'PLATFORM',
      spec_plat_v: 'Kara · Deniz · Hava',
      spec_sw_k: 'YAZILIM',
      spec_sw_v: '%100 Yerli Mimari',
      sec_about_idx: '01 // PROFİL',
      sec_about_title: 'Mühendislik Yaklaşımı',
      sec_tl_idx: 'ZAMAN ÇİZELGESİ // BASINA YANSIYAN KİLOMETRE TAŞLARI',
      sec_tl_title: 'Kariyer & Proje Geçmişi',
      sec_proj_idx: '02 // CİHAZLAR & PROJE VİTRİNİ',
      sec_proj_title: 'Geliştirilen Cihazlar & Savunma Projeleri',
      sec_proj_sub: 'Gerçek saha fotoğrafları, çıkış tarihleri ve teknik özellikleriyle yerli savunma ve robotik sistemler.',
      sec_skill_idx: '03 // YETKİNLİKLER',
      sec_skill_title: 'Teknik Uzmanlık Alanları',
      sec_press_idx: '04 // BASIN & ETKİNLİKLER',
      sec_press_title: 'Medya Yansımaları & Topluluk',
      sec_cons_idx: '05 // EĞİTİM & DANIŞMANLIK',
      sec_cons_title: 'Teknik Eğitim & Mühendislik Danışmanlığı',
      sec_cons_sub: 'Üniversite öğrencileri, mühendis adayları ve proje ekipleri için uygulamalı teknik eğitim, özel ders ve danışmanlık alanları.',
      cons_1_t: 'Python & Yapay Zeka',
      cons_1_p: 'Temelden ileri seviyeye Python programlama, veri analizi, makine öğrenmesi ve otonom karar algoritmaları.',
      cons_2_t: 'Gömülü Yazılım & Donanım',
      cons_2_p: 'Mikrodenetleyici mimarileri, sensör entegrasyonu, haberleşme protokolleri ve gerçek zamanlı kontrol sistemleri.',
      cons_3_t: 'Görüntü İşleme & Algılama',
      cons_3_p: 'Bilgisayarlı görü, gerçek zamanlı nesne tespiti, LiDAR/sensör verisi işleme ve haritalandırma temelleri.',
      cons_4_t: 'Seminer & Proje Mentorluğu',
      cons_4_p: 'Okul ve üniversiteler için yerli savunma teknolojileri sunumları, bitirme projesi ve yarışma mentorluğu.',
      cons_cta_text: 'Birebir eğitim, proje danışmanlığı veya seminer daveti için doğrudan tarih seçerek randevu oluşturabilirsiniz.',
      cons_cta_btn: 'Eğitim / Danışmanlık Randevusu Al →',
      sec_contact_idx: '06 // RANDEVU & İLETİŞİM',
      sec_contact_title: 'Randevu Al & Bağlantı Kur',
      sec_contact_sub: 'Randevu formunu doldurduğunuzda talebiniz kaydedilir ve doğrudan {PHONE} numarasına WhatsApp veya SMS olarak yönlendirilir.',
      lbl_name: 'Ad Soyad *',
      hint_letters: '(Sadece harf)',
      lbl_phone: 'Telefon Numarası *',
      lbl_topic: 'Randevu / İletişim Konusu',
      lbl_date: 'Tercih Edilen Tarih',
      hint_date: '(Bugün ve sonrası)',
      lbl_time: 'Saat Aralığı',
      lbl_msg: 'Not / Mesajınız *',
      btn_wa_send: 'WhatsApp ile Randevu Gönder',
      btn_web_send: 'Doğrudan Site Üzerinden Gönder (Admin Paneli)',
      qr_hint: 'Kamerayla okutarak siteye veya iletişim bilgilerine anında ulaşabilirsiniz.',
      btn_vcf: 'Rehbere Kaydet (.vcf)',
      btn_close: 'Kapat'
    },
    en: {
      nav_about: 'About',
      nav_projects: 'Systems',
      nav_skills: 'Expertise',
      nav_consulting: 'Training',
      nav_press: 'Press',
      nav_book: 'Book Meeting',
      btn_projects: 'Explore Systems',
      btn_contact: 'Schedule & Contact',
      btn_cv: 'Download PDF CV',
      btn_qr: 'QR Card',
      spec_focus_k: 'CORE FOCUS',
      spec_focus_v: 'Unmanned Systems',
      spec_plat_k: 'DOMAINS',
      spec_plat_v: 'Land · Sea · Air',
      spec_sw_k: 'SOFTWARE',
      spec_sw_v: '100% Indigenous Stack',
      sec_about_idx: '01 // PROFILE',
      sec_about_title: 'Engineering Approach',
      sec_tl_idx: 'TIMELINE // PUBLIC MILESTONES',
      sec_tl_title: 'Career & Project History',
      sec_proj_idx: '02 // SYSTEMS & HARDWARE SHOWCASE',
      sec_proj_title: 'Developed Defense & Robotics Systems',
      sec_proj_sub: 'Indigenous defense and robotics platforms with real field photographs, release dates, and technical specifications.',
      sec_skill_idx: '03 // CAPABILITIES',
      sec_skill_title: 'Technical Expertise',
      sec_press_idx: '04 // PRESS & OUTREACH',
      sec_press_title: 'Media Coverage & Community',
      sec_cons_idx: '05 // TRAINING & CONSULTING',
      sec_cons_title: 'Technical Training & Engineering Consulting',
      sec_cons_sub: 'Hands-on technical instruction, private mentoring, and engineering consulting for students and R&D teams.',
      cons_1_t: 'Python & Artificial Intelligence',
      cons_1_p: 'From fundamentals to applied Python, data analysis, machine learning, and autonomous decision algorithms.',
      cons_2_t: 'Embedded Systems & Hardware',
      cons_2_p: 'Microcontroller architectures, sensor integration, telemetry protocols, and real-time control loops.',
      cons_3_t: 'Computer Vision & Sensing',
      cons_3_p: 'Real-time object detection, image processing, LiDAR point-cloud handling, and 3D mapping.',
      cons_4_t: 'Seminars & Project Mentoring',
      cons_4_p: 'University seminars on indigenous defense technologies, capstone project guidance, and competition mentoring.',
      cons_cta_text: 'Select a preferred date below to schedule private lessons, engineering consulting, or seminar invitations.',
      cons_cta_btn: 'Book Training / Consulting →',
      sec_contact_idx: '06 // APPOINTMENT & CONTACT',
      sec_contact_title: 'Schedule & Get in Touch',
      sec_contact_sub: 'Submitting the form saves your request to the admin panel and routes it directly to {PHONE} via WhatsApp or SMS.',
      lbl_name: 'Full Name *',
      hint_letters: '(Letters only)',
      lbl_phone: 'Phone Number *',
      lbl_topic: 'Appointment / Inquiry Topic',
      lbl_date: 'Preferred Date',
      hint_date: '(Today or later)',
      lbl_time: 'Time Window',
      lbl_msg: 'Message / Notes *',
      btn_wa_send: 'Send Appointment via WhatsApp',
      btn_web_send: 'Submit Directly on Site (Admin Panel)',
      qr_hint: 'Scan with any phone camera to open the portfolio or direct WhatsApp contact.',
      btn_vcf: 'Save Contact (.vcf)',
      btn_close: 'Close'
    }
  };

  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'tr';
    localStorage.setItem('emre_site_lang', currentLang);
    document.documentElement.lang = currentLang;

    document.querySelectorAll('.lang-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === currentLang);
    });

    const dict = i18nDict[currentLang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!dict[key]) return;
      if (key === 'sec_contact_sub') {
        const ph = escapeHtml(currentProfile.phoneDisplay || '+90 554 126 44 23');
        el.innerHTML = dict[key].replace('{PHONE}', `<strong id="contactSubPhone">${ph}</strong>`);
      } else {
        el.textContent = dict[key];
      }
    });

    const roleEl = document.getElementById('heroRole');
    if (roleEl) {
      roleEl.textContent =
        currentLang === 'en'
          ? 'Electrical & Electronics Engineer'
          : currentProfile.role || 'Elektrik-Elektronik Mühendisi';
    }
    const descEl = document.getElementById('heroDesc');
    if (descEl) {
      descEl.textContent =
        currentLang === 'en'
          ? 'R&D Electrical & Electronics Engineer at Assuva Defense Industry developing unmanned ground and maritime vehicles, counter-drone RF systems, 3D LiDAR mapping, and indigenous embedded software.'
          : currentProfile.heroDesc || descEl.textContent;
    }
    renderBlockedDatesNotice();
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
  });

  /* ---------- Printable PDF CV Generator ---------- */
  const downloadCvBtn = document.getElementById('downloadCvBtn');
  if (downloadCvBtn) {
    downloadCvBtn.addEventListener('click', () => {
      const p = currentProfile;
      const isEn = currentLang === 'en';
      const projsHtml = (latestProjects || [])
        .map(
          (pr) => `
            <div class="cv-item">
              <div class="cv-item-head">
                <strong>${escapeHtml(pr.title)}</strong>
                <span>${escapeHtml(pr.releaseDate || pr.code || '')}</span>
              </div>
              <p>${escapeHtml(pr.description || '')}</p>
            </div>`
        )
        .join('');

      const win = window.open('', '_blank', 'width=860,height=1020');
      if (!win) return;
      win.document.write(`<!DOCTYPE html>
<html lang="${currentLang}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(p.name)} — CV</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 36px 44px; line-height: 1.5; }
    .cv-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 22px; }
    .cv-head h1 { margin: 0; font-size: 26px; }
    .cv-role { color: #b45309; font-weight: 600; font-size: 15px; margin-top: 3px; }
    .cv-meta { text-align: right; font-size: 12.5px; color: #334155; }
    h2 { font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 22px 0 10px; }
    p { margin: 0 0 8px; font-size: 13px; color: #334155; }
    .cv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; font-size: 13px; }
    .cv-item { margin-bottom: 12px; }
    .cv-item-head { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; margin-bottom: 3px; }
    .cv-item-head span { color: #64748b; font-size: 12px; white-space: nowrap; }
    .cv-skills { display: flex; flex-wrap: wrap; gap: 6px; }
    .cv-skills span { font-size: 11.5px; padding: 3px 9px; border-radius: 4px; background: #f1f5f9; border: 1px solid #cbd5e1; }
    @media print { body { padding: 18px 24px; } }
  </style>
</head>
<body>
  <div class="cv-head">
    <div>
      <h1>${escapeHtml(p.name || 'Emre Özkul')}</h1>
      <div class="cv-role">${escapeHtml(isEn ? 'Electrical & Electronics Engineer' : p.role || 'Elektrik-Elektronik Mühendisi')}</div>
      <div style="font-size:13px;color:#475569;margin-top:2px;">${escapeHtml(p.company || 'Assuva Uzay ve Havacılık Savunma Sanayi')}</div>
    </div>
    <div class="cv-meta">
      <div>${escapeHtml(p.location || 'Avanos, Nevşehir / Türkiye')}</div>
      <div>${escapeHtml(p.phoneDisplay || '+90 554 126 44 23')}</div>
      ${p.email ? `<div>${escapeHtml(p.email)}</div>` : ''}
      ${p.linkedin ? `<div>${escapeHtml(p.linkedin)}</div>` : ''}
    </div>
  </div>

  <h2>${isEn ? 'Profile Summary' : 'Profil Özeti'}</h2>
  <p>${escapeHtml(p.heroDesc || '')}</p>
  <p>${escapeHtml(p.aboutP1 || '')}</p>

  <h2>${isEn ? 'Background & Education' : 'Eğitim & Bilgiler'}</h2>
  <div class="cv-grid">
    <div><strong>${isEn ? 'Education' : 'Eğitim'}:</strong> ${escapeHtml(p.university || 'Elektrik-Elektronik Mühendisliği')}</div>
    <div><strong>${isEn ? 'Company' : 'Kurum'}:</strong> ${escapeHtml(p.companyShort || 'Assuva Savunma Sanayi')}</div>
    ${p.assuvaStartYear ? `<div><strong>${isEn ? 'Since' : 'Assuva Başlangıç'}:</strong> ${escapeHtml(p.assuvaStartYear)}</div>` : ''}
    ${p.birthPlace ? `<div><strong>${isEn ? 'Birthplace' : 'Doğum Yeri'}:</strong> ${escapeHtml(p.birthPlace)}</div>` : ''}
    ${p.birthDate ? `<div><strong>${isEn ? 'Birth Date' : 'Doğum Tarihi'}:</strong> ${escapeHtml(p.birthDate)}</div>` : ''}
  </div>

  <h2>${isEn ? 'Defense & Robotics Systems' : 'Geliştirilen Cihazlar & Projeler'}</h2>
  ${projsHtml}

  <h2>${isEn ? 'Core Competencies' : 'Teknik Yetkinlikler'}</h2>
  <div class="cv-skills">
    <span>Elektrik-Elektronik</span><span>Gömülü Yazılım (C/C++)</span><span>Python</span>
    <span>LiDAR &amp; 3B Haritalandırma</span><span>Radar &amp; RF Sistemler</span><span>Sensör Füzyonu</span>
    <span>Görüntü İşleme</span><span>Yapay Zeka</span><span>İnsansız Kara &amp; Deniz Araçları</span>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };<\/script>
</body>
</html>`);
      win.document.close();
    });
  }

  /* ---------- Digital QR Business Card & vCard (.vcf) ---------- */
  const qrModal = document.getElementById('qrModal');
  const qrCardBtn = document.getElementById('qrCardBtn');
  const qrClose = document.getElementById('qrClose');
  const qrCloseBtn = document.getElementById('qrCloseBtn');
  const qrImg = document.getElementById('qrImg');
  const downloadVcfBtn = document.getElementById('downloadVcfBtn');

  function openQrModal() {
    if (!qrModal) return;
    const isLocal =
      window.location.protocol === 'file:' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === 'localhost';
    const targetUrl = isLocal
      ? `https://wa.me/${currentProfile.phoneRaw || '905541264423'}`
      : window.location.origin;

    if (qrImg) {
      qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(targetUrl)}`;
    }
    const titleEl = document.getElementById('qrModalTitle');
    const subEl = document.getElementById('qrModalSub');
    if (titleEl) titleEl.textContent = currentProfile.name || 'Emre Özkul';
    if (subEl) {
      subEl.textContent = `${currentProfile.role || 'Elektrik-Elektronik Mühendisi'} · ${currentProfile.phoneDisplay || '+90 554 126 44 23'}`;
    }
    qrModal.classList.add('open');
    qrModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeQrModal() {
    if (!qrModal) return;
    qrModal.classList.remove('open');
    qrModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (qrCardBtn) qrCardBtn.addEventListener('click', openQrModal);
  if (qrClose) qrClose.addEventListener('click', closeQrModal);
  if (qrCloseBtn) qrCloseBtn.addEventListener('click', closeQrModal);
  if (qrModal) {
    qrModal.addEventListener('click', (e) => {
      if (e.target === qrModal) closeQrModal();
    });
  }

  if (downloadVcfBtn) {
    downloadVcfBtn.addEventListener('click', () => {
      const p = currentProfile;
      const phone = '+' + (p.phoneRaw || '905541264423');
      const vcf = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${p.name || 'Emre Özkul'}`,
        `ORG:${p.company || 'Assuva Uzay ve Havacılık Savunma Sanayi'}`,
        `TITLE:${p.role || 'Elektrik-Elektronik Mühendisi'}`,
        `TEL;TYPE=CELL:${phone}`,
        p.email ? `EMAIL:${p.email}` : '',
        `ADR;TYPE=WORK:;;Avanos;Nevşehir;;Türkiye`,
        'END:VCARD'
      ]
        .filter(Boolean)
        .join('\r\n');

      const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Emre_Ozkul.vcf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  /* ---------- Full-Screen Photo Lightbox ---------- */
  const lbModal = document.getElementById('lightboxModal');
  const lbImg = document.getElementById('lbImg');
  const lbTitle = document.getElementById('lbTitle');
  const lbCounter = document.getElementById('lbCounter');
  const lbClose = document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');

  let galleryItems = [];
  let lbIndex = 0;

  function renderLightboxSlide() {
    const item = galleryItems[lbIndex];
    if (!item || !lbImg) return;
    lbImg.src = item.src;
    lbImg.alt = item.caption;
    if (lbTitle) lbTitle.textContent = item.caption;
    if (lbCounter) lbCounter.textContent = `${lbIndex + 1} / ${galleryItems.length}`;
  }

  function openLightbox(idx) {
    if (!lbModal || galleryItems.length === 0) return;
    lbIndex = (idx + galleryItems.length) % galleryItems.length;
    renderLightboxSlide();
    lbModal.classList.add('open');
    lbModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lbModal) return;
    lbModal.classList.remove('open');
    lbModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function bindLightboxImages() {
    galleryItems = [];
    const containers = document.querySelectorAll('.solo-photo-frame, .project-media');
    containers.forEach((box) => {
      const img = box.querySelector('img');
      if (!img) return;
      const idx = galleryItems.length;
      const capEl = box.querySelector('.media-caption');
      const cardTitle = box.closest('.project-card')?.querySelector('h3')?.textContent;
      galleryItems.push({
        src: img.getAttribute('src'),
        caption: cardTitle || (capEl && capEl.textContent) || img.alt || 'Emre Özkul'
      });
      box.onclick = () => openLightbox(idx);
    });
  }
  bindLightboxImages();

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => openLightbox(lbIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => openLightbox(lbIndex + 1));
  if (lbModal) {
    lbModal.addEventListener('click', (e) => {
      if (e.target === lbModal) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (lbModal && lbModal.classList.contains('open')) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') openLightbox(lbIndex - 1);
      else if (e.key === 'ArrowRight') openLightbox(lbIndex + 1);
    } else if (qrModal && qrModal.classList.contains('open') && e.key === 'Escape') {
      closeQrModal();
    }
  });
})();
