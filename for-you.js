(() => {
  'use strict';

  /* =============================================================
     ตั้งค่าช่องทางรับคำตอบ (วางลิงก์ของคุณเองตรงนี้ได้เลยครับ)
     - discordWebhookUrl: สร้างใน Discord (ตั้งค่าช่อง > การเชื่อมต่อ > เว็บฮุค)
     - formspreeUrl: หรือใช้ Formspree (เช่น https://formspree.io/f/xxxxxx)
     * หากเว้นว่างไว้ ระบบยังทำงานได้ปกติ โดยขึ้นการ์ดสรุปคำตอบ + ปุ่มคัดลอกให้เธอส่งกลับมาครับ
     ============================================================= */
  const REPLY_CONFIG = {
    discordWebhookUrl: '',
    formspreeUrl: ''
  };

  /* -------------------------------------------------------------
     1. Envelope Opening & Letter Stage Transition
     ------------------------------------------------------------- */
  const envelopeStage = document.getElementById('envelopeStage');
  const envelopeShell = document.getElementById('envelopeShell');
  const openEnvelopeBtn = document.getElementById('openEnvelopeBtn');
  const letterStage = document.getElementById('letterStage');
  const rewrapBtn = document.getElementById('rewrapBtn');

  let isOpened = false;

  function openLetter() {
    if (isOpened) return;
    isOpened = true;

    envelopeShell?.classList.add('flap-open');
    spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 30);

    window.setTimeout(() => {
      envelopeStage?.classList.add('is-opening');
    }, 420);

    window.setTimeout(() => {
      envelopeStage?.classList.add('is-hidden');
      letterStage?.classList.add('is-visible');
      letterStage?.setAttribute('aria-hidden', 'false');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 900);
  }

  function closeLetter() {
    isOpened = false;
    letterStage?.classList.remove('is-visible');
    letterStage?.setAttribute('aria-hidden', 'true');
    envelopeStage?.classList.remove('is-hidden', 'is-opening');
    envelopeShell?.classList.remove('flap-open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  envelopeShell?.addEventListener('click', openLetter);
  envelopeShell?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLetter();
    }
  });
  openEnvelopeBtn?.addEventListener('click', openLetter);
  rewrapBtn?.addEventListener('click', closeLetter);

  /* -------------------------------------------------------------
     2. Interactive Reply Form (Choice + Textarea + Webhook/Copy)
     ------------------------------------------------------------- */
  const replyForm = document.getElementById('replyForm');
  const replyBtns = Array.from(document.querySelectorAll('[data-reply]'));
  const replyMessage = document.getElementById('replyMessage');
  const selectedChoiceBadge = document.getElementById('selectedChoiceBadge');
  const charCount = document.getElementById('charCount');
  const submitReplyBtn = document.getElementById('submitReplyBtn');
  const replyToast = document.getElementById('replyToast');
  const replyReceipt = document.getElementById('replyReceipt');
  const receiptChoice = document.getElementById('receiptChoice');
  const receiptMessage = document.getElementById('receiptMessage');
  const copyReplyBtn = document.getElementById('copyReplyBtn');
  const editReplyBtn = document.getElementById('editReplyBtn');

  const CHOICE_LABELS = {
    yes: 'อนุญาตให้จีบได้คั้บ ♥',
    shy: 'ขอคิดดูก่อนนะ (แต่แอบยิ้มอยู่) ✦'
  };

  const REPLY_MESSAGES = {
    yes: 'เย้! ขอบคุณที่ให้โอกาสนะคั้บ สัญญาว่าจะตั้งใจจีบและดูแลพี่ให้ดีที่สุดเลย ♥',
    shy: 'แค่พี่แอบยิ้มผมก็ดีใจมากแล้วคั้บ ค่อยๆ เป็นค่อยๆ ไปนะ ผมไม่รีบและพร้อมรอเสมอเลยคั้บ ✦',
    custom: 'ขอบคุณที่พิมพ์ความในใจตอบกลับมาให้ผมนะคั้บ ทุกตัวอักษรของพี่มีความหมายกับผมมากจริงๆ ♥'
  };

  let selectedChoice = '';
  let lastSavedPayload = null;

  function showToast(text) {
    if (!replyToast) return;
    replyToast.textContent = text;
    replyToast.classList.add('show');
  }

  function updateChoiceSelection(choice) {
    selectedChoice = choice;
    replyBtns.forEach((btn) => {
      const active = btn.getAttribute('data-reply') === choice;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (selectedChoiceBadge) {
      if (choice && CHOICE_LABELS[choice]) {
        selectedChoiceBadge.textContent = `คำตอบที่เลือก: ${CHOICE_LABELS[choice]}`;
        selectedChoiceBadge.classList.add('has-choice');
      } else {
        selectedChoiceBadge.textContent = 'ยังไม่ได้เลือกคำตอบด้านบน (เลือกหรือไม่เลือกก็ได้คั้บ)';
        selectedChoiceBadge.classList.remove('has-choice');
      }
    }
  }

  replyBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-reply');
      updateChoiceSelection(selectedChoice === choice ? '' : choice);

      const rect = btn.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, choice === 'yes' ? 32 : 18, choice === 'yes');
    });
  });

  replyMessage?.addEventListener('input', () => {
    if (charCount) {
      charCount.textContent = `${replyMessage.value.length} / 1000`;
    }
  });

  function renderReceipt(payload) {
    if (!replyReceipt) return;
    lastSavedPayload = payload;
    if (receiptChoice) {
      receiptChoice.textContent = payload.choiceLabel || 'คำตอบจากใจของพี่';
    }
    if (receiptMessage) {
      receiptMessage.textContent = payload.message || '';
    }
    replyReceipt.hidden = false;
  }

  async function deliverReply(payload) {
    const sentChannels = [];

    if (REPLY_CONFIG.discordWebhookUrl) {
      const res = await fetch(REPLY_CONFIG.discordWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'จดหมายตอบกลับจากชาร์ลอต ♥',
          embeds: [
            {
              title: 'มีคำตอบใหม่จากหน้าจดหมายลับ!',
              color: payload.choice === 'yes' ? 13260666 : 13213026,
              fields: [
                {
                  name: 'คำตอบที่เลือก',
                  value: payload.choiceLabel || 'ไม่ได้เลือกตัวเลือก (พิมพ์ข้อความอย่างเดียว)',
                  inline: false
                },
                {
                  name: 'ข้อความที่เธอเขียนถึงคุณ',
                  value: payload.message || '(ไม่ได้พิมพ์ข้อความเพิ่มเติม)',
                  inline: false
                }
              ],
              footer: { text: `ส่งเมื่อ ${payload.time}` }
            }
          ]
        })
      });
      if (!res.ok) throw new Error('Discord webhook error');
      sentChannels.push('discord');
    }

    if (REPLY_CONFIG.formspreeUrl) {
      const res = await fetch(REPLY_CONFIG.formspreeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          choice: payload.choiceLabel || '-',
          message: payload.message || '-',
          submittedAt: payload.time
        })
      });
      if (!res.ok) throw new Error('Formspree error');
      sentChannels.push('formspree');
    }

    return sentChannels;
  }

  replyForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = replyMessage ? replyMessage.value.trim() : '';

    if (!selectedChoice && !message) {
      showToast('เลือกคำตอบด้านบน หรือพิมพ์ข้อความสักนิดก่อนกดส่งนะคั้บ ✦');
      replyMessage?.focus();
      return;
    }

    const payload = {
      choice: selectedChoice,
      choiceLabel: selectedChoice ? CHOICE_LABELS[selectedChoice] : '',
      message,
      time: new Date().toLocaleString('th-TH', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    };

    if (submitReplyBtn) {
      submitReplyBtn.disabled = true;
      const span = submitReplyBtn.querySelector('span');
      if (span) span.textContent = 'กำลังส่งคำตอบ...';
    }

    let delivered = false;
    try {
      const channels = await deliverReply(payload);
      delivered = channels.length > 0;
    } catch {
      delivered = false;
    }

    try {
      localStorage.setItem('forYouReply', JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }

    renderReceipt(payload);

    const baseMsg = selectedChoice ? REPLY_MESSAGES[selectedChoice] : REPLY_MESSAGES.custom;
    if (delivered) {
      showToast(`${baseMsg} (ส่งคำตอบเข้าแชทผมเรียบร้อยแล้วนะคั้บ!)`);
    } else {
      showToast(`${baseMsg} — กดปุ่ม “คัดลอกคำตอบส่งในแชท” หรือแคปการ์ดด้านล่างส่งให้ผมดูหน่อยนะคั้บ`);
    }

    const rect = submitReplyBtn ? submitReplyBtn.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 52, true);

    if (submitReplyBtn) {
      submitReplyBtn.disabled = false;
      const span = submitReplyBtn.querySelector('span');
      if (span) span.textContent = 'ส่งคำตอบอีกครั้ง';
    }
  });

  copyReplyBtn?.addEventListener('click', async () => {
    if (!lastSavedPayload) return;
    const lines = [
      '💌 คำตอบจากหน้าจดหมายลับ',
      lastSavedPayload.choiceLabel ? `คำตอบ: ${lastSavedPayload.choiceLabel}` : '',
      lastSavedPayload.message ? `ข้อความ: ${lastSavedPayload.message}` : ''
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      copyReplyBtn.textContent = 'คัดลอกเรียบร้อยแล้ว ♥';
      window.setTimeout(() => {
        copyReplyBtn.textContent = 'คัดลอกคำตอบส่งในแชท';
      }, 2200);
    } catch {
      showToast('คัดลอกอัตโนมัติไม่สำเร็จ สามารถแคปหน้าจอการ์ดนี้ส่งให้ผมได้เลยนะคั้บ');
    }
  });

  editReplyBtn?.addEventListener('click', () => {
    replyMessage?.focus();
    replyMessage?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // โหลดคำตอบที่เคยบันทึกไว้ (ถ้ามี)
  try {
    const saved = localStorage.getItem('forYouReply');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && (parsed.choice || parsed.message)) {
        if (parsed.choice) updateChoiceSelection(parsed.choice);
        if (replyMessage && parsed.message) {
          replyMessage.value = parsed.message;
          if (charCount) charCount.textContent = `${parsed.message.length} / 1000`;
        }
        renderReceipt(parsed);
      }
    }
  } catch {
    // ignore storage errors
  }

  /* -------------------------------------------------------------
     3. Starlight & Soft Celebration Particles Canvas
     ------------------------------------------------------------- */
  const canvas = document.getElementById('starCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let width = 0;
  let height = 0;

  const ambientStars = [];
  const burstParticles = [];

  function initCanvas() {
    if (!canvas) return;
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createStar() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vy: -(Math.random() * 0.22 + 0.06),
      vx: (Math.random() - 0.5) * 0.14,
      phase: Math.random() * Math.PI * 2,
      rose: Math.random() > 0.65
    };
  }

  function spawnBurst(x, y, count = 28, roseTint = false) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = Math.random() * 3.4 + 1.2;
      burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.1,
        r: Math.random() * 2.6 + 1.2,
        life: 1,
        decay: Math.random() * 0.015 + 0.012,
        color: roseTint && Math.random() > 0.4 ? '234, 158, 180' : '240, 210, 160'
      });
    }
  }

  if (canvas && ctx) {
    initCanvas();
    const starCount = Math.min(55, Math.floor(width / 24));
    for (let i = 0; i < starCount; i++) {
      ambientStars.push(createStar());
    }

    window.addEventListener('resize', initCanvas, { passive: true });

    function animate() {
      ctx.clearRect(0, 0, width, height);

      for (const s of ambientStars) {
        s.phase += 0.018;
        s.x += s.vx + Math.sin(s.phase) * 0.1;
        s.y += s.vy;

        if (s.y < -10) {
          s.y = height + 10;
          s.x = Math.random() * width;
        }

        const alpha = 0.22 + 0.38 * (0.5 + 0.5 * Math.sin(s.phase * 1.6));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.rose
          ? `rgba(226, 146, 174, ${alpha.toFixed(3)})`
          : `rgba(240, 210, 160, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.life -= p.decay;

        if (p.life <= 0) {
          burstParticles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.life.toFixed(3)})`;
        ctx.fill();
      }

      requestAnimationFrame(animate);
    }

    animate();
  }

  /* -------------------------------------------------------------
     4. Optional YouTube Piano Cover ("Perfect" — Ed Sheeran)
     ------------------------------------------------------------- */
  const VIDEO_IDS = ['bzNYL66fCJI', 'wMfmS7ZG-3E'];
  const musicBtn = document.getElementById('musicBtn');
  let ytPlayer = null;
  let ytReady = false;
  let apiLoaded = false;
  let wantPlay = false;
  let playing = false;
  let vidIdx = 0;

  function updateMusicUI(isOn, labelText) {
    playing = isOn;
    if (!musicBtn) return;
    musicBtn.classList.toggle('playing', isOn);
    musicBtn.setAttribute('aria-pressed', String(isOn));
    const lbl = musicBtn.querySelector('.music-label');
    if (lbl) lbl.textContent = labelText || (isOn ? 'กำลังเล่น Perfect' : 'เปิดเพลง Perfect คลอ');
  }

  function loadAPI() {
    if (apiLoaded) return;
    apiLoaded = true;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  }

  window.onYouTubeIframeAPIReady = () => {
    if (!window.YT || !window.YT.Player || ytPlayer) return;
    const playerVars = {
      autoplay: 0,
      controls: 0,
      rel: 0,
      playsinline: 1,
      loop: 1,
      playlist: VIDEO_IDS[vidIdx]
    };
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      playerVars.origin = window.location.origin;
    }

    ytPlayer = new window.YT.Player('ytPlayerForYou', {
      height: '135',
      width: '240',
      videoId: VIDEO_IDS[vidIdx],
      playerVars,
      events: {
        onReady: (e) => {
          ytReady = true;
          e.target.setVolume(60);
          if (wantPlay) {
            wantPlay = false;
            e.target.playVideo();
          }
        },
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.PLAYING) {
            updateMusicUI(true, 'กำลังเล่น Perfect');
          } else if (e.data === window.YT.PlayerState.PAUSED) {
            updateMusicUI(false, 'หยุดเพลงชั่วคราว');
          } else if (e.data === window.YT.PlayerState.ENDED) {
            e.target.seekTo(0);
            e.target.playVideo();
          }
        },
        onError: () => {
          if (vidIdx + 1 < VIDEO_IDS.length) {
            vidIdx += 1;
            ytPlayer.loadVideoById(VIDEO_IDS[vidIdx]);
          } else {
            updateMusicUI(false, 'เปิดเพลงไม่สำเร็จ');
          }
        }
      }
    });
  };

  musicBtn?.addEventListener('click', () => {
    if (!apiLoaded) loadAPI();
    if (!ytReady) {
      wantPlay = true;
      updateMusicUI(false, 'กำลังโหลดเพลง...');
      return;
    }
    if (!playing) {
      ytPlayer.playVideo();
    } else {
      ytPlayer.pauseVideo();
    }
  });

  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    loadAPI();
  }
})();
