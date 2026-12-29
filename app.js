/* ==========================================================================
   Emre Özkul Portfolio — Dynamic Content Hydration, LiDAR Simulator,
   Appointment Persistence + Direct WhatsApp/SMS Dispatch
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- Bulletproof Always Scroll To Top On Page Reload ---------- */
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  let userHasScrolled = false;
  const markUserScroll = () => { userHasScrolled = true; };
  ['wheel', 'touchstart', 'pointerdown'].forEach((evt) => {
    window.addEventListener(evt, markUserScroll, { passive: true, once: true });
  });
  window.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' '].includes(e.key)) {
      userHasScrolled = true;
    }
  });

  function snapToTop(force) {
    if (!force && userHasScrolled) return;
    const htmlEl = document.documentElement;
    htmlEl.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    htmlEl.scrollTop = 0;
    document.body.scrollTop = 0;
  }

  function releaseSmoothScroll() {
    document.documentElement.style.scrollBehavior = '';
  }

  snapToTop(true);
  window.addEventListener('beforeunload', () => snapToTop(true));
  window.addEventListener('pagehide', () => snapToTop(true));
  document.addEventListener('DOMContentLoaded', () => snapToTop(false));
  window.addEventListener('load', () => {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    snapToTop(false);
    requestAnimationFrame(() => snapToTop(false));
    setTimeout(() => snapToTop(false), 60);
    setTimeout(() => snapToTop(false), 180);
    setTimeout(() => {
      snapToTop(false);
      releaseSmoothScroll();
    }, 360);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      userHasScrolled = false;
      snapToTop(true);
      setTimeout(() => {
        snapToTop(false);
        releaseSmoothScroll();
      }, 150);
    }
  });

  const API_BASE = window.location.protocol === 'file:' ? 'http://127.0.0.1:8765' : '';

  let currentProfile = {
    name: 'Emre Özkul',
    role: 'Elektrik-Elektronik Mühendisi',
    company: 'Assuva Uzay ve Havacılık Savunma Sanayi',
    companyShort: 'Assuva Savunma Sanayi',
    location: 'Avanos, Nevşehir / Türkiye',
    university: 'Elektrik-Elektronik Mühendisliği',
    coverCaption: 'Emre Özkul · Elektrik-Elektronik Mühendisi — Assuva Savunma Sanayi (Kapadokya, Kasım 2026)',
    heroDesc:
      'Yerli ve milli savunma sanayii kapsamında insansız kara ve deniz sistemleri, dronsavar, yeraltı görüntüleme cihazları, LiDAR tabanlı 3B haritalandırma ve gömülü yazılım mimarileri üzerine çalışan AR-GE mühendisi.',
    quote: 'Bir askerimizin yaralanmasındansa yüzlerce robot feda olsun mentalitesiyle çalışıyoruz.',
    quoteCite: 'Avanos Assuva Robot Köpek Projesi, Anadolu Ajansı Röportajı (7 Kasım 2026)',
    aboutLead:
      'Riskli saha operasyonlarında insan güvenliğini merkeze alan, sahada kanıtlanabilir ve tamamen yerli mühendislik çözümleri geliştiriyorum.',
    aboutP1:
      'Nevşehir’in Avanos ilçesinde faaliyet gösteren Assuva Uzay ve Havacılık Savunma Sanayi (Assuva Robotik Teknolojiler) bünyesinde Elektrik-Elektronik Mühendisi olarak; insansız kara araçları, modüler insansız deniz araçları, dronsavar sistemleri, yeraltı görüntüleme cihazları ve savunma elektroniği projelerinin AR-GE süreçlerinde aktif rol alıyorum.',
    aboutP2:
      'Geliştirme çalışmalarının yanı sıra, yerli teknoloji kültürünü yaygınlaştırmak amacıyla üniversite seminerleri ve okul buluşmalarında genç mühendis adayları ve öğrencilerle savunma sanayi cihazlarımızı ve mühendislik deneyimlerimizi paylaşıyorum.',
    phoneDisplay: '+90 554 126 44 23',
    phoneRaw: '905541264423',
    photo: 'assets/emre-ozkul-solo-2026.jpg',
    showConsulting: true,
    availabilityStatus: 'available',
    acceptingAppointments: true
  };

  let projectsCatalog = {};
  let latestProjects = [];
  let latestPress = [];
  let latestTimeline = [];
  let blockedDates = [];
  let activeProjectCategory = 'all';
  let selectedCompareIds = ['robot-dog', 'kamikaze-bot'];
  const MAX_COMPARE = 3;
  let currentLang = localStorage.getItem('emre_site_lang') || 'tr';

  const defaultAllProjects = [
    {
      id: 'robot-dog',
      code: 'CİHAZ-01 // İNSANSIZ KARA ARACI',
      releaseDate: 'Çıkış: 7 Kasım 2026',
      badge2: 'Ekim – Kasım 2026 Saha Testi',
      title: '“Avanos Assuva” Yerli Yazılımlı Robot Köpek',
      image: 'assets/real-robot-dog.jpg',
      containImage: false,
      specs: [
        { k: 'ÇIKIŞ / DUYURU TARİHİ', v: '7 Kasım 2026 (Kapadokya Testleri)' },
        { k: 'GÖREV SÜRESİ & HIZ', v: '3–4 Saat · 3,5 m/sn Azami Hız' },
        { k: 'YAZILIM & DONANIM', v: '%100 Yerli Yazılım · %35 Yerli Donanım' },
        { k: 'SENSÖR & GAZ TESPİTİ', v: '360° LiDAR, Radar, Termal & 15 Gaz' }
      ]
    },
    {
      id: 'kamikaze-bot',
      code: 'CİHAZ-02 // İNSANSIZ DENİZ ARACI',
      releaseDate: 'Çıkış: 14 Ağustos 2025',
      badge2: 'Kızılırmak Saha Testi',
      title: 'Yerli Modüler Kamikaze Bot (İDA)',
      image: 'assets/real-kamikaze-bot.jpg',
      containImage: false,
      specs: [
        { k: 'ÇIKIŞ / TEST TARİHİ', v: '14 Ağustos 2025 (Kızılırmak Testi)' },
        { k: 'YERLİLİK & ÖLÇÜ', v: '%95 Yerli · ~1 m × 40 cm Kompozit' },
        { k: 'HIZ & MENZİL', v: '65 km/s Azami Hız · ~15 km Menzil' },
        { k: 'GÖREV & AKUSTİK', v: 'Sessiz Sürüş, Sonar & Su Altı Keşif' }
      ]
    },
    {
      id: 'dronsavar-drjm002',
      code: 'CİHAZ-03 // RF DRONSAVAR',
      releaseDate: 'Çıkış: 2026 (DRJM-002)',
      badge2: '10 km Menzil · 4,5 kg',
      title: 'Assuva DRJM-002 Taşınabilir Dronsavar Sistemi',
      image: 'assets/real-dronsavar.jpg',
      containImage: false,
      specs: [
        { k: 'MODEL & ÇIKIŞ', v: 'Assuva DRJM-002 · 2026' },
        { k: 'MENZİL & AĞIRLIK', v: '~10 km Etkili Menzil · 4,5 kg' },
        { k: 'TEKNOLOJİ', v: 'Yönlü RF Frekans Baskılama' },
        { k: 'GÖREV ALANI', v: 'Sınır Hattı & Kritik Tesis Koruması' }
      ]
    },
    {
      id: 'proton-elic-m6',
      code: 'CİHAZ-04 // YERALTI GÖRÜNTÜLEME',
      releaseDate: 'Güncel Seri: Kasım 2026',
      badge2: 'Proton Elic RB-I Serisi',
      title: 'Proton Elic RB-I M6 Quantum Yeraltı Görüntüleme',
      image: 'assets/real-proton-elic.webp?v=3',
      containImage: false,
      specs: [
        { k: 'GÜNCEL MODEL ÇIKIŞI', v: 'Kasım 2026 (RB-I M6 Quantum)' },
        { k: 'TERMAL & RADAR', v: '768 px Termal · 24 GHz FMCW Radar' },
        { k: 'OPTİK & MANYETİK', v: 'ToF Lazer, İyonik & LiDAR' },
        { k: 'KURUMSAL KULLANIM', v: 'Aralık 2026 Trabzon Emniyet Hibesi' }
      ]
    },
    {
      id: 'proton-lb16',
      code: 'CİHAZ-05 // ÇOKLU SENSÖR DEDEKTÖR',
      releaseDate: 'Assuva Seri Üretim',
      badge2: '16 Sensörlü Sistem',
      title: 'Proton Elic LB-16 IF Voyager Yeraltı Tarama Cihazı',
      image: 'assets/real-proton-lb16.webp?v=2',
      containImage: false,
      specs: [
        { k: 'MODEL', v: 'Proton Elic LB-16 IF Voyager' },
        { k: 'SENSÖR MİMARİSİ', v: '16 Kanallı Termal & Manyetik Dizi' },
        { k: 'HEDEFLEME', v: 'Entegre Lazer İşaretleyici & Reset' },
        { k: 'ÜRETİM', v: 'Assuva Savunma Sanayi · Türkiye' }
      ]
    },
    {
      id: 'emre-kamikaze-elektronik',
      code: 'CİHAZ-06 // GÖREV ELEKTRONİĞİ & AR-GE',
      releaseDate: 'Çıkış: 14 Ağustos 2025',
      badge2: '%95 Yerli Millilik Oranı',
      title: 'Kamikaze Bot Görev Elektroniği, İç Donanım & Komuta Sistemi',
      image: 'assets/emre-ozkul-kamikaze-elektronik.jpg',
      containImage: false,
      specs: [
        { k: 'MÜHENDİSLİK EKİBİ', v: 'Emre Özkul (EE. Müh.) & Enes Altuncuoğlu' },
        { k: 'YERLİLİK & TARİH', v: '%95 Yerli Millilik · 14 Ağustos 2025' },
        { k: 'KUMANDA & PERFORMANS', v: '~15 km Menzil · 65 km/s · Sessiz Sürüş' },
        { k: 'DONANIM & GÖVDE', v: '1 m × 40 cm Kompozit · Sonar & Keşif' }
      ]
    }
  ];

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
        { threshold: 0.01, rootMargin: '80px 0px' }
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
        assuvaStartEl.textContent = '2025+ (Aktif)';
        assuvaStartEl.classList.add('muted-val');
      }
    }

    const uniEl = document.getElementById('profileUniversity');
    if (uniEl) {
      uniEl.textContent = profile.university || 'Elektrik-Elektronik Mühendisliği';
    }
    const bDateEl = document.getElementById('profileBirthDate');
    const bDateRow = document.getElementById('profileBirthDateRow');
    if (bDateEl) {
      if (profile.birthDate) {
        bDateEl.textContent = profile.birthDate;
        bDateEl.classList.remove('muted-val');
        if (bDateRow) bDateRow.classList.remove('hidden');
      } else {
        bDateEl.textContent = '';
        if (bDateRow) bDateRow.classList.add('hidden');
      }
    }
    const bPlaceEl = document.getElementById('profileBirthPlace');
    const bPlaceRow = document.getElementById('profileBirthPlaceRow');
    if (bPlaceEl) {
      if (profile.birthPlace) {
        bPlaceEl.textContent = profile.birthPlace;
        bPlaceEl.classList.remove('muted-val');
        if (bPlaceRow) bPlaceRow.classList.remove('hidden');
      } else {
        bPlaceEl.textContent = '';
        if (bPlaceRow) bPlaceRow.classList.add('hidden');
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

    renderAvailabilityBadge();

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
    const addrText = profile.address || 'Alaaddin Mahallesi, 326. Sokak No:14, 50500 Avanos / Nevşehir';
    const mapsQuery = addrText.replace(/\s*\/\s*/g, ', ');
    const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(mapsQuery)}`;
    const contactLocEl = document.getElementById('contactLocation');
    if (contactLocEl) {
      contactLocEl.textContent = `${addrText} ↗`;
      if (contactLocEl.tagName === 'A') contactLocEl.href = mapsUrl;
    }
    const headerMapEl = document.getElementById('headerMapLink');
    if (headerMapEl) headerMapEl.href = mapsUrl;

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
    const socialRow = document.getElementById('contactSocialRow');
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
        if (socialRow) socialRow.classList.remove('hidden');
      } else if (socialRow) {
        socialRow.classList.add('hidden');
      }
    }
  }

  /* ---------- Full English Translations for Dynamic Content ---------- */
  const enProjectsMap = {
    'robot-dog': {
      code: 'SYS-01 // UNMANNED GROUND VEHICLE',
      releaseDate: 'Released: Nov 7, 2026',
      badge1: 'Assuva Robotics Technologies',
      badge2: 'Oct – Nov 2026 Field Tests',
      title: '“Avanos Assuva” Indigenous Quadruped Robot Dog',
      description:
        'Four-legged autonomous reconnaissance robot developed for security forces operating in caves, tunnels, bunkers, and urban combat zones. Field-tested in Cappadocia and along the Kızılırmak coast in Oct–Nov 2026 and unveiled on November 7, 2026.',
      imageCaption: 'Real Field Test · Anadolu Agency (Nov 7, 2026)',
      highlights: [
        'Performance & Endurance: 3–4 hours continuous operation, 3.5 m/s top speed, 100% indigenous software & 35% indigenous hardware',
        'Sensing & Gas Detection: 360° 3D LiDAR, radar, thermal/EM sensors plus 15 hazardous gases & oxygen monitoring',
        'Mission Integration: Long-barrel weapon & thermal camera mount support, live mobile/PC streaming, 27-language reporting'
      ],
      tags: ['Nov 7, 2026', '100% Indigenous SW', '15 Gas Sensors', '3–4h Endurance', '3.5 m/s', '27 Languages'],
      specs: [
        { k: 'RELEASE DATE', v: 'November 7, 2026 (Cappadocia Field Tests)' },
        { k: 'SOFTWARE & HARDWARE', v: '100% Indigenous Software · 35% Indigenous Hardware' },
        { k: 'SPEED & ENDURANCE', v: '3.5 m/s Top Speed · 3–4 Hours Operation' },
        { k: 'SENSORS & PAYLOAD', v: '360° LiDAR, 15 Gases, Thermal & Weapon Mount' }
      ]
    },
    'kamikaze-bot': {
      code: 'SYS-02 // UNMANNED SURFACE VESSEL',
      releaseDate: 'Released: Aug 14, 2025',
      badge1: 'Assuva Defense Industry',
      badge2: 'Kızılırmak Water Trials',
      title: 'Indigenous Modular Kamikaze Boat (USV)',
      description:
        'Unmanned surface and underwater defense vessel with 95% domestic content, unveiled via trials on the Kızılırmak River on August 14, 2025. Its low-profile modular composite hull and silent propulsion deliver high stealth.',
      imageCaption: 'Real Water Trial · Kızılırmak / AA (Aug 14, 2025)',
      highlights: [
        'Dimensions & Stealth: ~1 m length, 40 cm height; low-profile lightweight modular composite hull',
        'Speed & Range: 65 km/h top speed, ~15 km remote control range, and proprietary silent propulsion system',
        'Mission Capability: Bow explosive payload bay, sonar surface tracking, and underwater search & reconnaissance'
      ],
      tags: ['Aug 14, 2025', '95% Domestic', '65 km/h Speed', '15 km Range', '1 m × 40 cm', 'Silent Drive'],
      specs: [
        { k: 'RELEASE / TRIAL DATE', v: 'August 14, 2025 (Kızılırmak River Trials)' },
        { k: 'DOMESTIC & SIZE', v: '95% Indigenous · ~1 m × 40 cm Composite' },
        { k: 'SPEED & RANGE', v: '65 km/h Top Speed · ~15 km Control Range' },
        { k: 'MISSION & ACOUSTICS', v: 'Silent Drive, Sonar & Underwater Recon' }
      ]
    },
    'dronsavar-drjm002': {
      code: 'SYS-03 // RF COUNTER-DRONE',
      releaseDate: 'Released: 2026 (DRJM-002)',
      badge1: 'Assuva Defense Industry',
      badge2: '10 km Range · 4.5 kg',
      title: 'Assuva DRJM-002 Portable Counter-Drone System',
      description:
        'Directional RF jamming counter-drone system unveiled in 2026 to safeguard border lines, military bases, and critical infrastructure against kamikaze drones and unauthorized UAV threats.',
      imageCaption: 'Real Field Photo · Assuva DRJM-002 Counter-Drone (2026)',
      highlights: [
        'Long Effective Range: Directional RF frequency suppression up to ~10 km beyond visual line of sight',
        'Lightweight Portability: Only 4.5 kg ergonomic chassis built for rapid single-operator deployment',
        'Electronic Warfare: Instantly disrupts hostile UAV command-control and GNSS/RF links'
      ],
      tags: ['2026 Release', 'DRJM-002', '10 km Range', '4.5 kg', 'Directional RF Jamming', 'Airspace Defense'],
      specs: [
        { k: 'MODEL & YEAR', v: 'Assuva DRJM-002 · 2026' },
        { k: 'RANGE & WEIGHT', v: '~10 km Effective Range · 4.5 kg' },
        { k: 'TECHNOLOGY', v: 'Directional RF Frequency Suppression' },
        { k: 'MISSION DOMAIN', v: 'Border & Critical Infrastructure Air Defense' }
      ]
    },
    'proton-elic-m6': {
      code: 'SYS-04 // SUBSURFACE IMAGING',
      releaseDate: 'Latest Series: Nov 2026',
      badge1: 'Assuva Defense & Detector',
      badge2: 'Proton Elic RB-I Series',
      title: 'Proton Elic RB-I M6 Quantum Subsurface Imaging',
      description:
        'Professional subsurface imaging and anomaly detection family identifying buried metals, tunnels, bunkers, and cavities in 3D/4D. Flagship RB-I M6 Quantum launched in November 2026; RB-I M-5 was donated to Trabzon Police Dept. in December 2026.',
      imageCaption: 'Official Hardware Photo · Assuva Proton Elic RB-I',
      highlights: [
        'Multi-Sensor Fusion: 768 px thermal camera, 24 GHz FMCW motion radar, ToF laser rangefinder, magnetic & LiDAR',
        '3D / 4D Visualization: Real-time color anomaly heatmaps streamed directly to laptop or tablet',
        'Target & Cavity Discrimination: Metal separation, depth/distance estimation, and tunnel/chamber mapping'
      ],
      tags: ['Latest: Nov 2026', '24 GHz FMCW Radar', '768 px Thermal', 'ToF Laser & LiDAR', '3D / 4D Analysis'],
      specs: [
        { k: 'LATEST MODEL', v: 'November 2026 (Proton Elic RB-I M6 Quantum)' },
        { k: 'THERMAL & RADAR', v: '768 px Thermal · 24 GHz FMCW Radar' },
        { k: 'OPTICAL & MAGNETIC', v: 'ToF Laser Rangefinder, Ionic & LiDAR' },
        { k: 'DEPLOYMENT', v: 'Dec 2026 Trabzon Police Dept. Donation' }
      ]
    },
    'proton-lb16': {
      code: 'SYS-05 // MULTI-SENSOR DETECTOR',
      releaseDate: 'Assuva Production',
      badge1: 'Assuva Detector',
      badge2: '16-Sensor Array',
      title: 'Proton Elic LB-16 IF Voyager Subsurface Scanner',
      description:
        'Indigenous 16-channel high-sensitivity thermal and magnetic sensor array designed for rapid wide-area subsurface scanning, cavity detection, and buried metallic target localization.',
      imageCaption: 'Official Hardware Photo · Proton Elic LB-16 IF Voyager',
      highlights: [
        '16-Channel Sensor Array: High-resolution combined thermal and magnetic multi-sensor architecture',
        'Laser Targeting & Calibration: One-touch field reset with integrated laser sighting',
        'Indigenous Engineering: Hardware and 3D analysis software engineered at Assuva Avanos'
      ],
      tags: ['LB-16 IF Voyager', '16 Sensors', 'Thermal & Magnetic', 'Laser Sighting', 'Made in Türkiye'],
      specs: [
        { k: 'MODEL', v: 'Proton Elic LB-16 IF Voyager' },
        { k: 'SENSOR ARRAY', v: '16-Channel Thermal & Magnetic Matrix' },
        { k: 'TARGETING', v: 'Integrated Laser Pointer & Quick Reset' },
        { k: 'ORIGIN', v: 'Assuva Defense Industry · Türkiye' }
      ]
    },
    'emre-kamikaze-elektronik': {
      code: 'SYS-06 // MISSION ELECTRONICS & R&D',
      releaseDate: 'Released: Aug 14, 2025',
      badge1: 'Emre Özkul · Electrical-Electronics',
      badge2: '95% Domestic Content',
      title: 'Kamikaze Boat Mission Electronics, Internal Avionics & Control',
      description:
        'Internal electronics, power distribution, and remote-control architecture engineered by Emre Özkul at Assuva Avanos R&D. Houses waterproof mission computer, RF telemetry, and silent-drive motor controllers inside the composite hull.',
      imageCaption: 'Emre Özkul & Enes Altuncuoğlu · 95% Indigenous USV Electronics Inspection (Aug 14, 2025)',
      highlights: [
        'Internal Avionics: Waterproof composite-bay power distribution, motor drivers, and control boards',
        'Remote Command & Range: ~15 km reliable RF control link, telemetry, and sonar sensor integration',
        'Speed & Payload Control: 65 km/h silent propulsion control, underwater recon, and bow payload trigger'
      ],
      tags: ['95% Domestic', 'Aug 14, 2025', 'Mission Electronics', '15 km RF Link', '65 km/h Silent Drive'],
      specs: [
        { k: 'ENGINEERING TEAM', v: 'Emre Özkul (EE. Eng.) & Enes Altuncuoğlu' },
        { k: 'DOMESTIC & DATE', v: '95% Indigenous Content · Aug 14, 2025' },
        { k: 'CONTROL & SPEED', v: '~15 km Range · 65 km/h · Silent Drive' },
        { k: 'HARDWARE & HULL', v: '1 m × 40 cm Composite · Sonar & Recon' }
      ]
    },
    'proton-rb128-drone': {
      code: 'SYS-07 // TACTICAL UAV & DRONE',
      releaseDate: 'TSK & Export Inventory',
      title: 'Proton Elic RB-128 Tactical Subsurface UAV / Drone',
      description: 'Miniature tactical drone integrating thermal imaging and electromagnetic sensors for airborne detection of landmines, IEDs, tunnels, bunkers, and underground voids with real-time 3D mapping.',
      specs: [
        { k: 'PLATFORM', v: 'Miniature Tactical UAV · Airborne 3D Scan' },
        { k: 'SENSORS', v: 'Thermal Camera + Electromagnetic Sensor' },
        { k: 'MISSIONS', v: 'Mine, IED, Bunker, Tunnel & Void Detection' },
        { k: 'DEPLOYMENT', v: 'Turkish Armed Forces & International Exports' }
      ]
    },
    'proton-brn-kop8': {
      code: 'SYS-08 // MULTI-TECH WIDE SCAN',
      releaseDate: 'Assuva BRN Series',
      title: 'Proton Elic BRN-I KOP 8 Multi-Sensor System',
      description: 'Wide-area military-grade scanning platform combining multi-technology radar, magnetic, thermal, LiDAR, and Doppler sensor arrays for high-precision subsurface imaging.',
      specs: [
        { k: 'SENSOR SUITE', v: 'Radar, Magnetic, Thermal, LiDAR & Doppler' },
        { k: 'MISSION SCOPE', v: 'Wide-Area Tunnel, Cavity & Metal Detection' },
        { k: 'OUTPUT', v: 'Real-Time 3D / 4D Subsurface Anomaly Map' },
        { k: 'ORIGIN', v: 'Assuva Defense Industry · Avanos, Türkiye' }
      ]
    },
    'proton-brn-kop4': {
      code: 'SYS-09 // MILITARY QUAD-SENSOR',
      releaseDate: 'S-Class FSD Series',
      title: 'Proton Elic BRN-I KOP 4 S-Class FSD',
      description: 'Quad-sensor subsurface imaging system with S-Class military configuration engineered for rapid underground tunnel, bunker, and archaeological cavity detection.',
      specs: [
        { k: 'ARCHITECTURE', v: 'Quad-Sensor (4-Channel) S-Class FSD' },
        { k: 'TARGETS', v: 'Tunnels, Bunkers, Underground Structures' },
        { k: 'OPERATION', v: 'Field-Rugged Portable Deployment' },
        { k: 'ORIGIN', v: 'Assuva Defense Industry · Türkiye' }
      ]
    },
    'proton-rbi-m5': {
      code: 'SYS-10 // INTEGRATED DISPLAY',
      releaseDate: 'Active · Dec 2026 Grant',
      title: 'Proton Elic RB-I M-5 / M-5-FSD',
      description: 'Standalone RB-I flagship with an integrated command screen minimizing external PC dependency; donated to Trabzon Police Department in December 2026 for field operations.',
      specs: [
        { k: 'CONTROL', v: 'Built-in Integrated Display · Standalone Use' },
        { k: 'SENSORS', v: 'Multi-Sensor Thermal, Magnetic & EM Array' },
        { k: 'INSTITUTIONAL', v: 'Dec 2026 Trabzon Police Department Grant' },
        { k: 'ANALYSIS', v: 'Real-Time 3D Depth & Target Separation' }
      ]
    },
    'proton-rbi-m4': {
      code: 'SYS-11 // TOUCHSCREEN SCANNER',
      releaseDate: 'Assuva RB-I Series',
      title: 'Proton Elic RB-I M-4 Subsurface System',
      description: 'Professional 3D subsurface analyzer featuring an integrated touchscreen control interface for single-operator field scanning and target localization.',
      specs: [
        { k: 'INTERFACE', v: 'Touchscreen Control · Single-Operator Ready' },
        { k: 'CAPABILITY', v: '3D Metal, Cavity & Depth Measurement' },
        { k: 'SENSORS', v: 'Thermal & Magnetic Phase Discrimination' },
        { k: 'PRODUCTION', v: 'Assuva Defense · Serial Production' }
      ]
    },
    'proton-rbi-m3': {
      code: 'SYS-12 // DUAL DOPPLER RADAR',
      releaseDate: 'Assuva RB-I Series',
      title: 'Proton Elic RB-I M3 Doppler',
      description: 'High-resolution subsurface detector equipped with dual Doppler radar and electromagnetic phase identification for pinpoint target verification.',
      specs: [
        { k: 'RADAR TECH', v: 'Dual Doppler Radar + EM Phase Reader' },
        { k: 'PRECISION', v: 'Pinpoint Target & Cavity Verification' },
        { k: 'IMAGING', v: 'Enhanced High-Resolution 3D Graphics' },
        { k: 'ORIGIN', v: 'Assuva Defense Industry · Türkiye' }
      ]
    },
    'proton-lb-norton': {
      code: 'SYS-13 // HIGH-RES THERMAL LB',
      releaseDate: 'Assuva LB Pro Series',
      title: 'Proton Elic LB Norton Analyzer',
      description: 'Reinforced high-resolution digital thermal sensor and LiDAR subsurface analyzer offering superior thermal sensitivity over standard LB-series devices.',
      specs: [
        { k: 'THERMAL & LIDAR', v: 'High-Resolution Digital Thermal + LiDAR' },
        { k: 'SENSITIVITY', v: 'Enhanced Anomaly & Depth Resolution' },
        { k: 'FUNCTIONS', v: 'Metal Discrimination, Distance & Depth Calc' },
        { k: 'SERIES', v: 'Assuva Proton Elic LB Upper Tier' }
      ]
    },
    'proton-nascosto': {
      code: 'SYS-14 // HYBRID LONG-RANGE',
      releaseDate: 'Assuva Hybrid Series',
      title: 'Proton Nascosto Adaptive LZR',
      description: 'Hybrid field platform uniting long-range area scanning (15–50 m) with 3D subsurface imaging and adaptive laser targeting in a single unit.',
      specs: [
        { k: 'SYSTEM TYPE', v: 'Hybrid Area Scanner + 3D Subsurface Imager' },
        { k: 'SCAN RANGE', v: '15–50 m Area Scan + Laser Guidance' },
        { k: 'TARGETING', v: 'Adaptive LZR Pinpoint Target Lock' },
        { k: 'ORIGIN', v: 'Assuva Defense Industry · Türkiye' }
      ]
    }
  };

  const enPressMap = {
    'press-1': {
      source: 'ANADOLU AGENCY (AA) · NOV 7, 2026',
      title: 'Indigenous “Avanos Assuva” Quadruped Robot Dog Project',
      summary:
        'Cappadocia field trials of the indigenous quadruped robot equipped with 360° LiDAR, radar, and 15 gas sensors for cave, tunnel, and bunker missions drew nationwide press coverage.',
      tag: 'National Press · Interview'
    },
    'press-2': {
      source: 'AA & AKŞAM · AUG 14, 2025',
      title: '95% Indigenous Modular Kamikaze Boat Tested on Kızılırmak',
      summary:
        'Technical coverage of the composite hull design, silent propulsion, 65 km/h speed, 15 km range, and underwater reconnaissance capabilities of the Assuva USV.',
      tag: 'Defense Technology · R&D'
    },
    'press-3': {
      source: 'FİB HABER · DEC 2025 & 2026',
      title: 'Avanos R&D Facility & Youth Technology Outreach in Nevşehir',
      summary:
        'Demonstrations of Assuva drones, counter-drone units, quadruped robots, and Proton Elic systems for both public institutions and Nevşehir students.',
      tag: 'R&D & Community Outreach'
    }
  };

  const enTimelineList = [
    {
      date: 'December 2026',
      title: 'Avanos R&D Facility Next-Gen UAV, Counter-Drone & Proton Elic Showcase',
      desc: 'Institutional and field demonstrations of tactical drones, kamikaze USV, quadruped robot, and Proton Elic RB-I systems at Assuva Avanos.'
    },
    {
      date: 'November 7, 2026',
      title: '“Avanos Assuva” Quadruped Robot Launch & Proton Elic M6 Quantum',
      desc: 'Cappadocia field tests and Anadolu Agency interview covering the 100% indigenous-software quadruped robot with 15 gas sensors, 3–4h endurance, and 27 languages.'
    },
    {
      date: 'December 2025',
      title: 'Nevşehir Gazi Secondary School — Indigenous Tech Presentation',
      desc: 'Joint presentation with Mechanical Engineer Enes Altuncuoğlu introducing Assuva drones, kamikaze USV, and Proton Elic devices to students.'
    },
    {
      date: 'August 14, 2025',
      title: '95% Indigenous Modular Kamikaze Boat (USV) Kızılırmak Trials',
      desc: 'Public unveiling of the 65 km/h, 15 km range, 1 m × 40 cm low-profile silent-drive modular composite kamikaze boat.'
    },
    {
      date: 'Start Year',
      title: 'Assuva Defense Industry — Electrical & Electronics Engineer',
      desc: 'Active R&D engineering role in unmanned land, maritime, and aerial defense systems in Avanos, Nevşehir.',
      isStart: true
    }
  ];

  function localizedProject(p) {
    if (currentLang === 'en' && enProjectsMap[p.id]) {
      return Object.assign({}, p, enProjectsMap[p.id]);
    }
    return p;
  }

  function renderAvailabilityBadge() {
    const isAccepting = currentProfile.acceptingAppointments !== false;
    const badge = document.getElementById('availabilityBadge');
    const txt = document.getElementById('availabilityText');
    if (badge && txt) {
      const st = !isAccepting ? 'busy' : currentProfile.availabilityStatus || 'available';
      badge.classList.remove('avail-available', 'avail-field_test', 'avail-busy');
      badge.classList.add(`avail-${st}`);
      if (!isAccepting) {
        txt.textContent =
          currentLang === 'en' ? 'Unavailable · Bookings Closed' : 'Müsait Değil · Randevu Kapalı';
      } else {
        const labels =
          currentLang === 'en'
            ? { available: 'Available for Meetings', field_test: 'On Field Testing', busy: 'Busy Schedule' }
            : { available: 'Görüşmeye Müsait', field_test: 'Saha Testinde', busy: 'Yoğun Program' };
        txt.textContent = labels[st] || labels.available;
      }
    }

    // Lock / unlock appointment form & floating CTA
    const closedBanner = document.getElementById('bookingClosedBanner');
    const formEl = document.getElementById('contactForm');
    if (closedBanner) closedBanner.classList.toggle('hidden', isAccepting);
    if (formEl) {
      formEl.classList.toggle('is-locked', !isAccepting);
      formEl.querySelectorAll('input, select, textarea, button').forEach((ctrl) => {
        ctrl.disabled = !isAccepting;
      });
    }
    const floatingEl = document.getElementById('floatingCta');
    if (floatingEl && !isAccepting) {
      floatingEl.classList.remove('visible');
    }
  }

  function getProjectCategory(p) {
    const hay = `${p.id || ''} ${p.code || ''} ${p.badge2 || ''} ${p.title || ''}`.toLowerCase();
    if (hay.includes('deniz') || hay.includes('kamikaze') || hay.includes('bot') || hay.includes('ida')) return 'sea';
    if (hay.includes('dronsavar') || hay.includes('drone') || hay.includes('rf') || hay.includes('hava')) return 'air';
    if (hay.includes('proton') || hay.includes('yeralt') || hay.includes('subsurface') || hay.includes('voyager')) return 'subsurface';
    return 'land';
  }

  const extraAssuvaCatalog = [
    {
      id: 'proton-rb128-drone',
      code: 'CİHAZ-07 // TAKTİK İHA & DRONE',
      releaseDate: 'TSK & İhracat Envanteri',
      title: 'Proton Elic RB-128 Taktik İHA / Drone',
      image: 'assets/real-proton-rb128-drone.webp',
      containImage: false,
      description: 'Termal kamera ve elektromanyetik sensör entegreli minyatür taktik İHA. Havadan kara mayını, patlayıcı, gizli sığınak, tünel ve yeraltı boşluğu tespiti ile anlık 3B haritalandırma yapar.',
      specs: [
        { k: 'PLATFORM', v: 'Minyatür Taktik İHA · Havadan 3B Tarama' },
        { k: 'SENSÖRLER', v: 'Termal Kamera + Elektromanyetik Sensör' },
        { k: 'GÖREV ALANI', v: 'Mayın, EYP, Sığınak, Tünel & Enkaz Tespiti' },
        { k: 'KULLANIM', v: 'TSK & Uluslararası İhracat Envanteri' }
      ]
    },
    {
      id: 'proton-brn-kop8',
      code: 'CİHAZ-08 // ÇOKLU SENSÖR GENİŞ TARAMA',
      releaseDate: 'Assuva BRN Serisi',
      title: 'Proton Elic BRN-I KOP 8 Çoklu Sensör Sistemi',
      image: 'assets/real-proton-kop8.jpg',
      containImage: false,
      description: 'Çoklu teknoloji radar, manyetik, termal, LiDAR ve Doppler sensörlerini tek platformda birleştiren askeri sınıf geniş alan yeraltı görüntüleme sistemi.',
      specs: [
        { k: 'SENSÖR MİMARİSİ', v: 'Radar, Manyetik, Termal, LiDAR & Doppler' },
        { k: 'GÖREV KAPSAMI', v: 'Geniş Alan Tünel, Boşluk & Metal Tespiti' },
        { k: 'ANALİZ', v: 'Gerçek Zamanlı 3B / 4B Anomali Haritası' },
        { k: 'ÜRETİM', v: 'Assuva Savunma Sanayi · Avanos, Türkiye' }
      ]
    },
    {
      id: 'proton-brn-kop4',
      code: 'CİHAZ-09 // ASKERİ DÖRTLÜ SENSÖR',
      releaseDate: 'S-Class FSD Serisi',
      title: 'Proton Elic BRN-I KOP 4 S-Class FSD',
      image: 'assets/real-proton-kop4.jpg',
      containImage: false,
      description: 'Quad-sensör (dörtlü sensör) mimarisine ve askeri S-Class konfigürasyonuna sahip; sığınak, tünel ve yeraltı yapılarının hızlı tespiti için geliştirilen profesyonel sistem.',
      specs: [
        { k: 'MİMARİ', v: 'Quad-Sensör (4 Kanallı) S-Class FSD' },
        { k: 'HEDEF TESPİTİ', v: 'Tünel, Sığınak & Yeraltı Yapıları' },
        { k: 'KULLANIM', v: 'Zorlu Saha Koşullarına Dayanıklı Taşınabilir' },
        { k: 'ÜRETİM', v: 'Assuva Savunma Sanayi · Türkiye' }
      ]
    },
    {
      id: 'proton-rbi-m5',
      code: 'CİHAZ-10 // DAHİLİ EKRANLI SİSTEM',
      releaseDate: 'Aktif · Aralık 2026 Hibe',
      title: 'Proton Elic RB-I M-5 / M-5-FSD',
      image: 'assets/real-proton-m5.webp?v=3',
      containImage: false,
      description: 'Dahili komuta ekranı sayesinde bilgisayar bağımlılığını en aza indiren gelişmiş RB-I modeli. Aralık 2026’da Trabzon Emniyet Müdürlüğüne hibe edilerek sahaya sunulmuştur.',
      specs: [
        { k: 'KONTROL', v: 'Dahili Komuta Ekranı · Bağımsız Çalışma' },
        { k: 'SENSÖRLER', v: 'Çoklu Termal, Manyetik & EM Sensör Dizisi' },
        { k: 'KURUMSAL', v: 'Aralık 2026 Trabzon Emniyet Müdürlüğü Hibesi' },
        { k: 'ANALİZ', v: '3B Derinlik & Hedef Ayrımı' }
      ]
    },
    {
      id: 'proton-rbi-m4',
      code: 'CİHAZ-11 // DOKUNMATİK ANALİZÖR',
      releaseDate: 'Assuva RB-I Serisi',
      title: 'Proton Elic RB-I M-4 Yeraltı Görüntüleme',
      image: 'assets/real-proton-m4.webp?v=2',
      containImage: false,
      description: 'Dokunmatik kontrol ekranı sayesinde tek operatörle kolayca kullanılabilen, 3B hedef ve derinlik analizi yapan profesyonel yeraltı tarama sistemi.',
      specs: [
        { k: 'ARAYÜZ', v: 'Dokunmatik Kontrol Ekranı · Tek Operatör' },
        { k: 'KABİLİYET', v: '3B Metal, Boşluk & Derinlik Ölçümü' },
        { k: 'SENSÖRLER', v: 'Termal & Manyetik Faz Ayrımı' },
        { k: 'ÜRETİM', v: 'Assuva Savunma · Seri Üretim' }
      ]
    },
    {
      id: 'proton-rbi-m3',
      code: 'CİHAZ-12 // ÇİFTLİ DOPPLER RADAR',
      releaseDate: 'Assuva RB-I Serisi',
      title: 'Proton Elic RB-I M3 Doppler',
      image: 'assets/real-proton-m3.webp?v=2',
      containImage: false,
      description: 'Çiftli Doppler radar ve elektromanyetik faz tanımlama altyapısıyla yeraltı hedeflerini yüksek çözünürlükle nokta atışı doğrulayan profesyonel sistem.',
      specs: [
        { k: 'RADAR', v: 'Çiftli Doppler Radar + EM Faz Okuyucu' },
        { k: 'HASSASİYET', v: 'Nokta Atışı Hedef & Boşluk Doğrulama' },
        { k: 'GÖRÜNTÜLEME', v: 'Güçlendirilmiş Yüksek Çözünürlüklü 3B' },
        { k: 'ÜRETİM', v: 'Assuva Savunma Sanayi · Türkiye' }
      ]
    },
    {
      id: 'proton-lb-norton',
      code: 'CİHAZ-13 // YÜKSEK ÇÖZÜNÜRLÜKLÜ LB',
      releaseDate: 'Assuva LB Üst Serisi',
      title: 'Proton Elic LB Norton Analizör',
      image: 'assets/real-proton-norton.webp?v=2',
      containImage: false,
      description: 'Standart LB serisine kıyasla güçlendirilmiş yüksek çözünürlüklü dijital termal sensör analizörü ve özelleştirilmiş LiDAR donanımına sahip üst segment sistem.',
      specs: [
        { k: 'TERMAL & LİDAR', v: 'Yüksek Çözünürlüklü Dijital Termal + LiDAR' },
        { k: 'HASSASİYET', v: 'Artırılmış Anomali & Derinlik Çözünürlüğü' },
        { k: 'FONKSİYONLAR', v: 'Metal Ayrımı, Mesafe & Derinlik Hesabı' },
        { k: 'SERİ', v: 'Assuva Proton Elic LB Üst Segment' }
      ]
    },
    {
      id: 'proton-nascosto',
      code: 'CİHAZ-14 // HİBRİT ALAN TARAMA',
      releaseDate: 'Assuva Hibrit Serisi',
      title: 'Proton Nascosto Adaptive LZR',
      image: 'assets/real-proton-nascosto.webp?v=2',
      containImage: false,
      description: '15–50 metre menzilli uzun alan tarama ile 3B yeraltı görüntüleme ve adaptif lazer hedeflemeyi tek gövdede birleştiren hibrit tarama sistemi.',
      specs: [
        { k: 'SİSTEM TİPİ', v: 'Hibrit Alan Tarama + 3B Yeraltı Görüntüleme' },
        { k: 'MENZİL', v: '15–50 m Alan Tarama + Lazer Yönlendirme' },
        { k: 'HEDEFLEME', v: 'Adaptive LZR Nokta Hedef Kilidi' },
        { k: 'ÜRETİM', v: 'Assuva Savunma Sanayi · Türkiye' }
      ]
    }
  ];

  function getDomainLabel(cat) {
    if (currentLang === 'en') {
      return { land: 'Unmanned Land', sea: 'Unmanned Sea', air: 'UAV / Anti-Drone / RF', subsurface: 'Subsurface Imaging' }[cat] || 'Defense';
    }
    return { land: 'İnsansız Kara', sea: 'İnsansız Deniz', air: 'İHA / Anti-Drone / RF', subsurface: 'Yeraltı Görüntüleme' }[cat] || 'Savunma';
  }

  function getAllComparableProjects() {
    const base = latestProjects && latestProjects.length > 0 ? latestProjects : defaultAllProjects;
    const seen = new Set(base.map((p) => p.id));
    const merged = [...base];
    extraAssuvaCatalog.forEach((item) => {
      if (!seen.has(item.id)) merged.push(item);
    });
    return merged;
  }

  function renderDeviceComparator(projects) {
    const chipsWrap = document.getElementById('compareSelectorChips');
    const cardsGrid = document.getElementById('compareCardsGrid');
    const counterEl = document.getElementById('compareCounter');
    const limitHint = document.getElementById('compareLimitHint');
    if (!chipsWrap || !cardsGrid) return;

    const baseList = Array.isArray(projects) && projects.length > 0 ? projects : (latestProjects.length > 0 ? latestProjects : defaultAllProjects);
    const seenIds = new Set(baseList.map((p) => p.id));
    const list = [...baseList, ...extraAssuvaCatalog.filter((x) => !seenIds.has(x.id))];
    const validIds = new Set(list.map((p) => p.id));
    selectedCompareIds = selectedCompareIds.filter((id) => validIds.has(id)).slice(0, MAX_COMPARE);

    const isEn = currentLang === 'en';
    const atLimit = selectedCompareIds.length >= MAX_COMPARE;

    if (counterEl) {
      counterEl.textContent = isEn
        ? `Selected: ${selectedCompareIds.length} / ${MAX_COMPARE}`
        : `Seçili: ${selectedCompareIds.length} / ${MAX_COMPARE}`;
    }

    chipsWrap.innerHTML = list
      .map((rawP) => {
        const p = localizedProject(rawP);
        const isSel = selectedCompareIds.includes(p.id);
        const shortName = p.title.length > 36 ? p.title.slice(0, 34).trim() + '…' : p.title;
        return `
          <button
            type="button"
            class="cmp-chip${isSel ? ' selected' : ''}${!isSel && atLimit ? ' limit-dimmed' : ''}"
            data-cmp-id="${escapeHtml(p.id)}"
            aria-pressed="${isSel}"
          >
            <span class="cmp-check" aria-hidden="true">${isSel ? '✓' : ''}</span>
            <span>${escapeHtml(shortName)}</span>
          </button>
        `;
      })
      .join('');

    chipsWrap.querySelectorAll('.cmp-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cmpId;
        if (selectedCompareIds.includes(id)) {
          selectedCompareIds = selectedCompareIds.filter((x) => x !== id);
          if (limitHint) limitHint.classList.add('hidden');
        } else {
          if (selectedCompareIds.length >= MAX_COMPARE) {
            if (limitHint) {
              limitHint.textContent = isEn
                ? 'You can compare up to 3 devices at once. Deselect one to add another.'
                : 'Aynı anda en fazla 3 cihaz karşılaştırabilirsiniz. Yeni cihaz eklemek için seçili birini kaldırın.';
              limitHint.classList.remove('hidden');
            }
            return;
          }
          selectedCompareIds = [...selectedCompareIds, id];
          if (limitHint) limitHint.classList.add('hidden');
        }
        renderDeviceComparator(list);
      });
    });

    cardsGrid.classList.remove('cols-1', 'cols-2');
    if (selectedCompareIds.length === 1) cardsGrid.classList.add('cols-1');
    else if (selectedCompareIds.length === 2) cardsGrid.classList.add('cols-2');

    if (selectedCompareIds.length === 0) {
      cardsGrid.innerHTML = `<div class="cmp-empty-state">${
        isEn
          ? 'Select up to 3 devices above to compare their technical specifications side by side.'
          : 'Teknik özellikleri yan yana karşılaştırmak için yukarıdan en fazla 3 cihaz seçin.'
      }</div>`;
      return;
    }

    const specBtnLbl = isEn ? 'Full Technical Summary →' : 'Detaylı Teknik Özet →';
    cardsGrid.innerHTML = selectedCompareIds
      .map((id) => {
        const rawP = list.find((item) => item.id === id);
        if (!rawP) return '';
        const p = localizedProject(rawP);
        projectsCatalog[p.id] = p;
        const cat = getProjectCategory(rawP);
        const rel =
          (p.releaseDate || '').replace(/^(Çıkış:|Release:|Güncel Seri:)\s*/i, '') ||
          (isEn ? 'Active' : 'Aktif');
        const specsHtml = (p.specs || [])
          .map(
            (s) => `
              <div class="cmp-spec-row">
                <span>${escapeHtml(s.k)}</span>
                <strong>${escapeHtml(s.v)}</strong>
              </div>`
          )
          .join('');
        const mediaCls = p.containImage ? 'cmp-card-media contain-media' : 'cmp-card-media';
        const mediaContent = p.image
          ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" />`
          : `<div class="cmp-blueprint-banner">
              <img src="assets/assuva-logo.png" alt="Assuva Savunma Sanayi" class="cmp-bp-logo" />
              <span class="cmp-bp-code">${escapeHtml(p.code || 'ASSUVA SİSTEM')}</span>
            </div>`;
        return `
          <article class="compare-card">
            <div class="${mediaCls}">
              ${mediaContent}
              <button type="button" class="cmp-remove-btn" data-remove-cmp="${escapeHtml(p.id)}" aria-label="${isEn ? 'Remove' : 'Kaldır'}">✕</button>
            </div>
            <div class="cmp-card-body">
              <div class="cmp-meta-row">
                <span class="matrix-dom-pill">${escapeHtml(getDomainLabel(cat))}</span>
                <span class="cmp-rel-date">${escapeHtml(rel)}</span>
              </div>
              <h4>${escapeHtml(p.title)}</h4>
              <div class="cmp-spec-list">${specsHtml}</div>
              <button type="button" class="btn btn-secondary btn-sm btn-full cmp-modal-btn" data-project="${escapeHtml(p.id)}">${specBtnLbl}</button>
            </div>
          </article>
        `;
      })
      .join('');

    cardsGrid.querySelectorAll('.cmp-remove-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCompareIds = selectedCompareIds.filter((x) => x !== btn.dataset.removeCmp);
        if (limitHint) limitHint.classList.add('hidden');
        renderDeviceComparator(list);
      });
    });

    cardsGrid.querySelectorAll('.cmp-modal-btn').forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn.dataset.project));
    });
  }

  const clearCompareBtn = document.getElementById('clearCompareBtn');
  if (clearCompareBtn) {
    clearCompareBtn.addEventListener('click', () => {
      selectedCompareIds = [];
      const limitHint = document.getElementById('compareLimitHint');
      if (limitHint) limitHint.classList.add('hidden');
      renderDeviceComparator(getAllComparableProjects());
    });
  }
  renderDeviceComparator(defaultAllProjects);

  function renderProjects(projects) {
    const stack = document.getElementById('projectsStack');
    if (!stack || !Array.isArray(projects) || projects.length === 0) return;

    latestProjects = projects;
    projectsCatalog = {};
    projects.forEach((rawP) => {
      const loc = localizedProject(rawP);
      projectsCatalog[loc.id] = loc;
    });

    const filtered =
      activeProjectCategory === 'all'
        ? projects
        : projects.filter((rawP) => getProjectCategory(rawP) === activeProjectCategory);

    let featuredIndex = 0;
    const specBtnLabel = currentLang === 'en' ? 'Inspect Technical Specs' : 'Teknik Özeti İncele';

    stack.innerHTML = filtered
      .map((rawP) => {
        const p = localizedProject(rawP);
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
                  <span>${specBtnLabel}</span>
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
                <span class="tag">${escapeHtml(p.code || p.badge1 || (currentLang === 'en' ? 'R&D PROJECT' : 'AR-GE PROJESİ'))}</span>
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
    renderDeviceComparator(projects);
  }

  document.querySelectorAll('#projectFilters .proj-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeProjectCategory = btn.dataset.cat || 'all';
      document.querySelectorAll('#projectFilters .proj-filter-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (latestProjects.length) renderProjects(latestProjects);
    });
  });

  function renderPress(pressItems) {
    const grid = document.getElementById('pressGrid');
    if (!grid || !Array.isArray(pressItems) || pressItems.length === 0) return;

    latestPress = pressItems;
    grid.innerHTML = pressItems
      .map((raw) => {
        const item = currentLang === 'en' && enPressMap[raw.id] ? Object.assign({}, raw, enPressMap[raw.id]) : raw;
        return `
          <article class="press-card reveal visible">
            <span class="press-source">${escapeHtml(item.source)}</span>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.summary)}</p>
            <span class="press-tag">${escapeHtml(item.tag)}</span>
          </article>
        `;
      })
      .join('');
  }

  function renderTimeline(items, profile) {
    const list = document.getElementById('timelineList');
    if (!list || !Array.isArray(items) || items.length === 0) return;

    const sourceItems = currentLang === 'en' ? enTimelineList : items;
    list.innerHTML = sourceItems
      .map((item) => {
        let labelDate = item.date;
        let descText = item.desc;
        if (item.isStart) {
          if (currentLang === 'en') {
            labelDate = profile && profile.assuvaStartYear ? `${profile.assuvaStartYear} — Present` : 'Assuva Start Date';
            descText =
              profile && profile.assuvaStartYear
                ? `Active R&D engineer in unmanned land, maritime, and aerial defense systems in Avanos, Nevşehir since ${profile.assuvaStartYear}.`
                : item.desc;
          } else {
            labelDate = profile && profile.assuvaStartYear ? `${profile.assuvaStartYear} — Günümüz` : 'Assuva Görev Başlangıcı';
            descText =
              profile && profile.assuvaStartYear
                ? `${profile.assuvaStartYear} yılından bu yana Avanos, Nevşehir tesislerinde insansız kara, deniz ve hava savunma sistemleri AR-GE ekibinde aktif görev.`
                : item.desc;
          }
        }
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
      latestProjects = Array.isArray(data.projects) ? data.projects : [];
      latestPress = Array.isArray(data.press) ? data.press : [];
      applyProfile(data.profile);
      renderProjects(latestProjects);
      renderPress(latestPress);
      renderTimeline(latestTimeline, data.profile);
      renderBlockedDatesNotice();
      applyLanguage(currentLang);
      snapToTop(false);
    })
    .catch(() => {
      bindLightboxImages();
      applyLanguage(currentLang);
      snapToTop(false);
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

  const VALID_TR_GSM_PREFIXES = new Set([
    '501', '505', '506', '507', '516',
    '530', '531', '532', '533', '534', '535', '536', '537', '538', '539',
    '540', '541', '542', '543', '544', '545', '546', '547', '548', '549',
    '551', '552', '553', '554', '555', '559', '561'
  ]);

  const FAKE_NAME_WORDS = new Set([
    'test', 'deneme', 'asdf', 'asdfg', 'qwer', 'qwert', 'zxcv', 'sahte', 'fake', 'isim', 'soyisim', 'salla', 'null', 'none', 'spam'
  ]);

  const DISPOSABLE_EMAIL_DOMAINS = new Set([
    'tempmail.com', 'temp-mail.org', 'temp-mail.io', 'yopmail.com', 'yopmail.fr', 'yopmail.net',
    'guerrillamail.com', 'guerrillamail.org', 'guerrillamail.net', 'sharklasers.com',
    'mailinator.com', '10minutemail.com', '10minutemail.net', 'trashmail.com', 'throwawaymail.com',
    'fakeinbox.com', 'dispostable.com', 'getnada.com', 'mohmal.com', 'maildrop.cc',
    'mintemail.com', 'mytemp.email', 'emailondeck.com', 'tempinbox.com', 'discard.email',
    'example.com', 'example.org', 'test.com', 'fake.com', 'sahte.com', 'asdf.com', 'mail.test'
  ]);

  const TYPO_EMAIL_DOMAINS = new Set([
    'gmial.com', 'gmal.com', 'gamil.com', 'gnail.com', 'gmaill.com', 'gmail.co', 'gmail.con', 'gmail.cm',
    'hotmial.com', 'hotmal.com', 'hotmaill.com', 'outlok.com', 'outllok.com', 'yaho.com', 'yhoo.com'
  ]);

  function validateFullName(name, isEn) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length < 2) {
      return isEn
        ? 'Please enter both your first name and last name.'
        : 'Lütfen hem adınızı hem soyadınızı aralarında boşluk bırakarak girin.';
    }
    for (const w of parts) {
      if (w.length < 2) {
        return isEn
          ? 'Both first name and last name must be at least 2 letters.'
          : 'Ad ve soyad en az 2’şer harften oluşmalıdır.';
      }
      const lower = w.toLocaleLowerCase('tr-TR');
      if (/(.)\1{3,}/.test(lower) || FAKE_NAME_WORDS.has(lower)) {
        return isEn
          ? 'Please enter your real first and last name.'
          : 'Lütfen geçerli ve gerçek bir Ad Soyad girin.';
      }
    }
    return null;
  }

  function isValidTrMobile(val) {
    return /^\+90 5\d{2} \d{3} \d{2} \d{2}$/.test(String(val || '').trim());
  }

  function validateTrMobileStrict(val, isEn) {
    if (!isValidTrMobile(val)) {
      return isEn
        ? 'Please enter a complete Turkish mobile number starting with +90 5 (e.g. +90 554 126 44 23).'
        : 'Lütfen +90 5 ile başlayan eksiksiz bir Türkiye cep numarası girin (Örn: +90 554 126 44 23).';
    }
    const mob10 = String(val).replace(/\D+/g, '').slice(-10); // 5XXXXXXXXX
    const prefix = mob10.slice(0, 3);
    const sub7 = mob10.slice(3);
    if (!VALID_TR_GSM_PREFIXES.has(prefix)) {
      return isEn
        ? 'Invalid Turkish GSM operator code. Please enter a real mobile number.'
        : 'Geçersiz operatör kodu. Lütfen gerçek bir Türkiye cep numarası girin.';
    }
    const fakeSeqs = ['1234567', '0123456', '2345678', '3456789', '7654321', '9876543', '8765432', '6543210', '1112223', '1231231'];
    if (/(\d)\1{4,}/.test(sub7) || new Set(mob10.split('')).size < 3 || fakeSeqs.includes(sub7)) {
      return isEn
        ? 'Fake or placeholder phone numbers are not accepted. Please enter a real number.'
        : 'Sahte veya deneme telefon numaraları kabul edilmez. Lütfen gerçek cep numaranızı girin.';
    }
    return null;
  }

  function validateEmailStrict(rawEmail, isEn) {
    const email = String(rawEmail || '').trim().toLowerCase();
    if (!email) return null; // Optional field
    if (!/^[a-z0-9._%+-]{3,64}@[a-z0-9.-]+\.[a-z]{2,12}$/.test(email) || email.includes('..')) {
      return isEn
        ? 'Please enter a valid email address.'
        : 'Lütfen geçerli bir e-posta adresi girin.';
    }
    const [local, domain] = email.split('@');
    if (TYPO_EMAIL_DOMAINS.has(domain)) {
      return isEn
        ? 'Email domain looks misspelled (e.g. gmail.com). Please check.'
        : 'E-posta uzantısı hatalı yazılmış görünüyor (örn: gmail.com). Lütfen kontrol edin.';
    }
    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
      return isEn
        ? 'Temporary or fake email addresses are not accepted.'
        : 'Geçici veya sahte e-posta adresleri kabul edilmez.';
    }
    const cleanLocal = local.replace(/\./g, '');
    const fakeLocalPrefixes = ['test', 'deneme', 'asdf', 'qwer', 'zxcv', 'sahte', 'fake', 'abcde', '12345', '00000', '11111', 'xxxxx', 'aaaaa', 'salla', 'spam'];
    if (domain === 'gmail.com') {
      if (cleanLocal.length < 6 || /^\d+$/.test(cleanLocal)) {
        return isEn
          ? 'This Gmail address is invalid (Gmail requires at least 6 characters and cannot be numbers only).'
          : 'Bu Gmail adresi geçersiz (Gmail en az 6 karakter olmalı ve sadece rakamdan oluşamaz).';
      }
    }
    if (/(.)\1{4,}/.test(cleanLocal) || fakeLocalPrefixes.some((p) => cleanLocal === p || cleanLocal.startsWith(p) && cleanLocal.length <= p.length + 3)) {
      return isEn
        ? 'Fake or placeholder email addresses are not accepted.'
        : 'Sahte veya deneme e-posta adresleri kabul edilmez. Lütfen gerçek e-posta adresinizi girin.';
    }
    return null;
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
      const isEn = currentLang === 'en';
      apptDateInput.setAttribute('min', minDate);
      if (apptDateInput.value && apptDateInput.value < minDate) {
        apptDateInput.value = minDate;
        if (formFeedback) {
          formFeedback.textContent = isEn
            ? 'Past dates cannot be selected; adjusted to today.'
            : 'Geçmiş bir tarih seçilemez; tarih bugüne ayarlandı.';
          formFeedback.classList.add('error');
        }
        return;
      }
      const blocked = blockedDates.find((b) => b.date === apptDateInput.value);
      if (blocked) {
        apptDateInput.value = '';
        if (formFeedback) {
          formFeedback.textContent = isEn
            ? `Selected date is unavailable${blocked.note ? ` (${blocked.note})` : ''}. Please choose another day.`
            : `Seçilen tarih müsait değil${blocked.note ? ` (${blocked.note})` : ''}. Lütfen başka bir gün seçin.`;
          formFeedback.classList.add('error');
        }
      }
    });
  }

  function collectAppointmentData(channel) {
    const isEn = currentLang === 'en';
    if (currentProfile.acceptingAppointments === false) {
      formFeedback.textContent = isEn
        ? 'Appointments are currently closed (Unavailable). Please try again later.'
        : 'Şu an müsait olunmadığı için randevu alımı kapalıdır. Lütfen daha sonra tekrar deneyin.';
      formFeedback.classList.add('error');
      return null;
    }
    const name = capitalizeTurkishWords(document.getElementById('senderName').value).replace(/\s+/g, ' ').trim();
    const contact = formatTrMobile(document.getElementById('senderContact').value);
    const email = (document.getElementById('senderEmail')?.value || '').trim().toLowerCase();
    const topic = document.getElementById('senderTopic').value;
    const dateVal = document.getElementById('apptDate').value;
    const timeVal = document.getElementById('apptTime').value;
    const message = document.getElementById('senderMessage').value.trim();

    const nameErr = validateFullName(name, isEn);
    if (nameErr) {
      formFeedback.textContent = nameErr;
      formFeedback.classList.add('error');
      return null;
    }

    const phoneErr = validateTrMobileStrict(contact, isEn);
    if (phoneErr) {
      formFeedback.textContent = phoneErr;
      formFeedback.classList.add('error');
      return null;
    }

    const emailErr = validateEmailStrict(email, isEn);
    if (emailErr) {
      formFeedback.textContent = emailErr;
      formFeedback.classList.add('error');
      return null;
    }

    if (!message || message.length < 4) {
      formFeedback.textContent = isEn
        ? 'Please fill in the message field.'
        : 'Lütfen mesaj alanını doldurun.';
      formFeedback.classList.add('error');
      return null;
    }

    const todayISO = getTodayLocalISO();
    if (dateVal && dateVal < todayISO) {
      formFeedback.textContent = isEn
        ? 'Past dates cannot be selected. Please choose today or a future date.'
        : 'Geçmiş bir tarih seçilemez. Lütfen bugün veya ileri bir tarih seçin.';
      formFeedback.classList.add('error');
      return null;
    }

    const blockedHit = dateVal && blockedDates.find((b) => b.date === dateVal);
    if (blockedHit) {
      formFeedback.textContent = isEn
        ? `Selected date is unavailable${blockedHit.note ? ` (${blockedHit.note})` : ''}. Please choose another day.`
        : `Seçilen tarih kapalı${blockedHit.note ? ` (${blockedHit.note})` : ''}. Lütfen başka bir gün seçin.`;
      formFeedback.classList.add('error');
      return null;
    }

    const formattedDate = dateVal ? dateVal.split('-').reverse().join('.') : 'Belirtilmedi';
    const text = [
      `Merhaba ${currentProfile.name || 'Emre Bey'}, web siteniz üzerinden randevu / iletişim talebi gönderiyorum.`,
      '',
      `• Ad Soyad: ${name}`,
      `• İletişim: ${contact}`,
      email ? `• E-posta: ${email}` : null,
      `• Konu: ${topic}`,
      `• Tercih Edilen Tarih: ${formattedDate}`,
      `• Saat Aralığı: ${timeVal}`,
      `• Mesaj: ${message}`
    ]
      .filter((line) => line !== null)
      .join('\n');

    const hpWebsite = (document.getElementById('hpWebsite')?.value || '').trim();
    return {
      payload: { name, contact, email, topic, date: formattedDate, time: timeVal, message, channel, website: hpWebsite },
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
      const err = new Error(
        json.error || (currentLang === 'en' ? 'Appointment could not be saved.' : 'Randevu sunucuya kaydedilemedi.')
      );
      err.isServerValidation = true;
      throw err;
    }
    return json.appointment;
  }

  if (contactForm && formFeedback) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = collectAppointmentData('WhatsApp');
      if (!data) return;

      const isEn = currentLang === 'en';
      let savedOnServer = true;
      try {
        await saveAppointmentToServer(data.payload);
      } catch (err) {
        if (err && err.isServerValidation) {
          formFeedback.textContent = err.message;
          formFeedback.classList.add('error');
          return;
        }
        savedOnServer = false;
      }

      const phoneRaw = currentProfile.phoneRaw || '905541264423';
      const waUrl = `https://wa.me/${phoneRaw}?text=${encodeURIComponent(data.text)}`;
      formFeedback.classList.remove('error');
      formFeedback.textContent = savedOnServer
        ? isEn
          ? `✓ Appointment request saved! Opening WhatsApp for ${currentProfile.phoneDisplay}...`
          : `✓ Randevu talebiniz kaydedildi! WhatsApp ekranı ${currentProfile.phoneDisplay} için açılıyor...`
        : isEn
          ? `✓ Opening WhatsApp directly for ${currentProfile.phoneDisplay}...`
          : `✓ WhatsApp ekranı doğrudan ${currentProfile.phoneDisplay} için açılıyor...`;

      const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!win) window.location.href = waUrl;
      contactForm.reset();
      if (senderContactInput) senderContactInput.value = '+90 5';
    });
  }

  if (webSendBtn && formFeedback) {
    webSendBtn.addEventListener('click', async () => {
      const data = collectAppointmentData('Web Formu');
      if (!data) return;

      const isEn = currentLang === 'en';
      webSendBtn.disabled = true;
      try {
        const saved = await saveAppointmentToServer(data.payload);
        formFeedback.classList.remove('error');
        formFeedback.textContent = isEn
          ? `✓ Your appointment request has been received! (Ref: ${saved.id})`
          : `✓ Randevu talebiniz başarıyla alındı! (Kayıt No: ${saved.id})`;
        contactForm.reset();
        if (senderContactInput) senderContactInput.value = '+90 5';
      } catch (err) {
        formFeedback.textContent =
          err && err.isServerValidation
            ? err.message
            : isEn
              ? 'Server is currently unreachable. Please send your appointment via WhatsApp or SMS.'
              : 'Sunucuya şu an ulaşılamıyor. Randevunuzu WhatsApp veya SMS butonundan doğrudan gönderebilirsiniz.';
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

      const isEn = currentLang === 'en';
      let savedOnServer = true;
      try {
        await saveAppointmentToServer(data.payload);
      } catch (err) {
        if (err && err.isServerValidation) {
          formFeedback.textContent = err.message;
          formFeedback.classList.add('error');
          return;
        }
        savedOnServer = false;
      }

      const phoneRaw = currentProfile.phoneRaw || '905541264423';
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const sep = isIOS ? '&' : '?';
      const smsUrl = `sms:+${phoneRaw}${sep}body=${encodeURIComponent(data.text)}`;

      formFeedback.classList.remove('error');
      formFeedback.textContent = savedOnServer
        ? isEn
          ? `✓ Appointment request saved! Opening SMS for ${currentProfile.phoneDisplay}...`
          : `✓ Randevu talebiniz kaydedildi! SMS uygulaması ${currentProfile.phoneDisplay} için açılıyor...`
        : isEn
          ? `✓ Opening SMS directly for ${currentProfile.phoneDisplay}...`
          : `✓ SMS uygulaması doğrudan ${currentProfile.phoneDisplay} için açılıyor...`;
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

  /* ---------- TR / EN Language Switcher (100% Complete Coverage) ---------- */
  const i18nDict = {
    tr: {
      brand_sub: 'EE. MÜH. // ROBOTİK',
      solo_date: 'KASIM 2026',
      solo_eyebrow: 'EMRE ÖZKUL // ASSUVA SAVUNMA SANAYİ',
      pill_role: 'Elektrik-Elektronik Mühendisi',
      pill_org: 'Assuva Robotik Teknolojiler',
      pill_loc: 'Avanos, Nevşehir',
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
      sim_title: 'SYS // OTONOM TARAMA SİMÜLASYONU',
      sim_m1: 'LiDAR 3B',
      sim_m2: 'Sensör',
      sim_m3: 'İDA Rota',
      sim_click: 'TIKLA: HEDEF PİNG',
      sim_pts_k: 'NOKTA BULUTU',
      sim_rng_k: 'MENZİL',
      sim_lnk_k: 'BAĞLANTI',
      sim_lnk_v: 'TELEMETRİ AKTİF',
      dos_org: 'KURUM',
      dos_start: 'ASSUVA BAŞLANGIÇ',
      dos_edu: 'EĞİTİM',
      dos_bdate: 'DOĞUM TARİHİ',
      dos_bplace: 'DOĞUM YERİ',
      dos_loc: 'KONUM',
      dos_focus: 'UZMANLIK',
      dos_focus_v: 'Robotik, Gömülü Yazılım, AI',
      sec_about_idx: '01 // PROFİL',
      sec_about_title: 'Mühendislik Yaklaşımı',
      sec_tl_idx: 'ZAMAN ÇİZELGESİ // BASINA YANSIYAN KİLOMETRE TAŞLARI',
      sec_tl_title: 'Kariyer & Proje Geçmişi',
      sec_proj_idx: '02 // CİHAZLAR & PROJE VİTRİNİ',
      sec_proj_title: 'Geliştirilen Cihazlar & Savunma Projeleri',
      sec_proj_sub: 'Gerçek saha fotoğrafları, çıkış tarihleri ve teknik özellikleriyle yerli savunma ve robotik sistemler.',
      sec_skill_idx: '03 // YETKİNLİKLER',
      sec_skill_title: 'Teknik Uzmanlık Alanları',
      sk_1_t: 'Elektrik-Elektronik & Donanım',
      sk_1_p: 'Zorlu saha koşullarına dayanıklı elektronik alt sistem tasarımı, güç dağıtım mimarisi, sensör kartı entegrasyonu ve sistem seviyesi doğrulama testleri.',
      sk_1_c1: 'Güç Elektroniği',
      sk_1_c2: 'Sensör Entegrasyonu',
      sk_1_c3: 'Haberleşme',
      sk_1_c4: 'Saha Testi',
      sk_2_t: 'Gömülü Yazılım & Kontrol',
      sk_2_p: 'Mikrodenetleyici ve gömülü işlemci tabanlı gerçek zamanlı kontrol döngüleri, uzaktan komuta-kontrol protokolleri ve kesintisiz telemetri akışı.',
      sk_2_c1: 'Gömülü C / C++',
      sk_2_c2: 'Gerçek Zamanlı Kontrol',
      sk_2_c3: 'Telemetri',
      sk_2_c4: 'Otonom Görev',
      sk_3_t: 'Algılama & 3B Haritalandırma',
      sk_3_p: 'LiDAR, radar ve çevresel gaz sensörlerinden gelen verilerin birleştirilmesi, kapalı alan (mağara/tünel) haritalama ve gerçek zamanlı durum farkındalığı.',
      sk_3_c1: 'LiDAR SLAM',
      sk_3_c2: 'Radar Sensörleri',
      sk_3_c3: 'Gaz Algılama',
      sk_3_c4: 'Sensör Füzyonu',
      sk_4_t: 'Yapay Zeka & Görüntü İşleme',
      sk_4_p: 'Python ekosistemi üzerinde görüntü işleme, nesne/tehlike tespiti, otonom karar destek sistemleri ve teknik bilgi aktarımı / mentorluk çalışmaları.',
      sk_4_c1: 'Python',
      sk_4_c2: 'Görüntü İşleme',
      sk_4_c3: 'Yapay Zeka',
      sk_4_c4: 'Teknik Mentorluk',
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
      contact_intro: 'Savunma teknolojileri, robotik projeler, teknik iş birlikleri, özel ders/danışmanlık veya seminer davetleri için doğrudan randevu oluşturabilir ya da hızlıca mesaj atabilirsiniz.',
      c_phone_lbl: 'TELEFON & WHATSAPP',
      c_wa_btn: 'WhatsApp’tan Yaz →',
      c_org_lbl: 'KURUM',
      c_loc_lbl: 'ADRES',
      c_soc_lbl: 'E-POSTA / BAĞLANTILAR',
      c_soc_empty: 'Yakında eklenecek',
      c_fast_note: '<strong>Hızlı Bildirim:</strong> Form gönderildiğinde randevu bilgileri otomatik olarak düzenlenip <strong>{PHONE}</strong> numarasına hazır mesaj şeklinde açılır.',
      lbl_name: 'Ad Soyad *',
      hint_letters: '(Ad ve soyad ayrı, sadece harf)',
      lbl_phone: 'Telefon Numarası *',
      lbl_email: 'E-posta',
      hint_opt: '(Opsiyonel)',
      lbl_topic: 'Randevu / İletişim Konusu',
      lbl_date: 'Tercih Edilen Tarih',
      hint_date: '(Bugün ve sonrası)',
      lbl_time: 'Saat Aralığı',
      lbl_msg: 'Not / Mesajınız *',
      btn_wa_send: 'WhatsApp ile Randevu Gönder',
      btn_web_send: 'Doğrudan Site Üzerinden Gönder',
      footer_role: 'Elektrik-Elektronik Mühendisi · Avanos, Nevşehir',
      back_top: 'Yukarı ↑',
      modal_source: 'Kaynak: Açık kaynaklı basın ve proje bültenleri',
      qr_code_badge: 'DİJİTAL KARTVİZİT // QR',
      qr_hint: 'Kamerayla okutarak siteye veya iletişim bilgilerine anında ulaşabilirsiniz.',
      btn_vcf: 'Rehbere Kaydet (.vcf)',
      btn_close: 'Kapat',
      flt_all: 'Tümü',
      flt_land: 'İnsansız Kara',
      flt_sea: 'İnsansız Deniz',
      flt_air: 'Anti-Drone / RF',
      flt_sub: 'Yeraltı Görüntüleme',
      flt_matrix: 'Cihaz Karşılaştır ↓',
      mat_idx: 'CİHAZ KARŞILAŞTIRMA // EN FAZLA 3 SİSTEM',
      mat_title: 'Cihazları Yan Yana Karşılaştır',
      mat_sub: 'Aşağıdan karşılaştırmak istediğiniz cihazları seçin (aynı anda en fazla 3 cihaz seçebilirsiniz).',
      cmp_clear: 'Seçimi Temizle',
      proc_idx: 'AR-GE METODOLOJİSİ // KONSEPTTEN SAHAYA',
      proc_title: '4 Aşamalı Savunma Mühendisliği Süreci',
      proc_1_t: 'Donanım & Sensör Mimarisi',
      proc_1_p: 'Görev profiline uygun güç dağıtımı, LiDAR/radar/gaz sensör seçimi ve zorlu çevre koşullarına dayanıklı kart entegrasyonu.',
      proc_2_t: 'Gömülü Yazılım & Otonomi',
      proc_2_p: 'Tamamen yerli gerçek zamanlı kontrol algoritmaları, güvenli telemetri protokolleri ve yapay zeka destekli görüntü/veri işleme.',
      proc_3_t: 'Zorlu Arazi & Saha Testleri',
      proc_3_p: 'Kapadokya arazi parkurları ve Kızılırmak su testlerinde dayanıklılık, menzil, akustik iz ve kesintisiz görev süresi doğrulaması.',
      proc_4_t: 'Operasyonel Teslimat',
      proc_4_p: 'Modüler bakım yapısı, operatör arayüzü optimizasyonu ve güvenlik güçlerinin sahada hızla devreye alabileceği kararlı sistem teslimi.',
      faq_idx: 'SIKÇA SORULAN SORULAR',
      faq_title: 'Görüşme, Eğitim & İş Birliği Hakkında',
      faq_1_q: 'Teknik iş birliği veya AR-GE görüşmesi için nasıl randevu alabilirim?',
      faq_1_a: 'Aşağıdaki randevu formundan konu, tarih ve saat aralığını seçerek doğrudan site üzerinden, WhatsApp veya SMS kanalıyla talep oluşturabilirsiniz.',
      faq_2_q: 'Üniversite semineri veya okul etkinliği daveti iletebilir miyiz?',
      faq_2_a: 'Evet. Yerli savunma teknolojileri, robotik ve gömülü sistemler konulu öğrenci buluşmaları için formda “Seminer / Etkinlik Daveti” seçeneğini işaretleyerek tarih paylaşabilirsiniz.',
      faq_3_q: 'Özel ders ve proje mentorluğu hangi konularda veriliyor?',
      faq_3_a: 'Python, yapay zeka, görüntü işleme, gömülü yazılım/mikrodenetleyiciler, sensör entegrasyonu ve bitirme/yarışma projesi mimarisi üzerine uygulamalı destek sağlanır.',
      faq_4_q: 'Randevu oluşturduktan sonra süreç nasıl işliyor?',
      faq_4_a: 'Talebiniz anında kayıt altına alınır ve müsaitlik durumuna göre bıraktığınız telefon numarası üzerinden WhatsApp veya arama ile size geri dönüş yapılır.',
      float_cta: 'Hızlı Randevu',
      closed_title: 'Şu An Müsait Değil — Randevu Alımı Kapalı',
      closed_desc: 'Emre Özkul şu an yoğunluk veya saha çalışması nedeniyle yeni randevu kabul etmemektedir. Müsait olduğunda randevu formu tekrar açılacaktır.'
    },
    en: {
      brand_sub: 'EE. ENG. // ROBOTICS',
      solo_date: 'NOVEMBER 2026',
      solo_eyebrow: 'EMRE ÖZKUL // ASSUVA DEFENSE INDUSTRY',
      pill_role: 'Electrical & Electronics Engineer',
      pill_org: 'Assuva Robotics Technologies',
      pill_loc: 'Avanos, Nevşehir · Türkiye',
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
      sim_title: 'SYS // AUTONOMOUS SCAN SIMULATION',
      sim_m1: 'LiDAR 3D',
      sim_m2: 'Sensor',
      sim_m3: 'USV Route',
      sim_click: 'CLICK: TARGET PING',
      sim_pts_k: 'POINT CLOUD',
      sim_rng_k: 'RANGE',
      sim_lnk_k: 'LINK',
      sim_lnk_v: 'TELEMETRY ACTIVE',
      dos_org: 'ORGANIZATION',
      dos_start: 'ASSUVA SINCE',
      dos_edu: 'EDUCATION',
      dos_bdate: 'BIRTH DATE',
      dos_bplace: 'BIRTHPLACE',
      dos_loc: 'LOCATION',
      dos_focus: 'SPECIALTY',
      dos_focus_v: 'Robotics, Embedded SW, AI',
      sec_about_idx: '01 // PROFILE',
      sec_about_title: 'Engineering Approach',
      sec_tl_idx: 'TIMELINE // PUBLIC MILESTONES',
      sec_tl_title: 'Career & Project History',
      sec_proj_idx: '02 // SYSTEMS & HARDWARE SHOWCASE',
      sec_proj_title: 'Developed Defense & Robotics Systems',
      sec_proj_sub: 'Indigenous defense and robotics platforms with real field photographs, release dates, and technical specifications.',
      sec_skill_idx: '03 // CAPABILITIES',
      sec_skill_title: 'Technical Expertise',
      sk_1_t: 'Electrical-Electronics & Hardware',
      sk_1_p: 'Field-rugged electronic subsystem design, power distribution architecture, sensor board integration, and system-level validation testing.',
      sk_1_c1: 'Power Electronics',
      sk_1_c2: 'Sensor Integration',
      sk_1_c3: 'Communications',
      sk_1_c4: 'Field Testing',
      sk_2_t: 'Embedded Software & Control',
      sk_2_p: 'Microcontroller and embedded processor real-time control loops, remote command-and-control protocols, and continuous telemetry streaming.',
      sk_2_c1: 'Embedded C / C++',
      sk_2_c2: 'Real-Time Control',
      sk_2_c3: 'Telemetry',
      sk_2_c4: 'Autonomous Missions',
      sk_3_t: 'Sensing & 3D Mapping',
      sk_3_p: 'Fusion of LiDAR, radar, and environmental gas sensors for confined-space (cave/tunnel) 3D mapping and real-time situational awareness.',
      sk_3_c1: 'LiDAR SLAM',
      sk_3_c2: 'Radar Sensors',
      sk_3_c3: 'Gas Detection',
      sk_3_c4: 'Sensor Fusion',
      sk_4_t: 'AI & Computer Vision',
      sk_4_p: 'Python-based computer vision, object and hazard detection, autonomous decision support systems, and technical mentoring.',
      sk_4_c1: 'Python',
      sk_4_c2: 'Computer Vision',
      sk_4_c3: 'Artificial Intelligence',
      sk_4_c4: 'Technical Mentoring',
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
      sec_contact_sub: 'Submitting the form saves your request and routes it directly to {PHONE} via WhatsApp or SMS.',
      contact_intro: 'Schedule an appointment or send a direct message for defense technology projects, robotics R&D collaborations, technical training, or seminar invitations.',
      c_phone_lbl: 'PHONE & WHATSAPP',
      c_wa_btn: 'Message on WhatsApp →',
      c_org_lbl: 'ORGANIZATION',
      c_loc_lbl: 'ADDRESS',
      c_soc_lbl: 'EMAIL / LINKS',
      c_soc_empty: 'Coming soon',
      c_fast_note: '<strong>Instant Routing:</strong> Once submitted, your appointment details are automatically formatted and opened as a ready-to-send message to <strong>{PHONE}</strong>.',
      lbl_name: 'Full Name *',
      hint_letters: '(First & last name, letters only)',
      lbl_phone: 'Phone Number *',
      lbl_email: 'Email',
      hint_opt: '(Optional)',
      lbl_topic: 'Appointment / Inquiry Topic',
      lbl_date: 'Preferred Date',
      hint_date: '(Today or later)',
      lbl_time: 'Time Window',
      lbl_msg: 'Message / Notes *',
      btn_wa_send: 'Send Appointment via WhatsApp',
      btn_web_send: 'Submit Directly on Site',
      footer_role: 'Electrical & Electronics Engineer · Avanos, Nevşehir',
      back_top: 'Top ↑',
      modal_source: 'Source: Public press releases & technical bulletins',
      qr_code_badge: 'DIGITAL BUSINESS CARD // QR',
      qr_hint: 'Scan with any phone camera to open the portfolio or direct WhatsApp contact.',
      btn_vcf: 'Save Contact (.vcf)',
      btn_close: 'Close',
      flt_all: 'All Systems',
      flt_land: 'Unmanned Land',
      flt_sea: 'Unmanned Sea',
      flt_air: 'Counter-Drone / RF',
      flt_sub: 'Subsurface Imaging',
      flt_matrix: 'Compare Devices ↓',
      mat_idx: 'DEVICE COMPARATOR // UP TO 3 SYSTEMS',
      mat_title: 'Compare Devices Side by Side',
      mat_sub: 'Select the devices you want to compare below (up to 3 devices at the same time).',
      cmp_clear: 'Clear Selection',
      proc_idx: 'R&D METHODOLOGY // CONCEPT TO FIELD',
      proc_title: '4-Stage Defense Engineering Workflow',
      proc_1_t: 'Hardware & Sensor Architecture',
      proc_1_p: 'Mission-specific power distribution, LiDAR/radar/gas sensor selection, and ruggedized board integration for harsh environments.',
      proc_2_t: 'Embedded Software & Autonomy',
      proc_2_p: '100% indigenous real-time control loops, secure telemetry protocols, and AI-assisted vision and sensor fusion pipelines.',
      proc_3_t: 'Rugged Field & Terrain Trials',
      proc_3_p: 'Endurance, range, acoustic-signature, and continuous-mission validation across Cappadocia terrain and Kızılırmak water trials.',
      proc_4_t: 'Operational Delivery',
      proc_4_p: 'Modular maintainability, operator interface optimization, and reliable field-ready deployment for security forces.',
      faq_idx: 'FREQUENTLY ASKED QUESTIONS',
      faq_title: 'About Meetings, Training & Collaboration',
      faq_1_q: 'How can I schedule a technical collaboration or R&D meeting?',
      faq_1_a: 'Choose your topic, preferred date, and time window in the booking form below to submit directly on the site or via WhatsApp/SMS.',
      faq_2_q: 'Can we invite Emre Özkul for a university seminar or school event?',
      faq_2_a: 'Yes. For student talks on indigenous defense technologies, robotics, and embedded systems, select “Seminar / Event Invitation” in the form with your proposed date.',
      faq_3_q: 'Which subjects are covered in private lessons and mentoring?',
      faq_3_a: 'Hands-on support in Python, AI, computer vision, embedded C/C++ microcontrollers, sensor integration, and capstone or competition robotics projects.',
      faq_4_q: 'What happens after I submit an appointment request?',
      faq_4_a: 'Your request is logged immediately and you will receive a confirmation or follow-up on your phone via WhatsApp or call based on availability.',
      float_cta: 'Quick Booking',
      closed_title: 'Currently Unavailable — Bookings Paused',
      closed_desc: 'Emre Özkul is currently unavailable for new appointments due to field work or schedule capacity. The booking form will reopen once available.'
    }
  };

  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'tr';
    localStorage.setItem('emre_site_lang', currentLang);
    document.documentElement.lang = currentLang;
    document.title =
      currentLang === 'en'
        ? 'Emre Özkul — Electrical & Electronics Engineer | Defense & Robotics'
        : 'Emre Özkul — Elektrik-Elektronik Mühendisi | Savunma & Robotik';

    document.querySelectorAll('.lang-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === currentLang);
    });

    const isEn = currentLang === 'en';
    const ph = escapeHtml(currentProfile.phoneDisplay || '+90 554 126 44 23');
    const dict = i18nDict[currentLang];

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!dict[key]) return;
      if (key === 'sec_contact_sub') {
        el.innerHTML = dict[key].replace('{PHONE}', `<strong id="contactSubPhone">${ph}</strong>`);
      } else if (key === 'c_fast_note') {
        el.innerHTML = dict[key].replace('{PHONE}', ph);
      } else if (key === 'c_soc_empty') {
        if (!currentProfile.email && !currentProfile.linkedin && !currentProfile.github) {
          el.textContent = dict[key];
        }
      } else {
        el.textContent = dict[key];
      }
    });

    // Dynamic Hero & Profile texts
    setText(
      'heroCoverCaption',
      isEn
        ? 'Emre Özkul · Electrical & Electronics Engineer — Assuva Defense Industry (Cappadocia, Nov 2026)'
        : currentProfile.coverCaption || 'Emre Özkul · Elektrik-Elektronik Mühendisi — Assuva Savunma Sanayi (Kapadokya, Kasım 2026)'
    );
    setText(
      'heroEyebrow',
      isEn
        ? 'ASSUVA AEROSPACE & DEFENSE INDUSTRY · AVANOS, NEVŞEHİR'
        : `${(currentProfile.company || 'Assuva Uzay ve Havacılık Savunma Sanayi').toUpperCase()} · ${(currentProfile.location || 'Avanos, Nevşehir').split('/')[0].trim().toUpperCase()}`
    );
    setText('heroRole', isEn ? 'Electrical & Electronics Engineer' : currentProfile.role || 'Elektrik-Elektronik Mühendisi');
    setText('profileRole', isEn ? 'Electrical & Electronics Engineer' : currentProfile.role || 'Elektrik-Elektronik Mühendisi');
    if (isEn) {
      setText(
        'heroDesc',
        'R&D Electrical & Electronics Engineer developing unmanned ground and maritime vehicles, counter-drone RF systems, subsurface imaging devices, 3D LiDAR mapping, and indigenous embedded software.'
      );
      setText(
        'heroQuote',
        '“We work with the mindset that hundreds of robots should be sacrificed rather than a single soldier getting injured.”'
      );
      setText(
        'heroQuoteCite',
        '— Avanos Assuva Quadruped Robot Project, Anadolu Agency Interview (Nov 7, 2026)'
      );
      setText(
        'aboutLead',
        'Developing field-proven, fully indigenous engineering solutions that place human safety at the center of high-risk operations.'
      );
      setText(
        'aboutP1',
        'As an Electrical & Electronics Engineer at Assuva Aerospace & Defense Industry (Assuva Robotics Technologies) in Avanos, Nevşehir, I play an active role in R&D for unmanned ground vehicles, modular unmanned surface vessels, counter-drone systems, subsurface imaging devices, and defense electronics.'
      );
      setText(
        'aboutP2',
        'Alongside defense R&D, I share our indigenous engineering experience and defense technology projects with students and future engineers through university seminars and school events.'
      );
    } else {
      if (currentProfile.heroDesc) setText('heroDesc', currentProfile.heroDesc);
      if (currentProfile.quote) {
        setText('heroQuote', `“${currentProfile.quote.replace(/^[“"]|[”"]$/g, '')}”`);
      }
      if (currentProfile.quoteCite) {
        setText('heroQuoteCite', `— ${currentProfile.quoteCite.replace(/^—\s*/, '')}`);
      }
      if (currentProfile.aboutLead) setText('aboutLead', currentProfile.aboutLead);
      if (currentProfile.aboutP1) setText('aboutP1', currentProfile.aboutP1);
      if (currentProfile.aboutP2) setText('aboutP2', currentProfile.aboutP2);
    }

    setText('profileCompany', isEn ? 'Assuva Defense Industry' : currentProfile.companyShort || 'Assuva Savunma Sanayi');
    setText('contactCompany', isEn ? 'Assuva Aerospace & Defense Industry' : currentProfile.company || 'Assuva Uzay ve Havacılık Savunma Sanayi');
    setText('profileLocation', isEn ? 'Avanos, Nevşehir / Türkiye' : currentProfile.location || 'Avanos, Nevşehir / Türkiye');
    setText('contactLocation', isEn ? 'Avanos, Nevşehir / Türkiye' : currentProfile.location || 'Avanos, Nevşehir / Türkiye');

    const startEl = document.getElementById('profileAssuvaStart');
    if (startEl && !currentProfile.assuvaStartYear) {
      startEl.textContent = isEn ? '2025+ (Active)' : '2025+ (Aktif)';
    }
    const uniEl = document.getElementById('profileUniversity');
    if (uniEl && (!currentProfile.university || currentProfile.university.includes('eklenecek'))) {
      uniEl.textContent = isEn ? 'B.Sc. Electrical & Electronics Eng.' : currentProfile.university || 'Elektrik-Elektronik Mühendisliği';
    }
    const bdEl = document.getElementById('profileBirthDate');
    if (bdEl && !currentProfile.birthDate) bdEl.textContent = isEn ? 'Not specified' : 'Belirtilmedi';
    const bpEl = document.getElementById('profileBirthPlace');
    if (bpEl && !currentProfile.birthPlace) bpEl.textContent = isEn ? 'Not specified' : 'Belirtilmedi';

    // Form placeholders, select options, and SMS button
    const nameIn = document.getElementById('senderName');
    const msgIn = document.getElementById('senderMessage');
    if (nameIn) nameIn.placeholder = isEn ? 'Your Full Name' : 'Adınız Soyadınız';
    if (msgIn) msgIn.placeholder = isEn ? 'Briefly describe your appointment request or message...' : 'Randevu talebiniz veya kısaca mesajınız...';

    const topicSel = document.getElementById('senderTopic');
    if (topicSel && topicSel.options.length >= 4) {
      const labels = isEn
        ? ['Project / Technical Collaboration', 'Private Lessons / Technical Consulting', 'Seminar / Event Invitation', 'General Meeting / Appointment']
        : ['Proje / Teknik İş Birliği', 'Özel Ders / Teknik Danışmanlık', 'Seminer / Etkinlik Daveti', 'Genel Görüşme / Randevu'];
      labels.forEach((lbl, i) => { topicSel.options[i].text = lbl; });
    }
    const timeSel = document.getElementById('apptTime');
    if (timeSel && timeSel.options.length > 0) {
      timeSel.options[0].text = isEn ? 'Flexible / Any Time' : 'Esnek / Fark etmez';
    }
    const smsBtn = document.getElementById('smsSendBtn');
    if (smsBtn) {
      smsBtn.innerHTML = isEn
        ? `<span>Send via SMS (${ph})</span>`
        : `<span>SMS ile Gönder (${ph})</span>`;
    }

    // Re-render dynamic lists in selected language
    if (latestProjects.length) renderProjects(latestProjects);
    else renderDeviceComparator(defaultAllProjects);
    if (latestPress.length) renderPress(latestPress);
    if (latestTimeline.length) renderTimeline(latestTimeline, currentProfile);
    renderBlockedDatesNotice();
    renderAvailabilityBadge();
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
      const capEl = box.querySelector('.media-caption, figcaption');
      const cardTitle = box.closest('.project-card')?.querySelector('h3')?.textContent;
      galleryItems.push({
        src: img.getAttribute('src'),
        caption: cardTitle || (capEl && capEl.textContent) || img.alt || 'Emre Özkul'
      });
      box.onclick = () => openLightbox(idx);
    });
  }
  bindLightboxImages();

  /* ---------- Floating Quick CTA Visibility ---------- */
  const floatingCta = document.getElementById('floatingCta');
  if (floatingCta) {
    const toggleFloatingCta = () => {
      if (currentProfile.acceptingAppointments === false) {
        floatingCta.classList.remove('visible');
        return;
      }
      const contactEl = document.getElementById('iletisim');
      const contactTop = contactEl ? contactEl.getBoundingClientRect().top : 9999;
      const show = window.scrollY > 460 && contactTop > window.innerHeight * 0.65;
      floatingCta.classList.toggle('visible', show);
    };
    window.addEventListener('scroll', toggleFloatingCta, { passive: true });
    toggleFloatingCta();
  }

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
