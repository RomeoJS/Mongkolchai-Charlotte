(() => {
  'use strict';

  // Story frames metadata in exact chronological sequence: 2, 4, 5, [3, 6], 1
  const STORY_SCENES = [
    {
      src: 'assets/images/scene-1-saloon.jpg',
      title: 'บทที่ ๑ — ท่วงทำนองแรกพบในโรงเหล้าแห่งนครดารา',
      desc: 'วันแรกที่อพยพมายังนครดารา เขาได้พบกับหญิงสาวลึกลับผู้กำลังบรรเลงเปียโน เสียงของนางสะกดใจเขาจนตกหลุมรัก ทว่าความต่างของฐานะในวันนั้นกลับทำให้เขาต้องหยุดความคิดไว้เพียงในใจ'
    },
    {
      src: 'assets/images/scene-2-bench.jpg',
      title: 'บทที่ ๒ — “ฮายๆ” เสียงทักทายหน้าม้านั่ง',
      desc: 'หลังจากไม่ได้พบกันอีกเลย วันหนึ่งเสียงทักทายที่คุ้นเคยก็ปรากฏขึ้นตรงหน้า เขาเก็บอาการตื้นตันไว้ก่อนเอ่ยชวนนางมานั่งตรงที่ว่างอีกหนึ่งที่บนม้านั่ง และเริ่มทำความรู้จักกัน'
    },
    {
      src: 'assets/images/scene-3-cliff.jpg',
      title: 'บทที่ ๓ — กลิ่นหอมและเสียงร้องเหนือหน้าผานครดารา',
      desc: 'นางควบม้าพาเขามายังหน้าผาอันงดงาม เมื่อหลับตาลง เขากลับได้กลิ่นหอมและเสียงขับร้องของแม่นางในคืนนั้น ทำให้รู้ความจริงทันทีว่าหญิงสาวตรงหน้าคือคนเดียวกัน'
    },
    {
      src: 'assets/images/scene-4a-closeness-wide.jpg',
      title: 'บทที่ ๔ (มุมกว้าง) — คำถามริมสายน้ำและความใกล้ชิด',
      desc: 'วันถัดมาทั้งสองไปตกปลากัน นางถามเขาถึงแม่นางผู้นั้นว่าเหตุใดถึงได้กลับมาตกหลุมรักนางอีกครั้ง'
    },
    {
      src: 'assets/images/scene-4b-closeness-portrait.jpg',
      title: 'บทที่ ๔ (มุมใกล้) — อาการเขินอายที่ซ่อนไม่มิด',
      desc: 'ทุกครั้งที่เขาเอ่ยถึงแม่นางผู้นั้น หญิงสาวมักมีอาการเขินอายและเลิกลั่กจนเขาสังเกตเห็นได้อย่างชัดเจน'
    },
    {
      src: 'assets/images/scene-5-confession.jpg',
      title: 'บทที่ ๕ — คำกระซิบความจริงและคำสารภาพรัก',
      desc: 'ขณะส่งนางเข้านอนโดยไม่รู้ว่านางยังหลับไม่สนิท เขาโน้มตัวกระซิบข้างหู เผยความจริงว่ารู้มาตั้งแต่แรกและเอ่ยคำบอกรักก่อนเดินออกจากห้องไป'
    }
  ];

  /* -------------------------------------------------------------
     1. Reading Progress & Sticky Header & Active Chapter Tracking
     ------------------------------------------------------------- */
  const progressBar = document.getElementById('readingProgress');
  const siteHeader = document.getElementById('siteHeader');
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const navLinks = Array.from(document.querySelectorAll('.main-nav a'));
  const sections = ['hero', 'characters', 'chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5', 'chronicle-gallery']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateScrollState() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

    if (progressBar) {
      progressBar.style.width = `${ratio}%`;
    }

    if (siteHeader) {
      siteHeader.classList.toggle('scrolled', scrollTop > 48);
    }

    // Active section highlight
    let currentId = 'hero';
    const triggerY = scrollTop + window.innerHeight * 0.36;
    for (const sec of sections) {
      if (sec.offsetTop <= triggerY) {
        currentId = sec.id;
      }
    }

    railDots.forEach((dot) => {
      const target = dot.getAttribute('data-target');
      const isActive = target === currentId || (currentId === 'characters' && target === 'hero') || (currentId === 'chronicle-gallery' && target === 'chapter-5');
      dot.classList.toggle('active', isActive);
    });

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
    });
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });
  updateScrollState();

  /* -------------------------------------------------------------
     2. Scroll Reveal Observer
     ------------------------------------------------------------- */
  const revealNodes = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealNodes.forEach((el) => observer.observe(el));
  } else {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  /* -------------------------------------------------------------
     3. Diptych Layout Switcher (Chapter IV: Images 3 & 6)
     ------------------------------------------------------------- */
  const diptychGrid = document.getElementById('diptychGrid');
  const switchBtns = document.querySelectorAll('.switch-btn');

  switchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-layout');
      switchBtns.forEach((b) => b.classList.toggle('active', b === btn));
      if (diptychGrid) {
        diptychGrid.classList.toggle('stacked', mode === 'stacked');
      }
    });
  });

  /* -------------------------------------------------------------
     4. Cinema Lightbox Modal
     ------------------------------------------------------------- */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDesc = document.getElementById('lightboxDesc');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  let activeIndex = 0;

  function renderLightbox(index) {
    activeIndex = (index + STORY_SCENES.length) % STORY_SCENES.length;
    const scene = STORY_SCENES[activeIndex];
    lightboxImg.src = scene.src;
    lightboxImg.alt = scene.title;
    lightboxTitle.textContent = scene.title;
    lightboxDesc.textContent = scene.desc;
    lightboxCounter.textContent = `${activeIndex + 1} / ${STORY_SCENES.length}`;
  }

  function openLightbox(index) {
    renderLightbox(index);
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-lightbox-index]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-lightbox-index')) || 0;
      openLightbox(idx);
    });
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => renderLightbox(activeIndex - 1));
  lightboxNext?.addEventListener('click', () => renderLightbox(activeIndex + 1));
  document.querySelector('[data-close-lightbox]')?.addEventListener('click', closeLightbox);

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderLightbox(activeIndex - 1);
    if (e.key === 'ArrowRight') renderLightbox(activeIndex + 1);
  });

  /* -------------------------------------------------------------
     5. Ambient Floating Candlelight Embers Canvas
     ------------------------------------------------------------- */
  const canvas = document.getElementById('emberCanvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particleCount = Math.min(44, Math.floor(width / 32));
    const particles = Array.from({ length: particleCount }, () => createParticle(true));

    function createParticle(randomY) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 10,
        r: Math.random() * 1.8 + 0.6,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(Math.random() * 0.35 + 0.12),
        alpha: Math.random() * 0.45 + 0.15,
        phase: Math.random() * Math.PI * 2
      };
    }

    function resizeCanvas() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    window.addEventListener('resize', resizeCanvas, { passive: true });

    function drawEmbers() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.phase += 0.015;
        p.x += p.vx + Math.sin(p.phase) * 0.16;
        p.y += p.vy;

        if (p.y < -12 || p.x < -12 || p.x > width + 12) {
          Object.assign(p, createParticle(false));
        }

        const flicker = 0.65 + 0.35 * Math.sin(p.phase * 1.8);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232, 186, 118, ${(p.alpha * flicker).toFixed(3)})`;
        ctx.fill();
      }
      requestAnimationFrame(drawEmbers);
    }

    drawEmbers();
  }

  /* -------------------------------------------------------------
     6. Gentle Web Audio Saloon Felt-Piano Ambience
     ------------------------------------------------------------- */
  const audioToggle = document.getElementById('audioToggle');
  const heroAudioBtn = document.getElementById('heroAudioBtn');
  let audioCtx = null;
  let isPlaying = false;
  let loopTimer = null;

  // Melancholic Western-Romantic D minor progression (frequencies in Hz)
  const PROGRESSION = [
    [146.83, 220.0, 293.66, 349.23, 440.0, 349.23],   // Dm
    [116.54, 233.08, 293.66, 349.23, 466.16, 349.23], // Bbmaj7
    [130.81, 196.0, 261.63, 329.63, 392.0, 329.63],   // C
    [110.0, 220.0, 277.18, 329.63, 440.0, 329.63]     // A7 / Am color
  ];

  let barIdx = 0;
  let noteIdx = 0;

  function playPianoNote(freq) {
    if (!audioCtx || !isPlaying) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 2.4);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.8);

    const harmonicGain = audioCtx.createGain();
    harmonicGain.gain.setValueAtTime(0.18, now);

    osc.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.9);
    harmonic.stop(now + 2.9);
  }

  function stepMelody() {
    if (!isPlaying) return;
    const chord = PROGRESSION[barIdx % PROGRESSION.length];
    const freq = chord[noteIdx % chord.length];
    playPianoNote(freq);

    noteIdx += 1;
    if (noteIdx >= chord.length) {
      noteIdx = 0;
      barIdx += 1;
    }

    loopTimer = window.setTimeout(stepMelody, 780);
  }

  function setAudioUI(playing) {
    if (audioToggle) {
      audioToggle.classList.toggle('playing', playing);
      audioToggle.setAttribute('aria-pressed', String(playing));
      const label = audioToggle.querySelector('.audio-label');
      if (label) label.textContent = playing ? 'กำลังบรรเลง' : 'เสียงเปียโน';
    }
    if (heroAudioBtn) {
      const span = heroAudioBtn.querySelector('span');
      if (span) span.textContent = playing ? 'ปิดเสียงเปียโนคลอ' : 'เปิดเสียงเปียโนคลอ';
    }
  }

  function toggleAudio() {
    if (!isPlaying) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      isPlaying = true;
      setAudioUI(true);
      stepMelody();
    } else {
      isPlaying = false;
      if (loopTimer) clearTimeout(loopTimer);
      setAudioUI(false);
    }
  }

  audioToggle?.addEventListener('click', toggleAudio);
  heroAudioBtn?.addEventListener('click', toggleAudio);
})();
