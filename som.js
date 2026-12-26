/* ====================================================================
   Som dos joguinhos novos (menu e asa-delta): tudo sintetizado na hora.
   O mudo vale para os quatro jogos: quem desliga aqui desliga em todos.
   ==================================================================== */
window.Som = (() => {
  "use strict";
  const KEYS = ["corridaLara.v2", "laraHopper.v2", "asaDelta.v1"];
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } };
  let mudo = KEYS.some((k) => ler(k).muted), AC = null, master, musicBus, sfxBus, NB, wind = null;
  function init() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain(); const lim = AC.createDynamicsCompressor();
        lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.15;
        master.connect(lim); lim.connect(AC.destination);
        musicBus = AC.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master);
        sfxBus = AC.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
        NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        master.gain.value = mudo ? 0 : 0.8;
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === "suspended") AC.resume().catch(() => {});
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function osc(t, f, dur, type, vol, f2, bus) {
    try {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* sem som, sem drama */ }
  }
  function noiseAt(t, dur, vol, freq, type, bus) {
    try {
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; f.type = type || "highpass"; f.frequency.value = freq || 1000;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    } catch (e) { /* ok */ }
  }
  const tone = (f, dur, type, vol, delay, f2) => { if (AC) osc(AC.currentTime + (delay || 0), f, dur, type, vol, f2); };
  const noise = (dur, vol, freq, type, delay) => { if (AC) noiseAt(AC.currentTime + (delay || 0), dur, vol, freq, type); };
  const arp = (n, gap, dur, type, vol) => n.forEach((m, i) => tone(mtof(m), dur, type, vol, i * gap));

  // músicas: 32 colcheias, notas MIDI (0 = pausa)
  const SONGS = {
    menu: { bpm: 118, wave: "triangle", vol: 0.1, lead: [76, 0, 79, 0, 84, 0, 83, 79, 81, 0, 77, 0, 72, 0, 0, 74, 76, 0, 79, 0, 88, 0, 86, 84, 83, 0, 79, 0, 84, 0, 0, 0], bass: [48, 0, 55, 0, 52, 0, 55, 0, 53, 0, 57, 0, 53, 0, 57, 0, 48, 0, 55, 0, 52, 0, 55, 0, 55, 0, 59, 0, 48, 0, 55, 0] },
    praia: { bpm: 138, wave: "triangle", vol: 0.1, lead: [79, 0, 76, 79, 0, 84, 0, 83, 81, 0, 77, 81, 0, 86, 0, 84, 83, 0, 79, 83, 0, 88, 0, 86, 84, 83, 81, 79, 84, 0, 0, 0], bass: [48, 0, 0, 48, 55, 0, 48, 0, 53, 0, 0, 53, 57, 0, 53, 0, 55, 0, 0, 55, 59, 0, 55, 0, 48, 0, 0, 48, 55, 0, 48, 0] },
    neve: { bpm: 126, wave: "sine", vol: 0.13, lead: [84, 0, 88, 91, 0, 88, 84, 0, 86, 0, 89, 93, 0, 89, 86, 0, 88, 0, 91, 96, 0, 95, 91, 88, 86, 88, 89, 86, 84, 0, 0, 0], bass: [48, 0, 55, 0, 52, 0, 55, 0, 50, 0, 57, 0, 53, 0, 57, 0, 52, 0, 59, 0, 55, 0, 59, 0, 55, 0, 50, 0, 48, 0, 55, 0] },
    dino: { bpm: 134, wave: "square", vol: 0.042, lead: [64, 64, 0, 67, 69, 0, 67, 64, 62, 0, 64, 0, 67, 0, 0, 0, 64, 64, 0, 67, 71, 0, 69, 67, 69, 0, 67, 64, 62, 0, 59, 0], bass: [40, 0, 47, 40, 0, 47, 40, 0, 38, 0, 45, 38, 0, 45, 38, 0, 40, 0, 47, 40, 0, 47, 40, 0, 45, 0, 43, 0, 47, 0, 35, 0] },
    ceu: { bpm: 144, wave: "triangle", vol: 0.1, lead: [81, 84, 88, 0, 86, 84, 81, 0, 79, 84, 88, 0, 91, 88, 84, 0, 77, 81, 84, 0, 89, 88, 84, 81, 83, 0, 86, 0, 91, 0, 0, 0], bass: [45, 0, 52, 57, 45, 0, 52, 0, 48, 0, 55, 60, 48, 0, 55, 0, 41, 0, 48, 53, 41, 0, 48, 0, 43, 0, 50, 55, 43, 0, 50, 0] },
    festa: { bpm: 150, wave: "square", vol: 0.045, lead: [72, 76, 79, 84, 0, 79, 84, 0, 88, 0, 86, 84, 79, 0, 0, 0, 77, 81, 84, 89, 0, 84, 89, 0, 91, 0, 89, 88, 84, 0, 0, 0], bass: [48, 0, 55, 0, 48, 0, 55, 0, 52, 0, 55, 0, 48, 0, 55, 0, 53, 0, 57, 0, 53, 0, 57, 0, 55, 0, 59, 0, 48, 0, 55, 0] },
  };
  const M = { on: null, step: 0, next: 0, tempo: 1, timer: 0, paused: false };
  function musica(id, tempo) { if (!AC) return; if (!id) { M.on = null; return; } M.on = id; M.step = 0; M.tempo = tempo || 1; M.next = AC.currentTime + 0.08; M.paused = false; if (!M.timer) M.timer = setInterval(tick, 40); }
  function tick() {
    if (!M.on || M.paused || !AC || AC.state !== "running") return; const S = SONGS[M.on], step = 30 / (S.bpm * M.tempo); if (M.next < AC.currentTime - 0.1) M.next = AC.currentTime + 0.03;
    while (M.next < AC.currentTime + 0.35) {
      const i = M.step % 32, t = M.next, alto = Math.floor(M.step / 32) % 4 === 3 ? 12 : 0;
      if (S.lead[i]) { osc(t, mtof(S.lead[i]), step * 1.5, S.wave, S.vol, 0, musicBus); if (alto) osc(t, mtof(S.lead[i] - 12), step, "triangle", S.vol * 0.6, 0, musicBus); }
      if (S.bass[i]) osc(t, mtof(S.bass[i]), step * 1.7, "triangle", 0.13, 0, musicBus);
      if (i % 4 === 0) osc(t, 140, 0.12, "sine", 0.2, 45, musicBus); if (i % 4 === 2) noiseAt(t, 0.05, 0.045, 7000, "highpass", musicBus); if (i % 8 === 7) noiseAt(t, 0.03, 0.03, 9000, "highpass", musicBus);
      M.next += step; M.step++;
    }
  }
  // o vento na asa: fica mais forte com a velocidade
  function vento(v) {
    if (!AC) return;
    if (!wind) { if (!v) return; try { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; s.loop = true; f.type = "bandpass"; f.Q.value = 0.7; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxBus); s.start(); wind = { f, g }; } catch (e) { return; } }
    wind.g.gain.setTargetAtTime(v * 0.13, AC.currentTime, 0.15); wind.f.frequency.setTargetAtTime(300 + v * 900, AC.currentTime, 0.15);
  }
  let coinN = 0, coinT = 0;
  const sfx = {
    coin() { const n = AC ? AC.currentTime : 0; coinN = n - coinT < 0.9 ? coinN + 1 : 0; coinT = n; const f = 880 * Math.pow(2, ([0, 2, 4, 7, 9][coinN % 5] + 12 * (Math.floor(coinN / 5) % 2)) / 12); tone(f, 0.07, "triangle", 0.15); tone(f * 1.5, 0.12, "triangle", 0.11, 0.05); },
    big: () => arp([84, 88, 91, 96], 0.045, 0.12, "triangle", 0.15),
    aro(n) { const f = mtof(72 + [0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, n)]); tone(f, 0.3, "triangle", 0.18); tone(f * 2, 0.35, "sine", 0.1, 0.04); noise(0.35, 0.07, 1800); },
    turbo: () => { noise(1.2, 0.2, 500); tone(180, 0.9, "sawtooth", 0.09, 0, 900); arp([72, 79, 84, 91], 0.06, 0.2, "triangle", 0.12); },
    pronto: () => arp([79, 84, 91], 0.07, 0.14, "triangle", 0.14),
    hit: () => { tone(500, 0.4, "sawtooth", 0.12, 0, 80); noise(0.2, 0.14, 500); },
    boing: () => { tone(220, 0.28, "sine", 0.2, 0, 640); tone(330, 0.2, "sine", 0.1, 0.1, 200); },
    fofo: () => noise(0.4, 0.12, 700, "lowpass"),
    gift: () => arp([79, 84, 88, 91, 96], 0.05, 0.12, "triangle", 0.14),
    portal: () => arp([72, 76, 79, 84, 88, 91, 96, 100], 0.06, 0.3, "triangle", 0.13),
    trovao: () => { noise(1.1, 0.4, 160, "lowpass"); noise(0.12, 0.2, 2500); },
    splash: () => { noise(0.9, 0.28, 900, "lowpass"); noise(0.6, 0.12, 2500, "highpass", 0.08); },
    baleia: () => { tone(260, 1.1, "sine", 0.13, 0, 420); tone(400, 1.2, "sine", 0.1, 0.5, 190); },
    rugido: () => { noise(1.1, 0.26, 260, "lowpass"); tone(120, 1.0, "sawtooth", 0.14, 0, 48); },
    chomp: () => { tone(320, 0.09, "square", 0.18, 0, 90); tone(320, 0.09, "square", 0.18, 0.15, 90); },
    sino: () => { for (let i = 0; i < 6; i++) { tone(2100 + (i % 2) * 300, 0.12, "sine", 0.07, i * 0.13); tone(3150, 0.08, "sine", 0.04, i * 0.13); } },
    fogos: () => { tone(300, 0.5, "sine", 0.05, 0, 1500); noise(0.6, 0.22, 300, "lowpass", 0.5); noise(0.5, 0.08, 4000, "highpass", 0.55); },
    pass: () => tone(1046, 0.1, "triangle", 0.12), conta: (go) => tone(go ? 880 : 440, go ? 0.5 : 0.18, "square", 0.14),
    win: () => arp([72, 76, 79, 84, 79, 84, 88, 91, 96], 0.12, 0.28, "triangle", 0.2), blip: () => tone(700, 0.08, "square", 0.09), pop: () => { noise(0.08, 0.3, 1200); tone(900, 0.1, "sine", 0.14, 0, 300); },
    bump: () => tone(130, 0.15, "sawtooth", 0.13), magia: () => arp([88, 91, 95, 100, 103], 0.06, 0.2, "sine", 0.11),
  };
  function fala(txt, pitch) { try { if (mudo || !window.speechSynthesis) return; window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = "pt-BR"; u.pitch = pitch || 1.3; window.speechSynthesis.speak(u); } catch (e) { /* sem voz */ } }
  function mudar(v) {
    mudo = v; if (master) master.gain.value = mudo ? 0 : 0.8; if (mudo && window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) { /* ok */ }
    for (const k of KEYS) try { const s = ler(k); s.muted = mudo; localStorage.setItem(k, JSON.stringify(s)); } catch (e) { /* ok */ }
  }
  document.addEventListener("pointerdown", init, true);
  document.addEventListener("visibilitychange", () => { if (!AC) return; if (document.hidden) AC.suspend().catch(() => {}); else AC.resume().catch(() => {}); });
  return { init, tone, noise, arp, sfx, musica, vento, fala, mudar, ler, get mudo() { return mudo; }, get musicOn() { return M.on; }, pausa(v) { M.paused = v; if (v) vento(0); }, tempo(t) { M.tempo = t; } };
})();
