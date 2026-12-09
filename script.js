/* ==========================================================================
   PALITANA & KOLKATA CONCERT HARMONIUM STUDIO — MASTER ENGINE (script.js)
   Pure Web Audio API Acoustic DSP Reed Synthesizer, 60fps Bellows Fluid
   Physics, Multi-Touch Glissando Matrix, 22-Shruti Tuning, Dual-Stream
   Vocal + Harmonium Studio Recorder, Interactive Raga Academy Tutor &
   6-in-1 Pro Concert Studio Pages:
   1. Rhythmic Bhajan Game with Vocal Bol Singing + Harmonium Dhun
   2. Normalized Autocorrelation Live Vocal Sur-Meter
   3. Authentic Dholak, Manjira & Shankh Nad DSP Station
   4. 4-in-1 Instrument Switcher (Harmonium, Casio/Benjo, Bansuri, Sitar)
   5. Live 30fps Audio+Video Viral Reel Exporter
   6. 24-Pad RGB Neon Desi DJ Launchpad & Nashik Dhol Remix Studio
   ========================================================================== */

'use strict';

(() => {
  /* ========================================================================
     1. PERSISTENT STUDIO CONFIGURATION & STATE
     ======================================================================== */
  const STORAGE_KEY = 'sur_sangam_harmonium_pro_v2';

  const DEFAULT_SETTINGS = {
    tuningSystem: '22shruti',      // '22shruti' | '12tet'
    concertPitch: 440.0,           // 432.0 to 444.0 Hz
    transposeSemitones: 0,         // -4 to +4 semitones (Scale Changer)
    femaleDetuneCents: 3.5,        // 0 to +10 cents Kolkata chorus beating
    reverbRoom: 'room',            // 'dry' | 'room' | 'hall'
    mechNoiseVolume: 60,           // 0 to 100%
    bellowsStiffness: 50,          // 10 to 100%
    airLeakMultiplier: 1.0,        // 0.4x to 2.0x
    vocalGain: 85,                 // 10 to 150% Singing Mic recording volume
    micSensitivity: 70,            // 10 to 100%
    tiltNeutralAngle: 0.0,         // Calibrated zero-point angle in degrees
    labelMode: 'both',             // 'both' | 'sargam' | 'western' | 'blank'
    keyZoomPx: 36,                 // 36 = Fit All 37 Keys on Screen (Zero Scroll)
    graphicsMode: 'high',          // 'high' | 'battery'
    activeInstrument: 'harmonium', // 'harmonium' | 'casio' | 'bansuri' | 'sitar'
    gameBestScore: 0,              // High score in Song Tiles Game
    swaraCoins: 100,               // Earned Swara-Coins
    riyazStreakDays: 1,            // Daily Riyaz Streak count
    lastRiyazDate: '',             // YYYY-MM-DD
    customSongTitle: 'मेरा भजन (My Custom Song)',
    customSongNotation: 'सा:जय रे:श्री ग:राम ग:जय रे:हनु सा:मान सा:राम रे:लक्ष् ग:मण प:जा प:न ध:की प:जय ग:बो रे:लो सा:हनुमान'
  };

  let settings = loadSettings();

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (e) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      // Ignore storage quota errors in restricted webviews
    }
  }

  // Update Daily Riyaz Streak & Swara-Coins UI
  function updateStreakAndCoins(addCoins = 0) {
    const today = new Date().toISOString().slice(0, 10);
    if (settings.lastRiyazDate !== today) {
      if (settings.lastRiyazDate) {
        const prev = new Date(settings.lastRiyazDate);
        const curr = new Date(today);
        const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          settings.riyazStreakDays = (settings.riyazStreakDays || 1) + 1;
        } else if (diffDays > 1) {
          settings.riyazStreakDays = 1;
        }
      } else {
        settings.riyazStreakDays = 1;
      }
      settings.lastRiyazDate = today;
    }

    if (addCoins > 0) {
      settings.swaraCoins = (settings.swaraCoins || 100) + addCoins;
    }
    saveSettings();

    const elStreak = document.getElementById('streak-days-val');
    const elCoins = document.getElementById('swara-coins-val');
    if (elStreak) elStreak.textContent = String(settings.riyazStreakDays || 1);
    if (elCoins) elCoins.textContent = String(settings.swaraCoins || 100);
  }

  // Helper to check if CSS auto-rotated the UI because phone is held in Portrait
  function isPortraitRotatedMode() {
    return window.innerHeight > window.innerWidth;
  }

  /* ========================================================================
     2. PURE INDIAN 22-SHRUTI JUST INTONATION RATIOS & SCALE CHANGER NAMES
     ======================================================================== */
  const SHRUTI_RATIOS_12 = [
    1.0,          // 0: Sa (Shadja)          - 1/1
    16 / 15,      // 1: Komal Re (Rishabh)   - 16/15
    9 / 8,        // 2: Shuddha Re           - 9/8 (Chatushruti)
    6 / 5,        // 3: Komal Ga (Gandhar)   - 6/5
    5 / 4,        // 4: Shuddha Ga           - 5/4 (Antara Gandhar)
    4 / 3,        // 5: Shuddha Ma (Madhyam) - 4/3
    45 / 32,      // 6: Tivra Ma             - 45/32 (Prati Madhyam)
    3 / 2,        // 7: Pa (Pancham)         - 3/2
    8 / 5,        // 8: Komal Dha (Dhaivat)  - 8/5
    27 / 16,      // 9: Shuddha Dha          - 27/16
    9 / 5,        // 10: Komal Ni (Nishad)   - 9/5 (Kaisiki)
    15 / 8        // 11: Shuddha Ni          - 15/8 (Kakali)
  ];

  const SCALE_CHANGER_NAMES = {
    '-4': 'Kali 4 (G# / Ab)',
    '-3': 'Safed 6 (A)',
    '-2': 'Kali 5 (A# / Bb)',
    '-1': 'Safed 7 (B)',
    '0': 'Safed 1 (C)',
    '1': 'Kali 1 (C# / Db)',
    '2': 'Safed 2 (D)',
    '3': 'Kali 2 (D# / Eb)',
    '4': 'Safed 3 (E)'
  };

  const RAGA_SWARA_DEGREES = {
    yaman:       [0, 2, 4, 6, 7, 9, 11],
    bhairav:     [0, 1, 4, 5, 7, 8, 11],
    bhupali:     [0, 2, 4, 7, 9],
    darbari:     [0, 2, 3, 5, 7, 8, 10],
    desh:        [0, 2, 4, 5, 7, 9, 10, 11],
    shivranjani: [0, 2, 3, 7, 9],
    malkauns:    [0, 3, 5, 8, 10],
    bhairavi:    [0, 1, 3, 5, 7, 8, 10]
  };

  // 100% Clean Devanagari Labels (Zero Square-Box Rendering on Android Canvas!)
  const SWARA_NAMES_HINDI = [
    'सा', 'रे(को)', 'रे', 'ग(को)', 'ग', 'म', 'म(ती)', 'प', 'ध(को)', 'ध', 'नि(को)', 'नि'
  ];

  const WESTERN_NOTE_NAMES = [
    'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'
  ];

  /* ========================================================================
     3. RAGA & ALANKAR ACADEMY DATABASE (5 ALANKARS + 6 CLASSICAL RAGAS)
     ======================================================================== */
  const ACADEMY_LESSONS = {
    alankar1: {
      category: 'BEGINNER ALANKAR EXERCISE 1',
      title: 'Alankar 1: Shuddha Swara Ascent (Bilawal Scale)',
      mood: 'Foundation Finger Independence',
      desc: 'The foundational seven-note scale (Saptak) using all natural (Shuddha) white keys from Madhya Sa (C4) to Taar Sa (C5). Maintain steady bellows pressure around 65% PSI so every swara sings clearly.',
      aroha: 'सा रे ग म प ध नि सां  (C4 D4 E4 F4 G4 A4 B4 C5)',
      avaroha: 'सां नि ध प म ग रे सा  (C5 B4 A4 G4 F4 E4 D4 C4)',
      pakad: 'सा रे ग म प, म ग रे सा',
      vadi: 'All Shuddha Swaras (Bilawal Thaat)',
      allowedMidis: [60, 62, 64, 65, 67, 69, 71, 72],
      sequence: [60, 62, 64, 65, 67, 69, 71, 72, 72, 71, 69, 67, 65, 64, 62, 60]
    },
    alankar2: {
      category: 'BEGINNER ALANKAR EXERCISE 2',
      title: 'Alankar 2: Twin-Swara Double Pulse (Duguun)',
      mood: 'Bellows & Finger Articulation',
      desc: 'Strike each swara twice cleanly to master rapid reed valve articulation without starving the air chamber.',
      aroha: 'सासा रेरे गग मम पप धध निनि सांसां',
      avaroha: 'सांसां निनि धध पप मम गग रेरे सासा',
      pakad: 'सासा गग पप सांसां',
      vadi: 'Rhythmic Twin-Stroke Exercise',
      allowedMidis: [60, 62, 64, 65, 67, 69, 71, 72],
      sequence: [60, 60, 62, 62, 64, 64, 65, 65, 67, 67, 69, 69, 71, 71, 72, 72, 71, 71, 69, 69, 67, 67, 65, 65, 64, 64, 62, 62, 60, 60]
    },
    alankar3: {
      category: 'BEGINNER ALANKAR EXERCISE 3',
      title: 'Alankar 3: Three-Note Pyramid (Tisra Jati Triplets)',
      mood: 'Thumb-Under Crossover Technique',
      desc: 'Step forward three swaras, then step back one. Essential for building fluid hand crossovers across the 3-octave reed bed.',
      aroha: 'सारेग, रेगम, गमप, मपध, पधनि, धनिसां',
      avaroha: 'सांनिध, निधप, धपम, पमग, मगरे, गरेसा',
      pakad: 'सारेग रेगम गमप',
      vadi: 'Triplet Wave Pattern',
      allowedMidis: [60, 62, 64, 65, 67, 69, 71, 72],
      sequence: [
        60, 62, 64,  62, 64, 65,  64, 65, 67,  65, 67, 69,  67, 69, 71,  69, 71, 72,
        72, 71, 69,  71, 69, 67,  69, 67, 65,  67, 65, 64,  65, 64, 62,  64, 62, 60
      ]
    },
    alankar4: {
      category: 'BEGINNER ALANKAR EXERCISE 4',
      title: 'Alankar 4: Four-Note Chatushra Cascade',
      mood: 'Teental 4-Beat Alignment',
      desc: 'Four-note rolling groups that lock naturally into the 16-beat Teental Tabla accompaniment.',
      aroha: 'सारेगम, रेगमप, गमपध, मपधनि, पधनिसां',
      avaroha: 'सांनिधप, निधपम, धपमग, पमगरे, मगरेसा',
      pakad: 'सारेगम पधनिसां',
      vadi: 'Chatushra 4-Beat Phrase',
      allowedMidis: [60, 62, 64, 65, 67, 69, 71, 72],
      sequence: [
        60, 62, 64, 65,  62, 64, 65, 67,  64, 65, 67, 69,  65, 67, 69, 71,  67, 69, 71, 72,
        72, 71, 69, 67,  71, 69, 67, 65,  69, 67, 65, 64,  67, 65, 64, 62,  65, 64, 62, 60
      ]
    },
    alankar5: {
      category: 'BEGINNER ALANKAR EXERCISE 5',
      title: 'Alankar 5: Skipping Thirds (Swara-Antaral Meend)',
      mood: 'Interval Jumps & Ear Training',
      desc: 'Leap across alternate swaras (Sa-Ga, Re-Ma, Ga-Pa) to master harmonium interval spacing.',
      aroha: 'साग, रेम, गप, मध, पनि, धसां',
      avaroha: 'सांध, निप, धम, पग, मरे, गसा',
      pakad: 'साग रेम गप मध',
      vadi: 'Harmonic Thirds Exercise',
      allowedMidis: [60, 62, 64, 65, 67, 69, 71, 72],
      sequence: [
        60, 64,  62, 65,  64, 67,  65, 69,  67, 71,  69, 72,
        72, 69,  71, 67,  69, 65,  67, 64,  65, 62,  64, 60
      ]
    },
    yaman: {
      category: 'CLASSICAL CONCERT RAGA (KALYAN THAAT)',
      title: 'Raga Yaman (Sampurna Evening Raga)',
      mood: 'First Prahar of Night • Serene & Devotional',
      desc: 'One of the grandest ragas of Hindustani classical music. Characterized by Tivra Ma (F#4) while all other swaras are Shuddha. Traditionally begins from Mandra Ni (B3) ascending avoiding Sa and Pa in signature phrases.',
      aroha: "नि़ रे ग म' ध नि सां  (B3 D4 E4 F#4 A4 B4 C5)",
      avaroha: "सां नि ध प म' ग रे सा  (C5 B4 A4 G4 F#4 E4 D4 C4)",
      pakad: "नि़ रे ग रे, प म' ग रे, नि़ रे सा",
      vadi: 'Vadi: Ga (E4) • Samvadi: Ni (B4)',
      allowedMidis: [59, 60, 62, 64, 66, 67, 69, 71, 72],
      sequence: [59, 62, 64, 66, 69, 71, 72, 71, 69, 67, 66, 64, 62, 59, 62, 60]
    },
    bhupali: {
      category: 'CLASSICAL CONCERT RAGA (AUDAV PENTATONIC)',
      title: 'Raga Bhupali (Mohanam Pentatonic)',
      mood: 'Early Evening • Peaceful & Luminous',
      desc: 'A five-note (Audav-Audav) raga belonging to Kalyan Thaat that completely omits Madhyam (Ma) and Nishad (Ni). Uses only Sa, Re, Ga, Pa, and Dha.',
      aroha: 'सा रे ग प ध सां  (C4 D4 E4 G4 A4 C5)',
      avaroha: 'सां ध प ग रे सा  (C5 A4 G4 E4 D4 C4)',
      pakad: 'ग रे सा ध़, सा रे ग, प ग, ध प ग रे सा',
      vadi: 'Vadi: Ga (E4) • Samvadi: Dha (A4)',
      allowedMidis: [57, 60, 62, 64, 67, 69, 72, 74],
      sequence: [60, 62, 64, 67, 69, 72, 69, 67, 64, 62, 60, 57, 60, 62, 64, 62, 60]
    },
    bhairav: {
      category: 'CLASSICAL CONCERT RAGA (SANDHIPRAKASH)',
      title: 'Raga Bhairav (Adi-Raga of Dawn)',
      mood: 'Sunrise • Majestic, Meditative & Awed',
      desc: 'The primordial morning raga associated with Lord Shiva. Combines Komal Re (C#4) and Komal Dha (G#4) with strong Shuddha Ga (E4) and Shuddha Ni (B4). Apply slow oscillations (Andolan) on Komal Re and Komal Dha.',
      aroha: 'सा रे(को) ग म प ध(को) नि सां  (C4 C#4 E4 F4 G4 G#4 B4 C5)',
      avaroha: 'सां नि ध(को) प म ग रे(को) सा  (C5 B4 G#4 G4 F4 E4 C#4 C4)',
      pakad: 'ग म ध(को) ध(को) प, ग म रे(को) रे(को) सा',
      vadi: 'Vadi: Komal Dha (G#4) • Samvadi: Komal Re (C#4)',
      allowedMidis: [60, 61, 64, 65, 67, 68, 71, 72],
      sequence: [60, 61, 64, 65, 67, 68, 71, 72, 71, 68, 67, 65, 64, 65, 61, 60]
    },
    desh: {
      category: 'CLASSICAL CONCERT RAGA (KHAMAJ THAAT)',
      title: 'Raga Desh (Monsoon & Vande Mataram Raga)',
      mood: 'Late Evening / Monsoon • Romantic & Joyful',
      desc: 'Famous as the melody of India’s national song "Vande Mataram". Ascends pentatonically with Shuddha Ni (B4) and descends heptatonically featuring sweet Komal Ni (A#4).',
      aroha: 'सा रे म प नि सां  (C4 D4 F4 G4 B4 C5)',
      avaroha: 'सां नि(को) ध प, म ग रे, ग नि़ सा  (C5 A#4 A4 G4 F4 E4 D4 B3 C4)',
      pakad: 'रे म प नि(को) ध प, म ग रे, ग नि़ सा',
      vadi: 'Vadi: Re (D4) • Samvadi: Pa (G4)',
      allowedMidis: [59, 60, 62, 64, 65, 67, 69, 70, 71, 72],
      sequence: [60, 62, 65, 67, 71, 72, 70, 69, 67, 65, 64, 62, 64, 59, 60]
    },
    shivranjani: {
      category: 'CLASSICAL CONCERT RAGA (PENTATONIC PATHOS)',
      title: 'Raga Shivranjani (Komal Ga Audav)',
      mood: 'Late Night • Soulful, Melancholic & Deep',
      desc: 'Identical to Raga Bhupali except Shuddha Ga (E4) is replaced by Komal Ga (D#4). That single semitone shift transforms bright joy into deep, poignant emotion.',
      aroha: 'सा रे ग(को) प ध सां  (C4 D4 D#4 G4 A4 C5)',
      avaroha: 'सां ध प ग(को) रे सा  (C5 A4 G4 D#4 D4 C4)',
      pakad: 'सा रे ग(को), प ध प ग(को), रे सा ध़ सा',
      vadi: 'Vadi: Pa (G4) • Samvadi: Sa (C4)',
      allowedMidis: [57, 60, 62, 63, 67, 69, 72],
      sequence: [60, 62, 63, 67, 69, 72, 69, 67, 63, 62, 60, 57, 60]
    },
    darbari: {
      category: 'CLASSICAL CONCERT RAGA (ASAVARI THAAT)',
      title: 'Raga Darbari Kanada (Tansen’s Royal Court Raga)',
      mood: 'Midnight • Regal, Profound & Grave',
      desc: 'Composed by Miyan Tansen for Emperor Akbar. Uses Komal Ga (D#4), Komal Dha (G#4), and Komal Ni (A#4) with heavy, dignified Gamak oscillation and Vakra (zig-zag) phrasing.',
      aroha: 'सा रे ग(को), म प ध(को) नि(को) सां  (C4 D4 D#4 F4 G4 G#4 A#4 C5)',
      avaroha: 'सां, ध(को) नि(को) प, म प ग(को), म रे सा',
      pakad: 'ग(को) ग(को) रे सा, ध़(को) नि़(को) सा रे सा',
      vadi: 'Vadi: Re (D4) • Samvadi: Pa (G4)',
      allowedMidis: [56, 58, 60, 62, 63, 65, 67, 68, 70, 72],
      sequence: [60, 62, 63, 63, 62, 60, 56, 58, 60, 62, 65, 67, 68, 70, 72, 68, 70, 67, 65, 67, 63, 65, 62, 60]
    }
  };

  /* ========================================================================
     4. ACOUSTIC DSP REED SYNTHESIS & CONVOLUTION ENGINE (WEB AUDIO API)
     ======================================================================== */
  let audioCtx = null;
  let isAudioInitialized = false;

  // Master Audio Buses & Nodes
  let masterBellowsGain = null;
  let bellowsExpressionFilter = null;
  let brassSaturationShaper = null;
  let cabinetConvolver = null;
  let dryGainNode = null;
  let wetReverbGain = null;
  let masterLimiter = null;
  let analyserNode = null;
  let recorderDestNode = null;

  // Dual-Stream Vocal Singing Microphone Nodes
  let vocalMicEnabled = false;
  let vocalMicStream = null;
  let vocalMicSource = null;
  let vocalHighpassFilter = null;
  let vocalMicGainNode = null;

  // Continuous Air-Hiss & Tremolo LFO Nodes
  let airHissGainNode = null;
  let tremoloLfoOsc = null;
  let tremoloDepthGain = null;
  let sharedNoiseBuffer = null;

  // Active Voices & Drones
  const activeVoices = new Map(); // midi -> VoiceInstance
  const activeDrones = new Map(); // 'droneSa' | 'dronePa' | 'droneMa' -> DroneInstance

  // Active Pull-Stop & Coupler States
  const stopState = {
    bass: true,
    male: true,
    female: true,
    tremolo: false,
    droneSa: false,
    dronePa: false,
    droneMa: false,
    coupler: true
  };

  // Microtonal Meend Pitch Bend State (-100 to +100 cents)
  let currentPitchBendCents = 0;

  // Force Harmonium Reed Tone during Bhajan Game / Demo so it never sounds like a thin pluck
  let forceHarmoniumReedTone = false;

  function initAudioEngine() {
    if (isAudioInitialized && audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass({ latencyHint: 'interactive' });

    sharedNoiseBuffer = createWhiteNoiseBuffer(audioCtx, 2.0);

    // 1. Bellows Expression Low-Pass Filter
    bellowsExpressionFilter = audioCtx.createBiquadFilter();
    bellowsExpressionFilter.type = 'lowpass';
    bellowsExpressionFilter.frequency.value = 2600;
    bellowsExpressionFilter.Q.value = 0.85;

    // 2. Brass-Reed Harmonic Saturation WaveShaper
    brassSaturationShaper = audioCtx.createWaveShaper();
    brassSaturationShaper.curve = createBrassSaturationCurve(28);
    brassSaturationShaper.oversample = '2x';

    // 3. Master Bellows Pressure Gain
    masterBellowsGain = audioCtx.createGain();
    masterBellowsGain.gain.value = 0.82;

    // 4. Burmese Teak Wooden Cabinet Convolver & Wet/Dry Mix
    cabinetConvolver = audioCtx.createConvolver();
    cabinetConvolver.buffer = generateTeakCabinetImpulse(audioCtx, settings.reverbRoom);

    dryGainNode = audioCtx.createGain();
    wetReverbGain = audioCtx.createGain();
    updateReverbMixNodes();

    // 5. Master Brickwall Compressor/Limiter
    masterLimiter = audioCtx.createDynamicsCompressor();
    masterLimiter.threshold.value = -6.0;
    masterLimiter.knee.value = 12.0;
    masterLimiter.ratio.value = 8.0;
    masterLimiter.attack.value = 0.003;
    masterLimiter.release.value = 0.12;

    // 6. Real-Time Oscilloscope Analyser & Live Recorder Destination
    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 1024;
    analyserNode.smoothingTimeConstant = 0.75;

    if (typeof audioCtx.createMediaStreamDestination === 'function') {
      recorderDestNode = audioCtx.createMediaStreamDestination();
    }

    // Connect Master Signal Path:
    bellowsExpressionFilter.connect(brassSaturationShaper);
    brassSaturationShaper.connect(masterBellowsGain);

    masterBellowsGain.connect(dryGainNode);
    masterBellowsGain.connect(cabinetConvolver);
    cabinetConvolver.connect(wetReverbGain);

    dryGainNode.connect(masterLimiter);
    wetReverbGain.connect(masterLimiter);

    masterLimiter.connect(analyserNode);
    analyserNode.connect(audioCtx.destination);
    if (recorderDestNode) {
      masterLimiter.connect(recorderDestNode);
    }

    // 7. Global Tremolo Baffle LFO (5.8 Hz air modulation)
    tremoloLfoOsc = audioCtx.createOscillator();
    tremoloLfoOsc.type = 'sine';
    tremoloLfoOsc.frequency.value = 5.8;

    tremoloDepthGain = audioCtx.createGain();
    tremoloDepthGain.gain.value = stopState.tremolo ? 14.0 : 0.0;
    tremoloLfoOsc.connect(tremoloDepthGain);
    tremoloLfoOsc.start();

    // 8. Continuous Bellows Air-Hiss Generator
    setupContinuousAirHiss();

    syncAllDroneVoices();

    isAudioInitialized = true;
  }

  function createWhiteNoiseBuffer(ctx, durationSeconds) {
    const length = Math.floor(ctx.sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2.0 - 1.0;
    }
    return buffer;
  }

  function createBrassSaturationCurve(driveAmount) {
    const samples = 8192;
    const curve = new Float32Array(samples);
    const k = driveAmount;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x)) + 0.03 * x * x;
    }
    return curve;
  }

  function generateTeakCabinetImpulse(ctx, roomMode) {
    const sampleRate = ctx.sampleRate;
    let duration = 0.65;
    let decayRate = 5.5;

    if (roomMode === 'dry') {
      duration = 0.22;
      decayRate = 11.0;
    } else if (roomMode === 'hall') {
      duration = 1.65;
      decayRate = 2.6;
    }

    const length = Math.floor(sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * decayRate);
      const woodResonance =
        0.35 * Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t * 28) +
        0.25 * Math.sin(2 * Math.PI * 392 * t) * Math.exp(-t * 35) +
        0.18 * Math.sin(2 * Math.PI * 820 * t) * Math.exp(-t * 45);

      left[i] = ((Math.random() * 2 - 1) * env * 0.65) + woodResonance;
      right[i] = ((Math.random() * 2 - 1) * env * 0.65) - woodResonance * 0.85;
    }
    return impulse;
  }

  function updateReverbMixNodes() {
    if (!dryGainNode || !wetReverbGain) return;
    if (settings.reverbRoom === 'dry') {
      dryGainNode.gain.value = 0.92;
      wetReverbGain.gain.value = 0.14;
    } else if (settings.reverbRoom === 'room') {
      dryGainNode.gain.value = 0.82;
      wetReverbGain.gain.value = 0.34;
    } else {
      dryGainNode.gain.value = 0.72;
      wetReverbGain.gain.value = 0.56;
    }
  }

  function setupContinuousAirHiss() {
    const noiseSrc = audioCtx.createBufferSource();
    noiseSrc.buffer = sharedNoiseBuffer;
    noiseSrc.loop = true;

    const bandpass = audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1950;
    bandpass.Q.value = 2.2;

    airHissGainNode = audioCtx.createGain();
    airHissGainNode.gain.value = 0.0;

    noiseSrc.connect(bandpass);
    bandpass.connect(airHissGainNode);
    airHissGainNode.connect(masterLimiter);
    noiseSrc.start();
  }

  function triggerMechanicalTransient(type = 'keydown') {
    if (!isAudioInitialized || !audioCtx || settings.mechNoiseVolume <= 0) return;

    const now = audioCtx.currentTime;
    const mechScale = (settings.mechNoiseVolume / 100) * 0.22;

    const noise = audioCtx.createBufferSource();
    noise.buffer = sharedNoiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    if (type === 'keydown') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.Q.setValueAtTime(3.2, now);
      env.gain.setValueAtTime(mechScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
    } else if (type === 'keyup') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      env.gain.setValueAtTime(mechScale * 0.55, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
    } else if (type === 'stop') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.Q.setValueAtTime(4.5, now);
      env.gain.setValueAtTime(mechScale * 1.35, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    }

    noise.connect(filter);
    filter.connect(env);
    env.connect(masterLimiter);

    noise.start(now);
    noise.stop(now + 0.05);
  }

  /* ========================================================================
     5. FREQUENCY CALCULATION (22-SHRUTI JUST INTONATION vs 12-TET + TRANSPOSE)
     ======================================================================== */
  function computeNoteFrequency(midiNote) {
    const transposedMidi = midiNote + settings.transposeSemitones;
    const a4 = settings.concertPitch;

    const tonicC4Midi = 60 + settings.transposeSemitones;
    const tonicC4Freq = a4 * Math.pow(2, (tonicC4Midi - 69) / 12);

    if (settings.tuningSystem === '12tet') {
      return a4 * Math.pow(2, (transposedMidi - 69) / 12);
    }

    const offsetFromTonic = midiNote - 60;
    const octaveShift = Math.floor(offsetFromTonic / 12);
    const degreeIndex = ((offsetFromTonic % 12) + 12) % 12;
    const shrutiRatio = SHRUTI_RATIOS_12[degreeIndex];

    return tonicC4Freq * shrutiRatio * Math.pow(2, octaveShift);
  }

  /* ========================================================================
     6. 4-IN-1 MULTI-INSTRUMENT VOICE CLASS (HARMONIUM / CASIO / BANSURI / SITAR)
     ======================================================================== */
  class HarmoniumVoice {
    constructor(midi, isCoupledSlave = false) {
      this.midi = midi;
      this.isCoupledSlave = isCoupledSlave;
      this.baseFreq = computeNoteFrequency(midi);
      this.now = audioCtx.currentTime;
      this.instType = forceHarmoniumReedTone ? 'harmonium' : (settings.activeInstrument || 'harmonium');

      this.voiceGain = audioCtx.createGain();
      this.voiceGain.gain.setValueAtTime(0.0001, this.now);
      const targetVoiceLevel = isCoupledSlave ? 0.25 : 0.36;

      this.oscillators = [];
      this.reedGains = {};

      if (this.instType === 'casio') {
        this.voiceGain.gain.linearRampToValueAtTime(targetVoiceLevel * 1.25, this.now + 0.01);
        this.voiceGain.gain.exponentialRampToValueAtTime(targetVoiceLevel * 0.95, this.now + 0.18);

        this.createReedBank('bass', {
          freqMultiplier: 0.5,
          detuneCents: 0.0,
          type: 'square',
          filterType: 'lowpass',
          filterFreq: 1350,
          filterQ: 2.2,
          gainLevel: 0.36
        });
        this.createReedBank('male', {
          freqMultiplier: 1.0,
          detuneCents: -4.5,
          type: 'sawtooth',
          filterType: 'bandpass',
          filterFreq: 2150,
          filterQ: 1.6,
          gainLevel: 0.68
        });
        this.createReedBank('female', {
          freqMultiplier: 1.0,
          detuneCents: 4.5,
          type: 'square',
          filterType: 'peaking',
          filterFreq: 2950,
          filterQ: 2.2,
          gainLevel: 0.58
        });
      } else if (this.instType === 'bansuri') {
        this.voiceGain.gain.exponentialRampToValueAtTime(targetVoiceLevel * 1.2, this.now + 0.055);

        this.createReedBank('male', {
          freqMultiplier: 1.0,
          detuneCents: 0.0,
          type: 'sine',
          filterType: 'lowpass',
          filterFreq: 2200,
          filterQ: 0.9,
          gainLevel: 0.85
        });
        this.createReedBank('female', {
          freqMultiplier: 2.0,
          detuneCents: 2.0,
          type: 'triangle',
          filterType: 'lowpass',
          filterFreq: 2800,
          filterQ: 1.1,
          gainLevel: 0.32
        });
        this.addBansuriBreathChiff();
      } else if (this.instType === 'sitar') {
        this.voiceGain.gain.linearRampToValueAtTime(targetVoiceLevel * 1.4, this.now + 0.006);
        this.voiceGain.gain.exponentialRampToValueAtTime(targetVoiceLevel * 0.65, this.now + 2.4);

        this.createReedBank('bass', {
          freqMultiplier: 0.5,
          detuneCents: 0.0,
          type: 'sawtooth',
          filterType: 'lowpass',
          filterFreq: 1600,
          filterQ: 1.8,
          gainLevel: 0.44
        });
        this.createReedBank('male', {
          freqMultiplier: 1.0,
          detuneCents: 0.0,
          type: 'sawtooth',
          filterType: 'bandpass',
          filterFreq: 2450,
          filterQ: 2.2,
          gainLevel: 0.74
        });
        this.createReedBank('female', {
          freqMultiplier: 2.0,
          detuneCents: 5.5,
          type: 'sawtooth',
          filterType: 'peaking',
          filterFreq: 3500,
          filterQ: 2.8,
          gainLevel: 0.48
        });
      } else {
        this.voiceGain.gain.exponentialRampToValueAtTime(targetVoiceLevel, this.now + 0.02);

        this.createReedBank('bass', {
          freqMultiplier: 0.5,
          detuneCents: -1.2,
          type: 'sawtooth',
          filterType: 'lowpass',
          filterFreq: 850,
          filterQ: 1.1,
          gainLevel: stopState.bass ? 0.44 : 0.0
        });

        this.createReedBank('male', {
          freqMultiplier: 1.0,
          detuneCents: 0.0,
          type: 'sawtooth',
          filterType: 'bandpass',
          filterFreq: 1400,
          filterQ: 0.95,
          gainLevel: stopState.male ? 0.62 : 0.0
        });

        this.createReedBank('malePulse', {
          freqMultiplier: 1.0,
          detuneCents: 0.6,
          type: 'square',
          filterType: 'lowpass',
          filterFreq: 2100,
          filterQ: 0.7,
          gainLevel: stopState.male ? 0.24 : 0.0
        });

        this.createReedBank('female', {
          freqMultiplier: 1.0,
          detuneCents: settings.femaleDetuneCents,
          type: 'sawtooth',
          filterType: 'peaking',
          filterFreq: 2400,
          filterQ: 1.4,
          gainLevel: stopState.female ? 0.52 : 0.0
        });
      }

      this.voiceGain.connect(bellowsExpressionFilter);
    }

    addBansuriBreathChiff() {
      if (!sharedNoiseBuffer) return;
      const noise = audioCtx.createBufferSource();
      noise.buffer = sharedNoiseBuffer;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(this.baseFreq * 2.0, this.now);
      bp.Q.setValueAtTime(4.0, this.now);

      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.08, this.now);
      g.gain.exponentialRampToValueAtTime(0.015, this.now + 0.09);

      noise.connect(bp);
      bp.connect(g);
      g.connect(this.voiceGain);
      noise.start(this.now);
      noise.stop(this.now + 0.12);
    }

    createReedBank(name, cfg) {
      const osc = audioCtx.createOscillator();
      osc.type = cfg.type;
      osc.frequency.setValueAtTime(this.baseFreq * cfg.freqMultiplier, this.now);

      const initialDetune = cfg.detuneCents + currentPitchBendCents + physicsState.pitchSagCents;
      osc.detune.setValueAtTime(initialDetune, this.now);

      if (tremoloDepthGain) {
        tremoloDepthGain.connect(osc.detune);
      }

      const filter = audioCtx.createBiquadFilter();
      filter.type = cfg.filterType;
      filter.frequency.setValueAtTime(cfg.filterFreq, this.now);
      filter.Q.setValueAtTime(cfg.filterQ, this.now);
      if (cfg.filterType === 'peaking') {
        filter.gain.setValueAtTime(4.5, this.now);
      }

      const reedGain = audioCtx.createGain();
      reedGain.gain.setValueAtTime(cfg.gainLevel, this.now);

      osc.connect(filter);
      filter.connect(reedGain);
      reedGain.connect(this.voiceGain);

      osc.start(this.now);

      this.oscillators.push({ osc, baseDetune: cfg.detuneCents, freqMultiplier: cfg.freqMultiplier });
      this.reedGains[name] = reedGain;
    }

    updatePitchAndDetune() {
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      this.baseFreq = computeNoteFrequency(this.midi);

      for (const item of this.oscillators) {
        item.osc.frequency.setTargetAtTime(this.baseFreq * item.freqMultiplier, now, 0.012);
        const totalDetune = item.baseDetune + currentPitchBendCents + physicsState.pitchSagCents;
        item.osc.detune.setTargetAtTime(totalDetune, now, 0.012);
      }
    }

    updateStopGains() {
      if (!audioCtx || this.instType !== 'harmonium') return;
      const now = audioCtx.currentTime;
      if (this.reedGains.bass) {
        this.reedGains.bass.gain.setTargetAtTime(stopState.bass ? 0.44 : 0.0, now, 0.02);
      }
      if (this.reedGains.male) {
        this.reedGains.male.gain.setTargetAtTime(stopState.male ? 0.62 : 0.0, now, 0.02);
      }
      if (this.reedGains.malePulse) {
        this.reedGains.malePulse.gain.setTargetAtTime(stopState.male ? 0.24 : 0.0, now, 0.02);
      }
      if (this.reedGains.female) {
        this.reedGains.female.gain.setTargetAtTime(stopState.female ? 0.52 : 0.0, now, 0.02);
      }
    }

    release() {
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const releaseTime = this.instType === 'sitar' ? 0.22 : 0.06;
      this.voiceGain.gain.cancelScheduledValues(now);
      this.voiceGain.gain.setValueAtTime(Math.max(0.0001, this.voiceGain.gain.value), now);
      this.voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + releaseTime);

      setTimeout(() => {
        for (const item of this.oscillators) {
          try {
            item.osc.stop();
            item.osc.disconnect();
          } catch (e) {}
        }
        try {
          this.voiceGain.disconnect();
        } catch (e) {}
      }, Math.ceil(releaseTime * 1000) + 30);
    }
  }

  /* ========================================================================
     7. SURPETI DRONE SYNTHESIS (SA, PA, MA CONTINUOUS REEDS)
     ======================================================================== */
  const DRONE_MIDI_MAP = {
    droneSa: 48, // Mandra Sa (C3)
    dronePa: 55, // Mandra Pa (G3)
    droneMa: 53  // Mandra Shuddha Ma (F3)
  };

  function syncAllDroneVoices() {
    if (!isAudioInitialized || !audioCtx) return;

    Object.keys(DRONE_MIDI_MAP).forEach((droneKey) => {
      const shouldPlay = stopState[droneKey];
      const existing = activeDrones.get(droneKey);

      if (shouldPlay && !existing) {
        const midi = DRONE_MIDI_MAP[droneKey];
        const freq = computeNoteFrequency(midi);
        const now = audioCtx.currentTime;

        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 2, now);
        osc2.detune.setValueAtTime(2.5, now);

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1150, now);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.08);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(bellowsExpressionFilter);

        osc1.start(now);
        osc2.start(now);

        activeDrones.set(droneKey, { osc1, osc2, gain, midi });
      } else if (!shouldPlay && existing) {
        const now = audioCtx.currentTime;
        existing.gain.gain.setTargetAtTime(0.0001, now, 0.04);
        setTimeout(() => {
          try {
            existing.osc1.stop();
            existing.osc2.stop();
            existing.gain.disconnect();
          } catch (e) {}
        }, 120);
        activeDrones.delete(droneKey);
      } else if (shouldPlay && existing) {
        const freq = computeNoteFrequency(existing.midi);
        const now = audioCtx.currentTime;
        existing.osc1.frequency.setTargetAtTime(freq, now, 0.02);
        existing.osc2.frequency.setTargetAtTime(freq * 2, now, 0.02);
      }
    });
  }

  /* ========================================================================
     8. KEY TRIGGERING, MECHANICAL OCTAVE COUPLER & POLYPHONY MANAGER
     ======================================================================== */
  const heldPrimaryMidis = new Set();
  const noteReleaseTimers = new Map();

  function startNote(midi) {
    initAudioEngine();

    if (noteReleaseTimers.has(midi)) {
      clearTimeout(noteReleaseTimers.get(midi));
      noteReleaseTimers.delete(midi);
    }

    if (settings.activeInstrument !== 'harmonium' || forceHarmoniumReedTone) {
      if (physicsState.reservoirPressure < 0.75) {
        physicsState.reservoirPressure = 0.9;
      }
    }

    if (heldPrimaryMidis.has(midi)) {
      const existingVoice = activeVoices.get(midi);
      if (existingVoice && audioCtx) {
        const now = audioCtx.currentTime;
        existingVoice.voiceGain.gain.cancelScheduledValues(now);
        existingVoice.voiceGain.gain.setValueAtTime(0.08, now);
        existingVoice.voiceGain.gain.exponentialRampToValueAtTime(0.36, now + 0.018);
      }
      triggerMechanicalTransient('keydown');
      updateTelemetryHUD(midi);
      checkTutorStepAdvance(midi);
      return;
    }

    heldPrimaryMidis.add(midi);
    triggerMechanicalTransient('keydown');

    if (!activeVoices.has(midi)) {
      activeVoices.set(midi, new HarmoniumVoice(midi, false));
    }

    const coupledMidi = midi + 12;
    if (stopState.coupler && coupledMidi <= 84 && !activeVoices.has(coupledMidi)) {
      activeVoices.set(coupledMidi, new HarmoniumVoice(coupledMidi, true));
    }

    updateKeyboardVisualState();
    updateTelemetryHUD(midi);
    checkTutorStepAdvance(midi);
  }

  function stopNote(midi) {
    if (noteReleaseTimers.has(midi)) {
      clearTimeout(noteReleaseTimers.get(midi));
      noteReleaseTimers.delete(midi);
    }
    if (!heldPrimaryMidis.has(midi)) return;
    heldPrimaryMidis.delete(midi);
    triggerMechanicalTransient('keyup');

    rebuildActiveVoicesFromHeldKeys();
    updateKeyboardVisualState();

    if (heldPrimaryMidis.size > 0) {
      const lastMidi = Array.from(heldPrimaryMidis).pop();
      updateTelemetryHUD(lastMidi);
    } else {
      clearTelemetryHUD();
    }
  }

  function playTimedMelodyNote(midi, durationMs) {
    initAudioEngine();
    injectBellowsAir(0.35);
    startNote(midi);

    const timerId = setTimeout(() => {
      noteReleaseTimers.delete(midi);
      stopNote(midi);
    }, Math.max(80, durationMs));

    noteReleaseTimers.set(midi, timerId);
  }

  /* ========================================================================
     8B. HUMAN VOCAL FORMANT CHOIR + HINDI BOL SPEECH SINGING SYNTHESIZER
     (Sings the Bhajan Melody with Human Vowel Formants + Hindi Lyric Bol!)
     ======================================================================== */
  let cachedHindiVoice = null;

  function loadHindiSpeechVoice() {
    if (typeof window.speechSynthesis === 'undefined') return;
    const voices = window.speechSynthesis.getVoices() || [];
    cachedHindiVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().includes('hi')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().includes('in')) ||
      voices[0] ||
      null;
  }

  if (typeof window.speechSynthesis !== 'undefined') {
    loadHindiSpeechVoice();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadHindiSpeechVoice;
    }
  }

  // Synthesize a warm human singing voice ("Aa / Om" Formant Filter Bank) at the exact musical Swara frequency
  function playVocalFormantSingingVoice(midi, durationMs, lyricWord = '') {
    if (!isAudioInitialized || !audioCtx) return;
    const now = audioCtx.currentTime;
    const holdSec = Math.max(0.16, durationMs / 1000);
    const freq = computeNoteFrequency(midi);

    // Glottal Vocal Cord Source (Sawtooth + Triangle + 5.5Hz Human Vocal Vibrato)
    const glottalOsc = audioCtx.createOscillator();
    const subVocalOsc = audioCtx.createOscillator();
    glottalOsc.type = 'sawtooth';
    subVocalOsc.type = 'triangle';
    glottalOsc.frequency.setValueAtTime(freq, now);
    subVocalOsc.frequency.setValueAtTime(freq, now);
    subVocalOsc.detune.setValueAtTime(4.5, now);

    const vibratoOsc = audioCtx.createOscillator();
    const vibratoGain = audioCtx.createGain();
    vibratoOsc.frequency.setValueAtTime(5.4, now);
    vibratoGain.gain.setValueAtTime(11.0, now);
    vibratoOsc.connect(vibratoGain);
    vibratoGain.connect(glottalOsc.detune);
    vibratoGain.connect(subVocalOsc.detune);

    // 3 Parallel Human Vowel Formant Resonators (F1: 750Hz, F2: 1180Hz, F3: 2550Hz for open Indian "Aa/Om" singing)
    const f1 = audioCtx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(750, now);
    f1.Q.setValueAtTime(5.5, now);

    const f2 = audioCtx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(1180, now);
    f2.Q.setValueAtTime(6.5, now);

    const f3 = audioCtx.createBiquadFilter();
    f3.type = 'bandpass';
    f3.frequency.setValueAtTime(2550, now);
    f3.Q.setValueAtTime(7.5, now);

    const vocalEnv = audioCtx.createGain();
    vocalEnv.gain.setValueAtTime(0.001, now);
    vocalEnv.gain.linearRampToValueAtTime(0.32, now + 0.035);
    vocalEnv.gain.setValueAtTime(0.28, now + Math.max(0.05, holdSec - 0.04));
    vocalEnv.gain.exponentialRampToValueAtTime(0.0001, now + holdSec + 0.05);

    glottalOsc.connect(f1);
    glottalOsc.connect(f2);
    glottalOsc.connect(f3);
    subVocalOsc.connect(f1);

    f1.connect(vocalEnv);
    f2.connect(vocalEnv);
    f3.connect(vocalEnv);

    vocalEnv.connect(masterLimiter);

    glottalOsc.start(now);
    subVocalOsc.start(now);
    vibratoOsc.start(now);

    glottalOsc.stop(now + holdSec + 0.06);
    subVocalOsc.stop(now + holdSec + 0.06);
    vibratoOsc.stop(now + holdSec + 0.06);

    // Also speak/chant the Hindi lyric word ("जय", "हनुमान", "ओम"...) pitched to the Swara!
    if (lyricWord && typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(lyricWord);
        utter.lang = 'hi-IN';
        if (cachedHindiVoice) utter.voice = cachedHindiVoice;
        const pitchRatio = Math.max(0.6, Math.min(1.8, freq / 261.63));
        utter.pitch = pitchRatio;
        utter.rate = 1.35;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  }

  function rebuildActiveVoicesFromHeldKeys() {
    const requiredMidis = new Map();
    heldPrimaryMidis.forEach((primaryMidi) => {
      requiredMidis.set(primaryMidi, false);
      const coupled = primaryMidi + 12;
      if (stopState.coupler && coupled <= 84 && !requiredMidis.has(coupled)) {
        requiredMidis.set(coupled, true);
      }
    });

    for (const [midi, voice] of activeVoices.entries()) {
      if (!requiredMidis.has(midi)) {
        voice.release();
        activeVoices.delete(midi);
      }
    }

    for (const [midi, isSlave] of requiredMidis.entries()) {
      if (!activeVoices.has(midi) && isAudioInitialized) {
        activeVoices.set(midi, new HarmoniumVoice(midi, isSlave));
      }
    }
  }

  function updateKeyboardVisualState() {
    const allKeyEls = document.querySelectorAll('.key');
    allKeyEls.forEach((keyEl) => {
      const m = parseInt(keyEl.dataset.midi, 10);
      const isPrimary = heldPrimaryMidis.has(m);
      const isCoupled = stopState.coupler && heldPrimaryMidis.has(m - 12);

      keyEl.classList.toggle('active', isPrimary);
      keyEl.classList.toggle('coupled-active', !isPrimary && isCoupled);
    });
  }

  /* ========================================================================
     9. REAL-TIME 60FPS BELLOWS FLUID PHYSICS & 4 PUMPING SENSORS
     ======================================================================== */
  const physicsState = {
    reservoirPressure: 0.0,
    bellowsPosition: 0.0,
    bellowsVelocity: 0.0,
    pitchSagCents: 0.0,
    autoPumpEnabled: false,
    micPumpEnabled: false,
    tiltPumpEnabled: false,
    isDraggingBellows: false,
    lastDragCoord: 0,
    lastTiltAngle: 0,
    currentRawTiltAngle: 0
  };

  let micStream = null;
  let micAnalyser = null;
  let micDataArray = null;

  function injectBellowsAir(amount, visualCompressionTarget = null) {
    const stiffnessFactor = 1.15 - (settings.bellowsStiffness / 150);
    const delta = Math.max(0, amount * stiffnessFactor);
    physicsState.bellowsVelocity = Math.min(1.0, physicsState.bellowsVelocity + delta * 3.5);
    physicsState.reservoirPressure = Math.min(1.0, physicsState.reservoirPressure + delta);

    if (visualCompressionTarget !== null) {
      physicsState.bellowsPosition = Math.max(0, Math.min(1, visualCompressionTarget));
    } else {
      physicsState.bellowsPosition = Math.min(1.0, physicsState.bellowsPosition + delta * 1.6);
    }
  }

  let lastPhysicsTime = performance.now();

  function runBellowsPhysicsLoop(nowTime) {
    const dt = Math.min(0.1, (nowTime - lastPhysicsTime) / 1000);
    lastPhysicsTime = nowTime;

    if (physicsState.autoPumpEnabled || gameState.isRunning || reelState.isRecordingVideo || settings.activeInstrument !== 'harmonium') {
      const targetPressure = 0.85;
      physicsState.reservoirPressure += (targetPressure - physicsState.reservoirPressure) * 6.0 * dt;
      if (physicsState.autoPumpEnabled) {
        physicsState.bellowsPosition = 0.45 + 0.28 * Math.sin(nowTime * 0.0032);
        physicsState.bellowsVelocity = 0.25;
      }
    }

    if (physicsState.micPumpEnabled && micAnalyser && micDataArray) {
      micAnalyser.getByteTimeDomainData(micDataArray);
      let sumSquares = 0;
      for (let i = 0; i < micDataArray.length; i++) {
        const norm = (micDataArray[i] - 128) / 128;
        sumSquares += norm * norm;
      }
      const rms = Math.sqrt(sumSquares / micDataArray.length);
      const threshold = (105 - settings.micSensitivity) * 0.0012;
      if (rms > threshold) {
        const blowGain = (rms - threshold) * (settings.micSensitivity / 25) * dt * 4.2;
        injectBellowsAir(blowGain);
      }
    }

    const activeStopCount =
      (stopState.bass ? 1.25 : 0) +
      (stopState.male ? 1.0 : 0) +
      (stopState.female ? 1.0 : 0);

    const activeDroneCount =
      (stopState.droneSa ? 0.65 : 0) +
      (stopState.dronePa ? 0.65 : 0) +
      (stopState.droneMa ? 0.65 : 0);

    const openValveCount = activeVoices.size * Math.max(0.35, activeStopCount * 0.45) + activeDroneCount;
    const basePassiveLeak = 0.038;
    const valveDrainRate = openValveCount * 0.048;
    const totalDrainRate = (basePassiveLeak + valveDrainRate) * settings.airLeakMultiplier;

    if (!physicsState.autoPumpEnabled && !gameState.isRunning && !reelState.isRecordingVideo) {
      physicsState.reservoirPressure = Math.max(0.0, physicsState.reservoirPressure - totalDrainRate * dt);
    }

    if (!physicsState.isDraggingBellows && !physicsState.autoPumpEnabled) {
      const springSpeed = 1.4 + (settings.bellowsStiffness / 45);
      physicsState.bellowsPosition = Math.max(0.0, physicsState.bellowsPosition - springSpeed * dt * 0.35);
    }

    physicsState.bellowsVelocity = Math.max(0.0, physicsState.bellowsVelocity - 3.2 * dt);

    const p = physicsState.reservoirPressure;

    if (p > 0.001 && p < 0.18) {
      const starveRatio = (0.18 - p) / 0.18;
      physicsState.pitchSagCents = -26.0 * (starveRatio * starveRatio);
    } else {
      physicsState.pitchSagCents = 0.0;
    }

    if (isAudioInitialized && audioCtx) {
      const now = audioCtx.currentTime;
      const anyReedStopOpen = stopState.bass || stopState.male || stopState.female || settings.activeInstrument !== 'harmonium' || forceHarmoniumReedTone;
      const anySoundAllowed = anyReedStopOpen || stopState.droneSa || stopState.dronePa || stopState.droneMa;

      const effectiveGain = (p <= 0.003 || !anySoundAllowed)
        ? 0.0
        : Math.pow(p, 0.78) * 0.95;

      masterBellowsGain.gain.setTargetAtTime(effectiveGain, now, 0.018);

      const cutoffHz = 450 + Math.pow(p, 1.1) * 4200;
      bellowsExpressionFilter.frequency.setTargetAtTime(cutoffHz, now, 0.02);

      const mechScale = settings.mechNoiseVolume / 100;
      const hissActive = (activeVoices.size > 0 || physicsState.isDraggingBellows) ? 1.0 : 0.0;
      const hissLevel = (p * 0.008 + physicsState.bellowsVelocity * 0.02) * mechScale * hissActive;
      airHissGainNode.gain.setTargetAtTime(hissLevel, now, 0.025);

      if (activeVoices.size > 0) {
        for (const voice of activeVoices.values()) {
          voice.updatePitchAndDetune();
        }
      }
    }

    renderBellowsAndGaugeUI(p, physicsState.bellowsPosition);
    renderOscilloscopeFrame();

    requestAnimationFrame(runBellowsPhysicsLoop);
  }

  /* ========================================================================
     10. UI RENDERING: BELLOWS FOLDS, PSI GAUGE & OSCILLOSCOPE CANVAS
     ======================================================================== */
  const elPressureNeedle = document.getElementById('pressure-needle');
  const elPressureBarFill = document.getElementById('pressure-bar-fill');
  const elHudPsiValue = document.getElementById('hud-psi-value');
  const elBellowsFolds = document.getElementById('bellows-folds');
  const elBellowsHandle = document.getElementById('bellows-handle');
  const elScopeCanvas = document.getElementById('hud-oscilloscope');
  const scopeCtx = elScopeCanvas ? elScopeCanvas.getContext('2d') : null;
  let scopeFrameCounter = 0;

  function renderBellowsAndGaugeUI(pressure, bellowsPos) {
    const pct = Math.round(pressure * 100);

    const angleDeg = -75 + pressure * 150;
    if (elPressureNeedle) {
      elPressureNeedle.style.transform = `translateX(-50%) rotate(${angleDeg.toFixed(1)}deg)`;
    }
    if (elPressureBarFill) {
      elPressureBarFill.style.width = `${pct}%`;
    }
    if (elHudPsiValue) {
      elHudPsiValue.textContent = `${pct}% PSI`;
    }

    if (elBellowsFolds && elBellowsHandle) {
      const scaleY = 1.0 - bellowsPos * 0.42;
      elBellowsFolds.style.transform = `scaleY(${scaleY.toFixed(3)})`;
      const paddleOffsetPx = -bellowsPos * 58;
      elBellowsHandle.style.transform = `translateY(${paddleOffsetPx.toFixed(1)}px)`;
    }
  }

  const scopeBuffer = new Uint8Array(512);

  function renderOscilloscopeFrame() {
    if (!scopeCtx || !elScopeCanvas) return;

    scopeFrameCounter++;
    if (settings.graphicsMode === 'battery' && scopeFrameCounter % 3 !== 0) return;

    const w = elScopeCanvas.width;
    const h = elScopeCanvas.height;

    scopeCtx.fillStyle = 'rgba(5, 18, 10, 0.38)';
    scopeCtx.fillRect(0, 0, w, h);

    scopeCtx.lineWidth = 1.8;
    scopeCtx.strokeStyle = '#3bff9d';
    scopeCtx.beginPath();

    const hasSignal = isAudioInitialized && analyserNode && (
      activeVoices.size > 0 ||
      vocalMicEnabled ||
      tanpuraState.isPlaying ||
      tablaState.isPlaying ||
      rhythmPadState.activeLoop !== null ||
      djStudioState.activeLoops.size > 0
    );
    if (!hasSignal) {
      scopeCtx.moveTo(0, h / 2);
      scopeCtx.lineTo(w, h / 2);
      scopeCtx.stroke();
      return;
    }

    analyserNode.getByteTimeDomainData(scopeBuffer);
    const sliceWidth = w / scopeBuffer.length;
    let x = 0;

    for (let i = 0; i < scopeBuffer.length; i++) {
      const v = scopeBuffer[i] / 128.0;
      const y = (v * h) / 2;
      if (i === 0) {
        scopeCtx.moveTo(x, y);
      } else {
        scopeCtx.lineTo(x, y);
      }
      x += sliceWidth;
    }

    scopeCtx.stroke();
  }

  /* ========================================================================
     11. TELEMETRY HUD UPDATES (ACTIVE SWARA & EXACT FREQUENCY HZ)
     ======================================================================== */
  const elHudSwara = document.getElementById('hud-active-swara');
  const elHudFreq = document.getElementById('hud-active-freq');
  let lastActiveSwaraText = 'सा (C4)';
  let lastActiveFreqText = '261.6 Hz';

  function updateTelemetryHUD(midi) {
    const keyEl = document.querySelector(`.key[data-midi="${midi}"]`);
    const freq = computeNoteFrequency(midi) * Math.pow(2, currentPitchBendCents / 1200);

    if (keyEl && elHudSwara) {
      const sargam = keyEl.dataset.sargam || '';
      const note = keyEl.dataset.note || '';
      lastActiveSwaraText = `${sargam} (${note})`;
      elHudSwara.textContent = lastActiveSwaraText;
    }
    if (elHudFreq) {
      lastActiveFreqText = `${freq.toFixed(1)} Hz`;
      elHudFreq.textContent = lastActiveFreqText;
    }
  }

  function clearTelemetryHUD() {
    if (elHudSwara) elHudSwara.textContent = '—';
    if (elHudFreq) elHudFreq.textContent = '0.0 Hz';
  }

  /* ========================================================================
     12. MULTI-TOUCH POINTER MATRIX, GLISSANDO (MEEND) & KAN-SWAR RIBBON
     ======================================================================== */
  const pointerToKeyMap = new Map();

  function setupKeyboardMultiTouch() {
    const keyboardEl = document.getElementById('harmonium-keyboard');
    const viewportEl = document.getElementById('keyboard-viewport');
    if (!keyboardEl || !viewportEl) return;

    viewportEl.classList.add('scroll-locked');

    keyboardEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      initAudioEngine();
      try {
        keyboardEl.setPointerCapture(e.pointerId);
      } catch (err) {}

      const keyEl = findKeyElementAtPoint(e.clientX, e.clientY);
      if (keyEl) {
        const midi = parseInt(keyEl.dataset.midi, 10);
        const startVerticalCoord = isPortraitRotatedMode() ? e.clientX : e.clientY;
        pointerToKeyMap.set(e.pointerId, { midi, startCoord: startVerticalCoord });
        startNote(midi);
      }
    });

    keyboardEl.addEventListener('pointermove', (e) => {
      if (!pointerToKeyMap.has(e.pointerId)) return;
      e.preventDefault();

      const tracked = pointerToKeyMap.get(e.pointerId);
      const keyEl = findKeyElementAtPoint(e.clientX, e.clientY);

      const currentVerticalCoord = isPortraitRotatedMode() ? e.clientX : e.clientY;
      const deltaV = tracked.startCoord - currentVerticalCoord;
      const verticalBend = Math.max(-100, Math.min(100, deltaV * 1.4));
      setPitchBendCents(verticalBend);

      if (keyEl) {
        const newMidi = parseInt(keyEl.dataset.midi, 10);
        if (newMidi !== tracked.midi) {
          const oldMidi = tracked.midi;
          tracked.midi = newMidi;
          tracked.startCoord = currentVerticalCoord;

          if (!isMidiHeldByAnotherPointer(oldMidi, e.pointerId)) {
            stopNote(oldMidi);
          }
          startNote(newMidi);
        }
      }
    });

    const handlePointerRelease = (e) => {
      if (!pointerToKeyMap.has(e.pointerId)) return;
      const tracked = pointerToKeyMap.get(e.pointerId);
      pointerToKeyMap.delete(e.pointerId);

      if (!isMidiHeldByAnotherPointer(tracked.midi, e.pointerId)) {
        stopNote(tracked.midi);
      }

      if (pointerToKeyMap.size === 0) {
        setPitchBendCents(0);
      }
    };

    keyboardEl.addEventListener('pointerup', handlePointerRelease);
    keyboardEl.addEventListener('pointercancel', handlePointerRelease);
  }

  function findKeyElementAtPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    return el.closest('.key');
  }

  function isMidiHeldByAnotherPointer(midi, excludePointerId) {
    for (const [pid, data] of pointerToKeyMap.entries()) {
      if (pid !== excludePointerId && data.midi === midi) return true;
    }
    return false;
  }

  function setupMeendRibbon() {
    const ribbon = document.getElementById('meend-touch-strip');
    if (!ribbon) return;

    let ribbonPointerId = null;

    const updateRibbonFromEvent = (e) => {
      const rect = ribbon.getBoundingClientRect();
      let norm = 0.5;
      if (isPortraitRotatedMode()) {
        norm = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      } else {
        norm = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      }
      const cents = (norm - 0.5) * 200;
      setPitchBendCents(cents);
    };

    ribbon.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ribbonPointerId = e.pointerId;
      try {
        ribbon.setPointerCapture(e.pointerId);
      } catch (err) {}
      updateRibbonFromEvent(e);
    });

    ribbon.addEventListener('pointermove', (e) => {
      if (e.pointerId !== ribbonPointerId) return;
      updateRibbonFromEvent(e);
    });

    const releaseRibbon = (e) => {
      if (e.pointerId !== ribbonPointerId) return;
      ribbonPointerId = null;
      setPitchBendCents(0);
    };

    ribbon.addEventListener('pointerup', releaseRibbon);
    ribbon.addEventListener('pointercancel', releaseRibbon);
  }

  function setPitchBendCents(cents) {
    currentPitchBendCents = Math.max(-100, Math.min(100, cents));
    const thumb = document.getElementById('meend-thumb-indicator');
    if (thumb) {
      const pct = 50 + (currentPitchBendCents / 200) * 100;
      thumb.style.left = `${pct.toFixed(1)}%`;
    }
    for (const voice of activeVoices.values()) {
      voice.updatePitchAndDetune();
    }
    if (heldPrimaryMidis.size > 0) {
      const lastMidi = Array.from(heldPrimaryMidis).pop();
      updateTelemetryHUD(lastMidi);
    }
  }

  /* ========================================================================
     13. BELLOWS PADDLE TOUCH, MIC BLOW & DEVICE TILT SENSORS
     ======================================================================== */
  function setupBellowsControls() {
    const chamber = document.getElementById('bellows-touch-zone');
    const modeTag = document.getElementById('bellows-mode-indicator');
    const btnAuto = document.getElementById('btn-pump-auto');
    const btnMic = document.getElementById('btn-pump-mic');
    const btnTilt = document.getElementById('btn-pump-tilt');

    if (chamber) {
      let activePumpPointer = null;

      chamber.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        initAudioEngine();
        activePumpPointer = e.pointerId;
        physicsState.isDraggingBellows = true;
        physicsState.lastDragCoord = isPortraitRotatedMode() ? e.clientX : e.clientY;
        try {
          chamber.setPointerCapture(e.pointerId);
        } catch (err) {}

        injectBellowsAir(0.16);
      });

      chamber.addEventListener('pointermove', (e) => {
        if (e.pointerId !== activePumpPointer) return;
        e.preventDefault();

        const rect = chamber.getBoundingClientRect();
        const currCoord = isPortraitRotatedMode() ? e.clientX : e.clientY;
        const dCoord = Math.abs(currCoord - physicsState.lastDragCoord);
        physicsState.lastDragCoord = currCoord;

        let normPos = 0.5;
        let spanSize = 120;
        if (isPortraitRotatedMode()) {
          spanSize = Math.max(80, rect.width);
          normPos = Math.max(0, Math.min(1, (e.clientX - rect.left) / spanSize));
        } else {
          spanSize = Math.max(80, rect.height);
          normPos = 1.0 - Math.max(0, Math.min(1, (e.clientY - rect.top) / spanSize));
        }

        const airMoved = (dCoord / spanSize) * 0.68;
        injectBellowsAir(airMoved, normPos);
      });

      const endBellowsDrag = (e) => {
        if (e.pointerId !== activePumpPointer) return;
        activePumpPointer = null;
        physicsState.isDraggingBellows = false;
      };

      chamber.addEventListener('pointerup', endBellowsDrag);
      chamber.addEventListener('pointercancel', endBellowsDrag);
    }

    if (btnAuto) {
      btnAuto.addEventListener('click', () => {
        initAudioEngine();
        physicsState.autoPumpEnabled = !physicsState.autoPumpEnabled;
        btnAuto.setAttribute('aria-pressed', String(physicsState.autoPumpEnabled));
        updateBellowsModeLabel(modeTag);
      });
    }

    if (btnMic) {
      btnMic.addEventListener('click', async () => {
        initAudioEngine();
        if (!physicsState.micPumpEnabled) {
          try {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            const micSource = audioCtx.createMediaStreamSource(micStream);
            micAnalyser = audioCtx.createAnalyser();
            micAnalyser.fftSize = 256;
            micDataArray = new Uint8Array(micAnalyser.frequencyBinCount);
            micSource.connect(micAnalyser);

            physicsState.micPumpEnabled = true;
            btnMic.setAttribute('aria-pressed', 'true');
          } catch (err) {
            alert('Microphone permission is required for Mic Blow bellows pumping.');
            physicsState.micPumpEnabled = false;
            btnMic.setAttribute('aria-pressed', 'false');
          }
        } else {
          if (micStream) {
            micStream.getTracks().forEach((t) => t.stop());
            micStream = null;
          }
          physicsState.micPumpEnabled = false;
          btnMic.setAttribute('aria-pressed', 'false');
        }
        updateBellowsModeLabel(modeTag);
      });
    }

    if (btnTilt) {
      btnTilt.addEventListener('click', async () => {
        initAudioEngine();
        if (!physicsState.tiltPumpEnabled) {
          if (
            typeof DeviceOrientationEvent !== 'undefined' &&
            typeof DeviceOrientationEvent.requestPermission === 'function'
          ) {
            try {
              const perm = await DeviceOrientationEvent.requestPermission();
              if (perm !== 'granted') return;
            } catch (e) {}
          }
          physicsState.tiltPumpEnabled = true;
          btnTilt.setAttribute('aria-pressed', 'true');
        } else {
          physicsState.tiltPumpEnabled = false;
          btnTilt.setAttribute('aria-pressed', 'false');
        }
        updateBellowsModeLabel(modeTag);
      });
    }

    window.addEventListener('deviceorientation', (e) => {
      const tiltVal = (e.gamma !== null ? e.gamma : e.beta) || 0;
      physicsState.currentRawTiltAngle = tiltVal;

      const tiltReadout = document.getElementById('tilt-angle-readout');
      if (tiltReadout) {
        const calibrated = tiltVal - settings.tiltNeutralAngle;
        tiltReadout.textContent = `Tilt Angle: ${calibrated.toFixed(1)}°`;
      }

      if (!physicsState.tiltPumpEnabled) return;
      const deltaAngle = Math.abs(tiltVal - physicsState.lastTiltAngle);
      physicsState.lastTiltAngle = tiltVal;

      if (deltaAngle > 0.35 && deltaAngle < 25) {
        injectBellowsAir(deltaAngle * 0.018);
      }
    });
  }

  function updateBellowsModeLabel(modeTag) {
    if (!modeTag) return;
    if (physicsState.autoPumpEnabled) {
      modeTag.textContent = 'AUTO-PUMP ON';
    } else if (physicsState.micPumpEnabled) {
      modeTag.textContent = 'MIC BLOW SENSOR';
    } else if (physicsState.tiltPumpEnabled) {
      modeTag.textContent = 'TILT ROCK SENSOR';
    } else {
      modeTag.textContent = 'TOUCH PUMP';
    }
  }

  /* ========================================================================
     14. 7 PULL-STOPS, MECHANICAL COUPLER & SCALE-CHANGER CONTROLS
     ======================================================================== */
  function setupCabinetStopsAndMechanics() {
    const stopButtons = [
      { id: 'stop-bass', key: 'bass' },
      { id: 'stop-male', key: 'male' },
      { id: 'stop-female', key: 'female' },
      { id: 'stop-tremolo', key: 'tremolo' },
      { id: 'stop-drone-sa', key: 'droneSa' },
      { id: 'stop-drone-pa', key: 'dronePa' },
      { id: 'stop-drone-ma', key: 'droneMa' }
    ];

    stopButtons.forEach(({ id, key }) => {
      const btn = document.getElementById(id);
      if (!btn) return;

      btn.addEventListener('click', () => {
        initAudioEngine();
        stopState[key] = !stopState[key];
        const active = stopState[key];

        btn.classList.toggle('pulled', active);
        btn.setAttribute('aria-pressed', String(active));
        triggerMechanicalTransient('stop');

        if (key === 'tremolo' && tremoloDepthGain && audioCtx) {
          tremoloDepthGain.gain.setTargetAtTime(active ? 14.0 : 0.0, audioCtx.currentTime, 0.03);
        } else if (key.startsWith('drone')) {
          syncAllDroneVoices();
        } else {
          for (const voice of activeVoices.values()) {
            voice.updateStopGains();
          }
        }
      });
    });

    const btnCoupler = document.getElementById('btn-coupler-toggle');
    if (btnCoupler) {
      btnCoupler.addEventListener('click', () => {
        initAudioEngine();
        stopState.coupler = !stopState.coupler;
        btnCoupler.classList.toggle('active', stopState.coupler);
        btnCoupler.setAttribute('aria-pressed', String(stopState.coupler));
        triggerMechanicalTransient('stop');
        rebuildActiveVoicesFromHeldKeys();
        updateKeyboardVisualState();
      });
    }

    const sliderScale = document.getElementById('slider-scale-changer');
    const btnScaleDown = document.getElementById('btn-scale-down');
    const btnScaleUp = document.getElementById('btn-scale-up');

    const applyScaleTranspose = (newVal) => {
      const clamped = Math.max(-4, Math.min(4, parseInt(newVal, 10) || 0));
      settings.transposeSemitones = clamped;
      saveSettings();

      if (sliderScale) sliderScale.value = String(clamped);
      const modalSlider = document.getElementById('slider-modal-transpose');
      if (modalSlider) modalSlider.value = String(clamped);

      const scaleLabel = SCALE_CHANGER_NAMES[String(clamped)] || 'Safed 1 (C)';
      const hudLabel = document.getElementById('hud-scale-label');
      const modalOut = document.getElementById('out-modal-transpose');
      const surRef = document.getElementById('sur-scale-ref');
      if (hudLabel) hudLabel.textContent = scaleLabel;
      if (modalOut) modalOut.textContent = `${clamped >= 0 ? '+' : ''}${clamped} (${scaleLabel})`;
      if (surRef) surRef.textContent = `Tonic: ${scaleLabel}`;

      triggerMechanicalTransient('stop');
      for (const voice of activeVoices.values()) {
        voice.updatePitchAndDetune();
      }
      syncAllDroneVoices();
      if (tanpuraState.isPlaying) {
        updateTanpuraFrequencies();
      }
    };

    if (sliderScale) {
      sliderScale.addEventListener('input', (e) => applyScaleTranspose(e.target.value));
    }
    if (btnScaleDown) {
      btnScaleDown.addEventListener('click', () => applyScaleTranspose(settings.transposeSemitones - 1));
    }
    if (btnScaleUp) {
      btnScaleUp.addEventListener('click', () => applyScaleTranspose(settings.transposeSemitones + 1));
    }
  }

  /* ========================================================================
     15. SAPTAK VIEWPORT JUMP, QUICK RAGA GUIDE & BIG-KEYS CONCERT MODE
     ======================================================================== */
  function setupKeyboardNavigation() {
    const viewport = document.getElementById('keyboard-viewport');
    const btnMandra = document.getElementById('btn-scroll-mandra');
    const btnMadhya = document.getElementById('btn-scroll-madhya');
    const btnTaar = document.getElementById('btn-scroll-taar');
    const btnLock = document.getElementById('btn-lock-scroll');
    const selectQuickRaga = document.getElementById('quick-raga-select');
    const btnToggleDeck = document.getElementById('btn-toggle-deck');

    const scrollToSaptak = (saptak, activeBtn) => {
      if (!viewport) return;
      const targetKey = document.querySelector(`.key[data-saptak="${saptak}"]`);
      if (targetKey && settings.keyZoomPx > 38) {
        viewport.scrollTo({
          left: Math.max(0, targetKey.offsetLeft - 16),
          behavior: 'smooth'
        });
      }
      [btnMandra, btnMadhya, btnTaar].forEach((b) => b && b.classList.remove('active'));
      if (activeBtn) activeBtn.classList.add('active');
    };

    if (btnMandra) btnMandra.addEventListener('click', () => scrollToSaptak('mandra', btnMandra));
    if (btnMadhya) btnMadhya.addEventListener('click', () => scrollToSaptak('madhya', btnMadhya));
    if (btnTaar) btnTaar.addEventListener('click', () => scrollToSaptak('taar', btnTaar));

    if (btnLock && viewport) {
      btnLock.addEventListener('click', () => {
        const locked = viewport.classList.toggle('scroll-locked');
        btnLock.classList.toggle('locked', locked);
        btnLock.setAttribute('aria-pressed', String(locked));
        btnLock.innerHTML = locked ? '&#128274; GLISSANDO LOCKED' : '&#128275; SCROLL UNLOCKED';
      });
    }

    if (selectQuickRaga) {
      selectQuickRaga.addEventListener('change', (e) => {
        const ragaKey = e.target.value;
        applyQuickRagaScaleGuide(ragaKey);
      });
    }

    if (btnToggleDeck) {
      btnToggleDeck.addEventListener('click', () => {
        const isBig = document.body.classList.toggle('big-keys-mode');
        btnToggleDeck.setAttribute('aria-pressed', String(isBig));
        btnToggleDeck.innerHTML = isBig ? '&#8597; SHOW STOPS' : '&#8597; BIG KEYS';
      });
    }
  }

  function applyQuickRagaScaleGuide(ragaKey) {
    const allKeys = document.querySelectorAll('.key');
    const degrees = RAGA_SWARA_DEGREES[ragaKey];

    if (!degrees || ragaKey === 'none') {
      document.body.classList.remove('raga-guide-active');
      if (!tutorState.isTutorActive) {
        allKeys.forEach((k) => k.classList.remove('raga-allowed'));
      }
      return;
    }

    document.body.classList.add('raga-guide-active');
    allKeys.forEach((keyEl) => {
      const swaraIdx = parseInt(keyEl.dataset.swaraIndex, 10);
      const isAllowed = degrees.includes(swaraIdx);
      keyEl.classList.toggle('raga-allowed', isAllowed);
    });
  }

  /* ========================================================================
     16. ACCOMPANIMENT GENERATOR: ELECTRONIC TANPURA & TEENTAL TABLA
     ======================================================================== */
  const tanpuraState = {
    isPlaying: false,
    timerId: null,
    stepIndex: 0
  };

  const tablaState = {
    isPlaying: false,
    bpm: 120,
    timerId: null,
    beatIndex: 0
  };

  function setupAccompanimentGenerators() {
    const btnTanpura = document.getElementById('btn-tanpura-toggle');
    const btnTabla = document.getElementById('btn-tabla-toggle');
    const btnBpmDown = document.getElementById('btn-bpm-down');
    const btnBpmUp = document.getElementById('btn-bpm-up');
    const bpmDisplay = document.getElementById('hud-bpm-display');
    const padBpmDisplay = document.getElementById('pad-bpm-display');

    if (btnTanpura) {
      btnTanpura.addEventListener('click', () => {
        initAudioEngine();
        tanpuraState.isPlaying = !tanpuraState.isPlaying;
        btnTanpura.setAttribute('aria-pressed', String(tanpuraState.isPlaying));

        const refBtn = document.getElementById('btn-sur-ref-sa');
        if (refBtn) refBtn.setAttribute('aria-pressed', String(tanpuraState.isPlaying));

        if (tanpuraState.isPlaying) {
          tanpuraState.stepIndex = 0;
          pluckNextTanpuraString();
          tanpuraState.timerId = setInterval(pluckNextTanpuraString, 950);
        } else {
          clearInterval(tanpuraState.timerId);
          tanpuraState.timerId = null;
        }
      });
    }

    if (btnTabla) {
      btnTabla.addEventListener('click', () => {
        initAudioEngine();
        tablaState.isPlaying = !tablaState.isPlaying;
        btnTabla.setAttribute('aria-pressed', String(tablaState.isPlaying));

        if (tablaState.isPlaying) {
          tablaState.beatIndex = 0;
          restartTablaLoop();
        } else {
          clearInterval(tablaState.timerId);
          tablaState.timerId = null;
        }
      });
    }

    const updateBpm = (delta) => {
      tablaState.bpm = Math.max(50, Math.min(240, tablaState.bpm + delta));
      if (bpmDisplay) {
        bpmDisplay.innerHTML = `${tablaState.bpm} <small>BPM</small>`;
      }
      if (padBpmDisplay) {
        padBpmDisplay.innerHTML = `${tablaState.bpm} <small>BPM</small>`;
      }
      if (tablaState.isPlaying) {
        restartTablaLoop();
      }
      if (rhythmPadState.activeLoop) {
        restartRhythmPadLoop(rhythmPadState.activeLoop);
      }
      if (djStudioState.activeLoops.size > 0) {
        restartDjQuantizedSequencer();
      }
    };

    if (btnBpmDown) btnBpmDown.addEventListener('click', () => updateBpm(-5));
    if (btnBpmUp) btnBpmUp.addEventListener('click', () => updateBpm(5));

    const btnPadBpmDown = document.getElementById('btn-pad-bpm-down');
    const btnPadBpmUp = document.getElementById('btn-pad-bpm-up');
    if (btnPadBpmDown) btnPadBpmDown.addEventListener('click', () => updateBpm(-5));
    if (btnPadBpmUp) btnPadBpmUp.addEventListener('click', () => updateBpm(5));
  }

  function pluckNextTanpuraString() {
    if (!isAudioInitialized || !audioCtx || !tanpuraState.isPlaying) return;

    const patternMidis = [55, 60, 60, 48];
    const midi = patternMidis[tanpuraState.stepIndex % 4];
    tanpuraState.stepIndex++;

    const freq = computeNoteFrequency(midi);
    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.001, now);

    const jawariFilter = audioCtx.createBiquadFilter();
    jawariFilter.type = 'bandpass';
    jawariFilter.frequency.setValueAtTime(freq * 3.5, now);
    jawariFilter.Q.setValueAtTime(1.8, now);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 2.6);

    osc1.connect(jawariFilter);
    osc2.connect(jawariFilter);
    jawariFilter.connect(env);
    env.connect(masterLimiter);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.65);
    osc2.stop(now + 2.65);
  }

  function updateTanpuraFrequencies() {}

  function restartTablaLoop() {
    if (tablaState.timerId) clearInterval(tablaState.timerId);
    const intervalMs = (60 / tablaState.bpm) * 1000;
    triggerTablaBol();
    tablaState.timerId = setInterval(triggerTablaBol, intervalMs);
  }

  function triggerTablaBol() {
    if (!isAudioInitialized || !audioCtx || !tablaState.isPlaying) return;

    const beat = tablaState.beatIndex % 16;
    tablaState.beatIndex++;

    const now = audioCtx.currentTime;
    const isSam = beat === 0;
    const isKhali = beat >= 8 && beat <= 11;

    const dayanFreq = computeNoteFrequency(60);
    const dayanOsc = audioCtx.createOscillator();
    const dayanGain = audioCtx.createGain();
    dayanOsc.type = 'triangle';
    dayanOsc.frequency.setValueAtTime(dayanFreq * (isSam ? 1.02 : 1.0), now);
    dayanOsc.frequency.exponentialRampToValueAtTime(dayanFreq, now + 0.06);

    dayanGain.gain.setValueAtTime(isSam ? 0.24 : 0.14, now);
    dayanGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    dayanOsc.connect(dayanGain);
    dayanGain.connect(masterLimiter);
    dayanOsc.start(now);
    dayanOsc.stop(now + 0.25);

    if (!isKhali) {
      const bayanOsc = audioCtx.createOscillator();
      const bayanGain = audioCtx.createGain();
      bayanOsc.type = 'sine';
      bayanOsc.frequency.setValueAtTime(108, now);
      bayanOsc.frequency.exponentialRampToValueAtTime(66, now + 0.19);

      bayanGain.gain.setValueAtTime(isSam ? 0.32 : 0.22, now);
      bayanGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      bayanOsc.connect(bayanGain);
      bayanGain.connect(masterLimiter);
      bayanOsc.start(now);
      bayanOsc.stop(now + 0.29);
    }
  }

  /* ========================================================================
     17. DUAL-STREAM LIVE STUDIO RECORDER (HARMONIUM + SINGING VOCAL MIC)
     ======================================================================== */
  let mediaRecorder = null;
  let recordedChunks = [];
  let isRecording = false;
  let recStartTime = 0;
  let recTimerInterval = null;
  let lastRecordedBlobUrl = null;
  let previewAudioEl = null;

  async function enableVocalSingingMic() {
    initAudioEngine();
    if (vocalMicEnabled && vocalMicStream) return true;

    try {
      vocalMicStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: true,
          autoGainControl: false
        },
        video: false
      });

      vocalMicSource = audioCtx.createMediaStreamSource(vocalMicStream);

      vocalHighpassFilter = audioCtx.createBiquadFilter();
      vocalHighpassFilter.type = 'highpass';
      vocalHighpassFilter.frequency.value = 85;

      vocalMicGainNode = audioCtx.createGain();
      vocalMicGainNode.gain.value = (settings.vocalGain || 85) / 100;

      vocalMicSource.connect(vocalHighpassFilter);
      vocalHighpassFilter.connect(vocalMicGainNode);

      if (recorderDestNode) {
        vocalMicGainNode.connect(recorderDestNode);
      }

      vocalMicEnabled = true;
      return true;
    } catch (err) {
      alert('Microphone permission is required to record your Singing Voice along with the Harmonium.');
      vocalMicEnabled = false;
      return false;
    }
  }

  function disableVocalSingingMic() {
    if (vocalMicStream) {
      vocalMicStream.getTracks().forEach((t) => t.stop());
      vocalMicStream = null;
    }
    if (vocalMicSource) {
      try { vocalMicSource.disconnect(); } catch (e) {}
      vocalMicSource = null;
    }
    if (vocalMicGainNode) {
      try { vocalMicGainNode.disconnect(); } catch (e) {}
      vocalMicGainNode = null;
    }
    vocalMicEnabled = false;
  }

  function setupStudioRecorder() {
    const btnVocal = document.getElementById('btn-vocal-toggle');
    const btnRec = document.getElementById('btn-record-toggle');
    const btnPlay = document.getElementById('btn-record-play');
    const linkDownload = document.getElementById('btn-record-download');
    const elTimer = document.getElementById('rec-timer');
    const elRecLabel = document.getElementById('rec-btn-label');

    if (btnVocal) {
      btnVocal.addEventListener('click', async () => {
        if (!vocalMicEnabled) {
          const ok = await enableVocalSingingMic();
          btnVocal.setAttribute('aria-pressed', String(ok));
        } else {
          disableVocalSingingMic();
          btnVocal.setAttribute('aria-pressed', 'false');
        }
      });
    }

    if (!btnRec) return;

    btnRec.addEventListener('click', async () => {
      initAudioEngine();

      if (!isRecording) {
        if (!recorderDestNode || typeof MediaRecorder === 'undefined') {
          alert('MediaRecorder API is not supported in this browser.');
          return;
        }

        if (vocalMicEnabled && !vocalMicStream) {
          await enableVocalSingingMic();
        }

        recordedChunks = [];
        let mimeType = 'audio/webm';
        if (MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported('audio/webm')) {
          mimeType = MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
        }

        mediaRecorder = mimeType
          ? new MediaRecorder(recorderDestNode.stream, { mimeType })
          : new MediaRecorder(recorderDestNode.stream);

        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunks.push(ev.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          if (lastRecordedBlobUrl) URL.revokeObjectURL(lastRecordedBlobUrl);
          lastRecordedBlobUrl = URL.createObjectURL(blob);

          if (btnPlay) btnPlay.disabled = false;
          if (linkDownload) {
            linkDownload.href = lastRecordedBlobUrl;
            const ext = (mediaRecorder.mimeType || '').includes('mp4') ? 'm4a' : 'webm';
            const modeTag = vocalMicEnabled ? 'vocal-plus-harmonium' : 'harmonium';
            linkDownload.download = `sur-sangam-${modeTag}-${Date.now()}.${ext}`;
            linkDownload.classList.remove('disabled');
          }
        };

        mediaRecorder.start(200);
        isRecording = true;
        recStartTime = Date.now();
        btnRec.setAttribute('aria-pressed', 'true');
        if (elRecLabel) elRecLabel.textContent = 'STOP';

        recTimerInterval = setInterval(() => {
          const secTotal = Math.floor((Date.now() - recStartTime) / 1000);
          const mins = String(Math.floor(secTotal / 60)).padStart(2, '0');
          const secs = String(secTotal % 60).padStart(2, '0');
          if (elTimer) elTimer.textContent = `${mins}:${secs}`;
        }, 500);
      } else {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
        isRecording = false;
        clearInterval(recTimerInterval);
        btnRec.setAttribute('aria-pressed', 'false');
        if (elRecLabel) elRecLabel.textContent = 'REC';
      }
    });

    if (btnPlay) {
      btnPlay.addEventListener('click', () => {
        if (!lastRecordedBlobUrl) return;
        if (previewAudioEl) {
          previewAudioEl.pause();
          previewAudioEl = null;
        }
        previewAudioEl = new Audio(lastRecordedBlobUrl);
        previewAudioEl.play();
      });
    }
  }

  /* ========================================================================
     18. PRO-SETTINGS MODAL CONTROLLER & LOCALSTORAGE PERSISTENCE
     ======================================================================== */
  function setupSettingsModal() {
    const modal = document.getElementById('modal-settings');
    const btnOpen = document.getElementById('btn-open-settings');
    const btnClose = document.getElementById('btn-close-settings');
    const btnReset = document.getElementById('btn-reset-settings');

    if (btnOpen && modal) {
      btnOpen.addEventListener('click', () => modal.classList.remove('hidden'));
    }
    if (btnClose && modal) {
      btnClose.addEventListener('click', () => modal.classList.add('hidden'));
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    }

    const selectTuning = document.getElementById('select-tuning-system');
    const sliderPitch = document.getElementById('slider-concert-pitch');
    const outPitch = document.getElementById('out-concert-pitch');
    const presetButtons = document.querySelectorAll('.pitch-preset-btn');
    const sliderModalTranspose = document.getElementById('slider-modal-transpose');
    const sliderDetune = document.getElementById('slider-reed-detune');
    const outDetune = document.getElementById('out-reed-detune');
    const selectReverb = document.getElementById('select-reverb-room');
    const sliderMech = document.getElementById('slider-mech-noise');
    const outMech = document.getElementById('out-mech-noise');
    const sliderStiff = document.getElementById('slider-bellows-stiffness');
    const outStiff = document.getElementById('out-bellows-stiffness');
    const sliderLeak = document.getElementById('slider-air-leak');
    const outLeak = document.getElementById('out-air-leak');
    const sliderVocalGain = document.getElementById('slider-vocal-gain');
    const outVocalGain = document.getElementById('out-vocal-gain');
    const sliderMic = document.getElementById('slider-mic-sensitivity');
    const outMic = document.getElementById('out-mic-sensitivity');
    const btnCalibrateTilt = document.getElementById('btn-calibrate-tilt');
    const selectLabels = document.getElementById('select-label-mode');
    const sliderZoom = document.getElementById('slider-key-zoom');
    const outZoom = document.getElementById('out-key-zoom');
    const selectGraphics = document.getElementById('select-graphics-mode');
    const viewportEl = document.getElementById('keyboard-viewport');

    const syncSettingsToUI = () => {
      if (selectTuning) selectTuning.value = settings.tuningSystem;
      if (sliderPitch) sliderPitch.value = String(settings.concertPitch);
      if (outPitch) outPitch.textContent = `${settings.concertPitch} Hz`;

      presetButtons.forEach((b) => {
        b.classList.toggle('active', parseFloat(b.dataset.pitch) === settings.concertPitch);
      });

      const scaleName = SCALE_CHANGER_NAMES[String(settings.transposeSemitones)] || 'Safed 1 (C)';
      if (sliderModalTranspose) sliderModalTranspose.value = String(settings.transposeSemitones);
      const sliderMainTranspose = document.getElementById('slider-scale-changer');
      if (sliderMainTranspose) sliderMainTranspose.value = String(settings.transposeSemitones);
      const hudScale = document.getElementById('hud-scale-label');
      if (hudScale) hudScale.textContent = scaleName;
      const outTranspose = document.getElementById('out-modal-transpose');
      if (outTranspose) {
        outTranspose.textContent = `${settings.transposeSemitones >= 0 ? '+' : ''}${settings.transposeSemitones} (${scaleName})`;
      }

      if (sliderDetune) sliderDetune.value = String(settings.femaleDetuneCents);
      if (outDetune) outDetune.textContent = `+${settings.femaleDetuneCents} cents`;
      if (selectReverb) selectReverb.value = settings.reverbRoom;
      if (sliderMech) sliderMech.value = String(settings.mechNoiseVolume);
      if (outMech) outMech.textContent = `${settings.mechNoiseVolume}%`;
      if (sliderStiff) sliderStiff.value = String(settings.bellowsStiffness);
      if (outStiff) outStiff.textContent = `${settings.bellowsStiffness}%`;
      if (sliderLeak) sliderLeak.value = String(settings.airLeakMultiplier);
      if (outLeak) outLeak.textContent = `${settings.airLeakMultiplier.toFixed(1)}x`;
      if (sliderVocalGain) sliderVocalGain.value = String(settings.vocalGain || 85);
      if (outVocalGain) outVocalGain.textContent = `${settings.vocalGain || 85}%`;
      if (sliderMic) sliderMic.value = String(settings.micSensitivity);
      if (outMic) outMic.textContent = `${settings.micSensitivity}%`;
      if (selectLabels) selectLabels.value = settings.labelMode;
      if (sliderZoom) sliderZoom.value = String(settings.keyZoomPx);

      if (settings.keyZoomPx <= 38) {
        if (outZoom) outZoom.textContent = 'Fit All 37 Keys (No Scroll)';
        document.documentElement.style.setProperty('--white-key-width', 'calc(100% / 22)');
        document.documentElement.style.setProperty('--black-key-width', '2.64%');
        if (viewportEl) viewportEl.classList.add('fit-all-keys');
      } else {
        if (outZoom) outZoom.textContent = `${settings.keyZoomPx}px`;
        document.documentElement.style.setProperty('--white-key-width', `${settings.keyZoomPx}px`);
        document.documentElement.style.setProperty('--black-key-width', `calc(${settings.keyZoomPx}px * 0.58)`);
        if (viewportEl) viewportEl.classList.remove('fit-all-keys');
      }

      if (selectGraphics) selectGraphics.value = settings.graphicsMode;

      document.body.classList.remove('label-mode-both', 'label-mode-sargam', 'label-mode-western', 'label-mode-blank');
      document.body.classList.add(`label-mode-${settings.labelMode}`);
      document.body.classList.toggle('battery-saver', settings.graphicsMode === 'battery');

      const hudBadge = document.getElementById('hud-tuning-badge');
      if (hudBadge) {
        const sysName = settings.tuningSystem === '22shruti' ? '22-SHRUTI' : '12-TET';
        hudBadge.textContent = `${sysName} • ${settings.concertPitch}Hz`;
      }
    };

    syncSettingsToUI();

    if (selectTuning) {
      selectTuning.addEventListener('change', (e) => {
        settings.tuningSystem = e.target.value;
        saveSettings();
        syncSettingsToUI();
        for (const v of activeVoices.values()) v.updatePitchAndDetune();
        syncAllDroneVoices();
      });
    }

    if (sliderPitch) {
      sliderPitch.addEventListener('input', (e) => {
        settings.concertPitch = parseFloat(e.target.value);
        saveSettings();
        syncSettingsToUI();
        for (const v of activeVoices.values()) v.updatePitchAndDetune();
        syncAllDroneVoices();
      });
    }

    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.concertPitch = parseFloat(btn.dataset.pitch);
        saveSettings();
        syncSettingsToUI();
        for (const v of activeVoices.values()) v.updatePitchAndDetune();
        syncAllDroneVoices();
      });
    });

    if (sliderModalTranspose) {
      sliderModalTranspose.addEventListener('input', (e) => {
        settings.transposeSemitones = parseInt(e.target.value, 10);
        saveSettings();
        syncSettingsToUI();
        for (const v of activeVoices.values()) v.updatePitchAndDetune();
        syncAllDroneVoices();
      });
    }

    if (sliderDetune) {
      sliderDetune.addEventListener('input', (e) => {
        settings.femaleDetuneCents = parseFloat(e.target.value);
        saveSettings();
        syncSettingsToUI();
        for (const v of activeVoices.values()) {
          if (v.oscillators[3]) v.oscillators[3].baseDetune = settings.femaleDetuneCents;
          v.updatePitchAndDetune();
        }
      });
    }

    if (selectReverb) {
      selectReverb.addEventListener('change', (e) => {
        settings.reverbRoom = e.target.value;
        saveSettings();
        syncSettingsToUI();
        if (isAudioInitialized && cabinetConvolver) {
          cabinetConvolver.buffer = generateTeakCabinetImpulse(audioCtx, settings.reverbRoom);
          updateReverbMixNodes();
        }
      });
    }

    if (sliderMech) {
      sliderMech.addEventListener('input', (e) => {
        settings.mechNoiseVolume = parseInt(e.target.value, 10);
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (sliderStiff) {
      sliderStiff.addEventListener('input', (e) => {
        settings.bellowsStiffness = parseInt(e.target.value, 10);
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (sliderLeak) {
      sliderLeak.addEventListener('input', (e) => {
        settings.airLeakMultiplier = parseFloat(e.target.value);
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (sliderVocalGain) {
      sliderVocalGain.addEventListener('input', (e) => {
        settings.vocalGain = parseInt(e.target.value, 10);
        saveSettings();
        syncSettingsToUI();
        if (vocalMicGainNode && audioCtx) {
          vocalMicGainNode.gain.setTargetAtTime(settings.vocalGain / 100, audioCtx.currentTime, 0.02);
        }
      });
    }

    if (sliderMic) {
      sliderMic.addEventListener('input', (e) => {
        settings.micSensitivity = parseInt(e.target.value, 10);
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (btnCalibrateTilt) {
      btnCalibrateTilt.addEventListener('click', () => {
        settings.tiltNeutralAngle = physicsState.currentRawTiltAngle || 0;
        saveSettings();
        const tiltReadout = document.getElementById('tilt-angle-readout');
        if (tiltReadout) tiltReadout.textContent = 'Tilt Angle: 0.0° (Calibrated)';
      });
    }

    if (selectLabels) {
      selectLabels.addEventListener('change', (e) => {
        settings.labelMode = e.target.value;
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (sliderZoom) {
      sliderZoom.addEventListener('input', (e) => {
        settings.keyZoomPx = parseInt(e.target.value, 10);
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (selectGraphics) {
      selectGraphics.addEventListener('change', (e) => {
        settings.graphicsMode = e.target.value;
        saveSettings();
        syncSettingsToUI();
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        settings = { ...DEFAULT_SETTINGS };
        saveSettings();
        syncSettingsToUI();
        for (const v of activeVoices.values()) v.updatePitchAndDetune();
        syncAllDroneVoices();
      });
    }
  }

  /* ========================================================================
     19. INTERACTIVE HELP, RAGA ACADEMY & VISUAL KEY-HIGHLIGHT TUTOR
     ======================================================================== */
  const tutorState = {
    activeLessonKey: 'alankar1',
    isTutorActive: false,
    stepIndex: 0,
    autoPlayTimer: null
  };

  function setupRagaAcademyModal() {
    const modal = document.getElementById('modal-academy');
    const btnOpen = document.getElementById('btn-open-academy');
    const btnClose = document.getElementById('btn-close-academy');

    if (btnOpen && modal) {
      btnOpen.addEventListener('click', () => modal.classList.remove('hidden'));
    }
    if (btnClose && modal) {
      btnClose.addEventListener('click', () => modal.classList.add('hidden'));
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    }

    const tabBtns = document.querySelectorAll('.academy-tab-btn');
    const tabPanels = document.querySelectorAll('.academy-tab-panel');

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        tabBtns.forEach((b) => {
          const isMatch = b === btn;
          b.classList.toggle('active', isMatch);
          b.setAttribute('aria-selected', String(isMatch));
        });
        tabPanels.forEach((panel) => {
          panel.classList.toggle('hidden', panel.id !== targetId);
          panel.classList.toggle('active', panel.id === targetId);
        });
      });
    });

    const lessonBtns = document.querySelectorAll('.lesson-item-btn');
    lessonBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        lessonBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const key = btn.dataset.lesson;
        renderLessonDetail(key);
      });
    });

    const btnLaunchHighlight = document.getElementById('btn-launch-highlight');
    const btnModalAutoplay = document.getElementById('btn-modal-autoplay');
    const btnTutorAutoplay = document.getElementById('btn-tutor-autoplay');
    const btnTutorReset = document.getElementById('btn-tutor-reset');
    const btnTutorClose = document.getElementById('btn-tutor-close');

    if (btnLaunchHighlight) {
      btnLaunchHighlight.addEventListener('click', () => {
        if (modal) modal.classList.add('hidden');
        startInteractiveTutor(tutorState.activeLessonKey, false);
      });
    }

    if (btnModalAutoplay) {
      btnModalAutoplay.addEventListener('click', () => {
        if (modal) modal.classList.add('hidden');
        startInteractiveTutor(tutorState.activeLessonKey, true);
      });
    }

    if (btnTutorAutoplay) {
      btnTutorAutoplay.addEventListener('click', () => {
        if (tutorState.autoPlayTimer) {
          stopTutorAutoPlay();
        } else {
          startTutorAutoPlay();
        }
      });
    }

    if (btnTutorReset) {
      btnTutorReset.addEventListener('click', () => {
        stopTutorAutoPlay();
        tutorState.stepIndex = 0;
        highlightTutorKeysOnKeyboard();
      });
    }

    if (btnTutorClose) {
      btnTutorClose.addEventListener('click', () => {
        exitInteractiveTutor();
      });
    }
  }

  function renderLessonDetail(lessonKey) {
    const lesson = ACADEMY_LESSONS[lessonKey];
    if (!lesson) return;
    tutorState.activeLessonKey = lessonKey;

    const setElText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setElText('detail-category-badge', lesson.category);
    setElText('detail-title', lesson.title);
    setElText('detail-time-mood', lesson.mood);
    setElText('detail-description', lesson.desc);
    setElText('detail-aroha', lesson.aroha);
    setElText('detail-avaroha', lesson.avaroha);
    setElText('detail-pakad', lesson.pakad);
    setElText('detail-vadi', lesson.vadi);
  }

  function startInteractiveTutor(lessonKey, autoPlayImmediately = false) {
    initAudioEngine();
    stopTutorAutoPlay();

    const lesson = ACADEMY_LESSONS[lessonKey];
    if (!lesson) return;

    tutorState.activeLessonKey = lessonKey;
    tutorState.isTutorActive = true;
    tutorState.stepIndex = 0;

    const strip = document.getElementById('tutor-guidance-strip');
    const titleEl = document.getElementById('tutor-active-title');
    const formulaEl = document.getElementById('tutor-active-formula');

    if (strip) strip.classList.remove('hidden');
    if (titleEl) titleEl.textContent = lesson.title;
    if (formulaEl) formulaEl.textContent = `Aroha: ${lesson.aroha}`;

    highlightTutorKeysOnKeyboard();

    if (autoPlayImmediately) {
      startTutorAutoPlay();
    }
  }

  function highlightTutorKeysOnKeyboard() {
    const lesson = ACADEMY_LESSONS[tutorState.activeLessonKey];
    const allKeys = document.querySelectorAll('.key');

    allKeys.forEach((k) => {
      k.classList.remove('raga-allowed', 'tutor-next-target');
    });

    if (!tutorState.isTutorActive || !lesson) return;

    lesson.allowedMidis.forEach((midi) => {
      const keyEl = document.querySelector(`.key[data-midi="${midi}"]`);
      if (keyEl) keyEl.classList.add('raga-allowed');
    });

    const targetMidi = lesson.sequence[tutorState.stepIndex % lesson.sequence.length];
    const targetKeyEl = document.querySelector(`.key[data-midi="${targetMidi}"]`);
    if (targetKeyEl) {
      targetKeyEl.classList.add('tutor-next-target');
      const sargam = targetKeyEl.dataset.sargam || '';
      const note = targetKeyEl.dataset.note || '';
      const nextSwaraEl = document.getElementById('tutor-next-swara');
      if (nextSwaraEl) {
        nextSwaraEl.textContent = `${sargam} (${note}) [${tutorState.stepIndex + 1}/${lesson.sequence.length}]`;
      }
    }
  }

  function checkTutorStepAdvance(pressedMidi) {
    if (!tutorState.isTutorActive || tutorState.autoPlayTimer) return;
    const lesson = ACADEMY_LESSONS[tutorState.activeLessonKey];
    if (!lesson) return;

    const targetMidi = lesson.sequence[tutorState.stepIndex % lesson.sequence.length];
    if (pressedMidi === targetMidi) {
      tutorState.stepIndex = (tutorState.stepIndex + 1) % lesson.sequence.length;
      highlightTutorKeysOnKeyboard();
    }
  }

  function startTutorAutoPlay() {
    stopTutorAutoPlay();
    initAudioEngine();

    if (physicsState.reservoirPressure < 0.5) {
      physicsState.reservoirPressure = 0.85;
    }

    const btnAuto = document.getElementById('btn-tutor-autoplay');
    if (btnAuto) btnAuto.textContent = '⏹ Stop Demo';

    const lesson = ACADEMY_LESSONS[tutorState.activeLessonKey];
    if (!lesson) return;

    let currentNoteMidi = null;

    const playStep = () => {
      if (!tutorState.isTutorActive) {
        stopTutorAutoPlay();
        return;
      }

      if (currentNoteMidi !== null) {
        stopNote(currentNoteMidi);
      }

      injectBellowsAir(0.22);

      const midi = lesson.sequence[tutorState.stepIndex % lesson.sequence.length];
      highlightTutorKeysOnKeyboard();
      startNote(midi);
      currentNoteMidi = midi;

      tutorState.stepIndex = (tutorState.stepIndex + 1) % lesson.sequence.length;
    };

    playStep();
    tutorState.autoPlayTimer = setInterval(playStep, 480);
  }

  function stopTutorAutoPlay() {
    if (tutorState.autoPlayTimer) {
      clearInterval(tutorState.autoPlayTimer);
      tutorState.autoPlayTimer = null;
    }
    Array.from(heldPrimaryMidis).forEach((m) => stopNote(m));
    const btnAuto = document.getElementById('btn-tutor-autoplay');
    if (btnAuto) btnAuto.textContent = '▶ Auto-Play Demo';
  }

  function exitInteractiveTutor() {
    stopTutorAutoPlay();
    tutorState.isTutorActive = false;
    const strip = document.getElementById('tutor-guidance-strip');
    if (strip) strip.classList.add('hidden');
    highlightTutorKeysOnKeyboard();

    const selectQuickRaga = document.getElementById('quick-raga-select');
    if (selectQuickRaga && selectQuickRaga.value !== 'none') {
      applyQuickRagaScaleGuide(selectQuickRaga.value);
    }
  }

  /* ========================================================================
     20. DESKTOP KEYBOARD SHORTCUTS, FULLSCREEN & ORIENTATION UNLOCK
     ======================================================================== */
  const KEYBOARD_MIDI_MAP = {
    KeyZ: 48, KeyS: 49, KeyX: 50, KeyD: 51, KeyC: 52, KeyV: 53,
    KeyG: 54, KeyB: 55, KeyH: 56, KeyN: 57, KeyJ: 58, KeyM: 59,
    KeyQ: 60, Digit2: 61, KeyW: 62, Digit3: 63, KeyE: 64, KeyR: 65,
    Digit5: 66, KeyT: 67, Digit6: 68, KeyY: 69, Digit7: 70, KeyU: 71,
    KeyI: 72, Digit9: 73, KeyO: 74, Digit0: 75, KeyP: 76, BracketLeft: 77,
    Equal: 78, BracketRight: 79
  };

  function setupDesktopKeyboardAndFullscreen() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        initAudioEngine();
        injectBellowsAir(0.22);
        return;
      }

      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        const btnAuto = document.getElementById('btn-pump-auto');
        if (btnAuto) btnAuto.click();
        return;
      }

      const midi = KEYBOARD_MIDI_MAP[e.code];
      if (midi !== undefined) {
        e.preventDefault();
        startNote(midi);
      }
    });

    window.addEventListener('keyup', (e) => {
      const midi = KEYBOARD_MIDI_MAP[e.code];
      if (midi !== undefined) {
        e.preventDefault();
        stopNote(midi);
      }
    });

    const btnFullscreen = document.getElementById('btn-fullscreen');
    const btnForceLandscape = document.getElementById('btn-force-landscape');
    const btnInitStudio = document.getElementById('btn-init-studio');
    const unlockBanner = document.getElementById('audio-unlock-banner');
    const orientationOverlay = document.getElementById('orientation-overlay');

    if (orientationOverlay) {
      orientationOverlay.classList.add('hidden');
      orientationOverlay.style.display = 'none';
    }

    const enterFullscreenAndLockLandscape = async () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape').catch(() => {});
        }
      } catch (err) {}
    };

    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', async () => {
        try {
          if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
            if (screen.orientation && screen.orientation.lock) {
              await screen.orientation.lock('landscape').catch(() => {});
            }
          } else if (document.fullscreenElement && document.exitFullscreen) {
            await document.exitFullscreen();
          }
        } catch (e) {}
      });
    }

    if (btnForceLandscape) {
      btnForceLandscape.addEventListener('click', async () => {
        initAudioEngine();
        await enterFullscreenAndLockLandscape();
        if (orientationOverlay) orientationOverlay.style.display = 'none';
      });
    }

    if (btnInitStudio) {
      btnInitStudio.addEventListener('click', async () => {
        initAudioEngine();
        injectBellowsAir(0.75);
        triggerMechanicalTransient('stop');
        if (unlockBanner) unlockBanner.classList.add('hidden');
        try {
          if (screen.orientation && screen.orientation.lock) {
            await screen.orientation.lock('landscape').catch(() => {});
          }
        } catch (e) {}
      });
    }
  }

  /* ========================================================================
     21. 6-IN-1 PRO CONCERT STUDIO PAGES HUB & TAB NAVIGATION
     ======================================================================== */
  function setupStudioPagesHub() {
    const overlay = document.getElementById('studio-pages-overlay');
    const btnOpenTop = document.getElementById('btn-open-studio-hub');
    const btnOpenRibbon = document.getElementById('btn-ribbon-studio');
    const btnBack = document.getElementById('btn-back-harmonium');
    const btnClose = document.getElementById('btn-close-studio-hub');
    const tabBtns = document.querySelectorAll('.studio-page-tab-btn');
    const panels = document.querySelectorAll('.studio-page-panel');

    updateStreakAndCoins(0);

    const openStudioHub = () => {
      initAudioEngine();
      injectBellowsAir(0.85);
      updateStreakAndCoins(5);
      if (overlay) overlay.classList.remove('hidden');
      setTimeout(() => {
        resizeFallingGameCanvas();
        if (!gameState.isRunning) renderIdleFallingGameCanvas();
      }, 40);
    };

    const closeStudioHub = () => {
      if (overlay) overlay.classList.add('hidden');
      stopFallingNotesGame();
    };

    if (btnOpenTop) btnOpenTop.addEventListener('click', openStudioHub);
    if (btnOpenRibbon) btnOpenRibbon.addEventListener('click', openStudioHub);
    if (btnBack) btnBack.addEventListener('click', closeStudioHub);
    if (btnClose) btnClose.addEventListener('click', closeStudioHub);

    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeStudioHub();
      });
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.spage;
        tabBtns.forEach((b) => {
          const isMatch = b === btn;
          b.classList.toggle('active', isMatch);
          b.setAttribute('aria-selected', String(isMatch));
        });
        panels.forEach((p) => {
          const isMatch = p.id === targetId;
          p.classList.toggle('hidden', !isMatch);
          p.classList.toggle('active', isMatch);
        });
        if (targetId === 'spage-game') {
          setTimeout(() => {
            resizeFallingGameCanvas();
            if (!gameState.isRunning) renderIdleFallingGameCanvas();
          }, 30);
        } else {
          stopFallingNotesGame();
        }
      });
    });

    setupPage1FallingNotesGame();
    setupPage2LiveSurMeter();
    setupPage3BhajanRhythmPad();
    setupPage4InstrumentSwitcher();
    setupPage5ViralReelMaker();
    setupPage6DesiDjLaunchpad();
  }

  /* ========================================================================
     22. STUDIO PAGE 1: AUTHENTIC RHYTHMIC BHAJAN & SONG TILES GAME ENGINE
     (With Real Matra Beats, Hindi Vocal Bol Singing + Harmonium Dhun + Custom Song)
     ======================================================================== */
  const GAME_SONGS_DB = {
    hanuman: {
      title: 'श्री हनुमान चालीसा (Shri Hanuman Chalisa)',
      baseBeatMs: 420,
      taal: 'bhajani',
      sequence: [
        // जय हनुमान ज्ञान गुण सागर
        { m: 60, b: 1.0, w: 'जय' }, { m: 62, b: 1.0, w: 'हनु' }, { m: 64, b: 1.5, w: 'मान' },
        { m: 64, b: 1.0, w: 'ज्ञान' }, { m: 64, b: 1.0, w: 'गुण' }, { m: 62, b: 1.0, w: 'सा' }, { m: 64, b: 1.0, w: 'ग' }, { m: 65, b: 1.5, w: 'र' },
        // जय कपीस तिहुँ लोक उजागर
        { m: 64, b: 1.0, w: 'जय' }, { m: 64, b: 1.0, w: 'कपी' }, { m: 62, b: 1.0, w: 'स' },
        { m: 60, b: 1.0, w: 'तिहुँ' }, { m: 60, b: 1.0, w: 'लोक' }, { m: 62, b: 1.0, w: 'उ' }, { m: 64, b: 1.0, w: 'जा' }, { m: 62, b: 1.0, w: 'ग' }, { m: 60, b: 2.0, w: 'र' },
        // राम दूत अतुलित बल धामा
        { m: 60, b: 1.0, w: 'राम' }, { m: 62, b: 1.0, w: 'दूत' }, { m: 64, b: 1.0, w: 'अतु' }, { m: 67, b: 1.5, w: 'लित' },
        { m: 67, b: 1.0, w: 'बल' }, { m: 69, b: 1.0, w: 'धा' }, { m: 67, b: 1.5, w: 'मा' },
        // अंजनि पुत्र पवनसुत नामा
        { m: 65, b: 1.0, w: 'अंज' }, { m: 64, b: 1.0, w: 'नि' }, { m: 62, b: 1.0, w: 'पुत्र' },
        { m: 64, b: 1.0, w: 'पवन' }, { m: 62, b: 1.0, w: 'सुत' }, { m: 60, b: 2.0, w: 'नामा' }
      ]
    },
    omjai: {
      title: 'ओम जय जगदीश हरे (Om Jai Jagdish Hare Aarti)',
      baseBeatMs: 440,
      taal: 'dadra',
      sequence: [
        { m: 60, b: 1.5, w: 'ओम' }, { m: 60, b: 1.0, w: 'जय' }, { m: 60, b: 1.0, w: 'जग' },
        { m: 62, b: 1.5, w: 'दी' }, { m: 64, b: 1.0, w: 'श' }, { m: 62, b: 1.0, w: 'ह' }, { m: 64, b: 2.0, w: 'रे' },
        { m: 65, b: 1.0, w: 'स्वा' }, { m: 67, b: 1.5, w: 'मी' }, { m: 67, b: 1.0, w: 'जय' },
        { m: 69, b: 1.0, w: 'जग' }, { m: 67, b: 1.0, w: 'दी' }, { m: 65, b: 1.0, w: 'श' }, { m: 64, b: 1.0, w: 'ह' }, { m: 62, b: 2.0, w: 'रे' },
        { m: 62, b: 1.0, w: 'भक्त' }, { m: 64, b: 1.0, w: 'जनों' }, { m: 65, b: 1.0, w: 'के' }, { m: 64, b: 1.5, w: 'संकट' },
        { m: 62, b: 1.0, w: 'क्षण' }, { m: 64, b: 1.0, w: 'में' }, { m: 62, b: 1.5, w: 'दूर' }, { m: 60, b: 2.0, w: 'करे' }
      ]
    },
    achyutam: {
      title: 'अच्युतम केशवम कृष्ण दामोदरम (Krishna Bhajan)',
      baseBeatMs: 410,
      taal: 'keherwa',
      sequence: [
        { m: 60, b: 1.0, w: 'अच्यु' }, { m: 62, b: 1.0, w: 'तम' }, { m: 64, b: 1.5, w: 'केश' }, { m: 67, b: 1.5, w: 'वम' },
        { m: 67, b: 1.0, w: 'कृष्ण' }, { m: 69, b: 1.0, w: 'दामो' }, { m: 67, b: 1.0, w: 'द' }, { m: 64, b: 1.5, w: 'रम' },
        { m: 65, b: 1.0, w: 'राम' }, { m: 64, b: 1.0, w: 'नारा' }, { m: 62, b: 1.5, w: 'यणम' },
        { m: 60, b: 1.0, w: 'जान' }, { m: 62, b: 1.0, w: 'की' }, { m: 64, b: 1.0, w: 'वल्ल' }, { m: 60, b: 2.0, w: 'भम' }
      ]
    },
    vande: {
      title: 'वंदे मातरम् (Vande Mataram — Raga Desh)',
      baseBeatMs: 450,
      taal: 'keherwa',
      sequence: [
        { m: 62, b: 1.5, w: 'वन्दे' }, { m: 65, b: 1.5, w: 'मा' }, { m: 67, b: 1.0, w: 'त' }, { m: 67, b: 2.0, w: 'रम्' },
        { m: 67, b: 1.0, w: 'वन्दे' }, { m: 71, b: 1.5, w: 'मा' }, { m: 72, b: 1.0, w: 'त' }, { m: 72, b: 2.0, w: 'रम्' },
        { m: 72, b: 1.0, w: 'सुज' }, { m: 70, b: 1.0, w: 'लाम्' }, { m: 69, b: 1.0, w: 'सुफ' }, { m: 67, b: 1.5, w: 'लाम्' },
        { m: 65, b: 1.0, w: 'मलय' }, { m: 64, b: 1.0, w: 'ज' }, { m: 62, b: 1.0, w: 'शीत' }, { m: 60, b: 2.0, w: 'लाम्' }
      ]
    },
    nagin: {
      title: 'नागिन बीन धुन (Famous Stage Been Dhun)',
      baseBeatMs: 360,
      taal: 'keherwa',
      sequence: [
        { m: 60, b: 1.0, w: 'सा' }, { m: 63, b: 1.0, w: 'ग(को)' }, { m: 66, b: 1.0, w: "म'" }, { m: 67, b: 2.0, w: 'प~' },
        { m: 66, b: 0.8, w: "म'" }, { m: 63, b: 0.8, w: 'ग(को)' }, { m: 60, b: 1.5, w: 'सा' },
        { m: 60, b: 1.0, w: 'सा' }, { m: 63, b: 1.0, w: 'ग(को)' }, { m: 66, b: 1.0, w: "म'" }, { m: 67, b: 1.0, w: 'प' },
        { m: 68, b: 1.0, w: 'ध(को)' }, { m: 67, b: 1.0, w: 'प' }, { m: 66, b: 1.0, w: "म'" }, { m: 63, b: 1.5, w: 'ग(को)' },
        { m: 60, b: 1.0, w: 'सा' }, { m: 62, b: 1.0, w: 'रे' }, { m: 63, b: 1.0, w: 'ग(को)' }, { m: 62, b: 1.0, w: 'रे' }, { m: 60, b: 2.0, w: 'सा~' }
      ]
    },
    yaman_bandish: {
      title: 'राग यमन बंदिश (Raga Yaman Concert Gat)',
      baseBeatMs: 430,
      taal: 'keherwa',
      sequence: [
        { m: 71, b: 1.0, w: 'नि' }, { m: 62, b: 1.0, w: 'रे' }, { m: 64, b: 1.5, w: 'ग~' }, { m: 62, b: 1.0, w: 'रे' },
        { m: 67, b: 1.0, w: 'प' }, { m: 66, b: 1.0, w: "म'" }, { m: 64, b: 1.5, w: 'ग' }, { m: 62, b: 1.0, w: 'रे' },
        { m: 64, b: 1.0, w: 'ग' }, { m: 66, b: 1.0, w: "म'" }, { m: 69, b: 1.0, w: 'ध' }, { m: 71, b: 1.0, w: 'नि' },
        { m: 72, b: 2.0, w: 'सां~' }, { m: 71, b: 1.0, w: 'नि' }, { m: 69, b: 1.0, w: 'ध' }, { m: 67, b: 1.0, w: 'प' },
        { m: 66, b: 1.0, w: "म'" }, { m: 64, b: 1.0, w: 'ग' }, { m: 62, b: 1.0, w: 'रे' }, { m: 60, b: 2.0, w: 'सा~' }
      ]
    },
    jana: {
      title: 'जन गण मन (Jana Gana Mana — National Anthem)',
      baseBeatMs: 440,
      taal: 'dadra',
      sequence: [
        { m: 60, b: 1.0, w: 'जन' }, { m: 62, b: 1.0, w: 'गण' }, { m: 64, b: 1.5, w: 'मन' },
        { m: 64, b: 1.0, w: 'अधि' }, { m: 64, b: 1.0, w: 'ना' }, { m: 64, b: 1.0, w: 'यक' },
        { m: 64, b: 1.0, w: 'जय' }, { m: 62, b: 1.0, w: 'हे' },
        { m: 64, b: 1.0, w: 'भार' }, { m: 65, b: 1.5, w: 'त' },
        { m: 64, b: 1.0, w: 'भा' }, { m: 64, b: 1.0, w: 'ग्य' }, { m: 62, b: 1.0, w: 'वि' },
        { m: 62, b: 1.5, w: 'धा' }, { m: 60, b: 1.0, w: 'ता' }
      ]
    },
    custom: {
      title: '★ मेरा भजन (My Custom Song)',
      baseBeatMs: 420,
      taal: 'keherwa',
      sequence: []
    }
  };

  // Parse Custom Song Sargam notation into playable MIDI + Lyric objects
  function parseCustomSongNotation(notationStr) {
    const tokenMap = {
      'सा': 60, 's': 60, 'sa': 60, 'c4': 60,
      'रे(को)': 61, 'r': 61, 'c#4': 61,
      'रे': 62, 'R': 62, 're': 62, 'd4': 62,
      'ग(को)': 63, 'g': 63, 'd#4': 63,
      'ग': 64, 'G': 64, 'ga': 64, 'e4': 64,
      'म': 65, 'm': 65, 'ma': 65, 'f4': 65,
      "म'": 66, 'M': 66, 'f#4': 66,
      'प': 67, 'p': 67, 'pa': 67, 'g4': 67,
      'ध(को)': 68, 'd': 68, 'g#4': 68,
      'ध': 69, 'D': 69, 'dha': 69, 'a4': 69,
      'नि(को)': 70, 'n': 70, 'a#4': 70,
      'नि': 71, 'N': 71, 'ni': 71, 'b4': 71,
      'सां': 72, "s'": 72, "sa'": 72, 'c5': 72
    };

    const parts = (notationStr || '').trim().split(/[\s,]+/);
    const seq = [];

    parts.forEach((token) => {
      if (!token) return;
      const [notePart, wordPart] = token.split(':');
      const key = (notePart || '').trim();
      const midi = tokenMap[key] || tokenMap[key.toLowerCase()] || 60;
      seq.push({
        m: midi,
        b: 1.0,
        w: wordPart ? wordPart.trim() : key
      });
    });

    return seq.length > 0 ? seq : GAME_SONGS_DB.hanuman.sequence;
  }

  GAME_SONGS_DB.custom.title = settings.customSongTitle || '★ मेरा भजन (My Custom Song)';
  GAME_SONGS_DB.custom.sequence = parseCustomSongNotation(settings.customSongNotation);

  const GAME_LANE_MIDIS = [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72];

  const gameState = {
    isRunning: false,
    autoBot: true,
    songKey: 'hanuman',
    speedMult: 1.0,
    score: 0,
    combo: 0,
    best: settings.gameBestScore || 0,
    tiles: [],
    spawnIndex: 0,
    nextSpawnTime: 0,
    bursts: [],
    currentPlayingMidi: null,
    rafId: null
  };

  function resizeFallingGameCanvas() {
    const canvas = document.getElementById('falling-notes-canvas');
    if (!canvas) return;
    const w = canvas.offsetWidth || canvas.clientWidth || 760;
    const h = canvas.offsetHeight || canvas.clientHeight || 165;
    if (w > 40 && h > 30) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function setupPage1FallingNotesGame() {
    const selectSong = document.getElementById('game-song-select');
    const selectSpeed = document.getElementById('game-speed-select');
    const btnCustomSong = document.getElementById('btn-game-custom-song');
    const btnAutoBot = document.getElementById('btn-game-autobot');
    const btnStart = document.getElementById('btn-game-start');
    const btnStop = document.getElementById('btn-game-stop');
    const elBest = document.getElementById('game-best-val');
    const padBtns = document.querySelectorAll('.game-pad-btn');

    if (elBest) elBest.textContent = String(gameState.best);
    if (btnAutoBot) {
      btnAutoBot.setAttribute('aria-pressed', String(gameState.autoBot));
    }

    if (selectSong) {
      selectSong.addEventListener('change', (e) => {
        gameState.songKey = e.target.value;
        if (gameState.isRunning) startFallingNotesGame();
      });
    }

    if (selectSpeed) {
      selectSpeed.addEventListener('change', (e) => {
        gameState.speedMult = parseFloat(e.target.value) || 1.0;
      });
    }

    if (btnCustomSong) {
      btnCustomSong.addEventListener('click', () => {
        const currentStr = settings.customSongNotation || 'सा:जय रे:श्री ग:राम ग:जय रे:हनु सा:मान';
        const inputStr = prompt(
          'Enter your Bhajan / Song Sargam with optional Hindi Bol (e.g. सा:जय रे:हनु ग:मान प:राम):',
          currentStr
        );
        if (inputStr && inputStr.trim()) {
          settings.customSongNotation = inputStr.trim();
          GAME_SONGS_DB.custom.sequence = parseCustomSongNotation(settings.customSongNotation);
          saveSettings();
          if (selectSong) selectSong.value = 'custom';
          gameState.songKey = 'custom';
          startFallingNotesGame();
        }
      });
    }

    if (btnAutoBot) {
      btnAutoBot.addEventListener('click', () => {
        gameState.autoBot = !gameState.autoBot;
        btnAutoBot.setAttribute('aria-pressed', String(gameState.autoBot));
      });
    }

    if (btnStart) {
      btnStart.addEventListener('click', () => startFallingNotesGame());
    }

    if (btnStop) {
      btnStop.addEventListener('click', () => stopFallingNotesGame());
    }

    padBtns.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const midi = parseInt(btn.dataset.midi, 10);
        triggerGamePadHit(midi, btn, 420);
      });
    });

    renderIdleFallingGameCanvas();
  }

  function startFallingNotesGame() {
    initAudioEngine();
    resizeFallingGameCanvas();

    forceHarmoniumReedTone = true;
    physicsState.reservoirPressure = 0.92;

    gameState.isRunning = true;
    gameState.score = 0;
    gameState.combo = 0;
    gameState.tiles = [];
    gameState.bursts = [];
    gameState.spawnIndex = 0;
    gameState.nextSpawnTime = performance.now() + 100;

    const song = GAME_SONGS_DB[gameState.songKey] || GAME_SONGS_DB.hanuman;
    updateGameScoreboardUI(`♪ PLAYING: ${song.title} (HARMONIUM DHUN + VOCAL BOL + DHOLAK)`);

    if (gameState.rafId) cancelAnimationFrame(gameState.rafId);
    gameState.rafId = requestAnimationFrame(runFallingGameLoop);
  }

  function stopFallingNotesGame() {
    gameState.isRunning = false;
    forceHarmoniumReedTone = false;
    if (gameState.rafId) {
      cancelAnimationFrame(gameState.rafId);
      gameState.rafId = null;
    }
    if (gameState.currentPlayingMidi !== null) {
      stopNote(gameState.currentPlayingMidi);
      gameState.currentPlayingMidi = null;
    }
    Array.from(heldPrimaryMidis).forEach((m) => stopNote(m));
    renderIdleFallingGameCanvas();
  }

  function triggerGamePadHit(midi, btnEl = null, holdMs = 380, lyricWord = '') {
    initAudioEngine();
    forceHarmoniumReedTone = true;
    physicsState.reservoirPressure = 0.92;

    if (btnEl) {
      btnEl.classList.add('pad-hit');
      setTimeout(() => btnEl.classList.remove('pad-hit'), Math.min(240, holdMs * 0.7));
    }

    // 1. Play Authentic Harmonium Reed Melody Note
    if (gameState.currentPlayingMidi !== null && gameState.currentPlayingMidi !== midi) {
      stopNote(gameState.currentPlayingMidi);
    }
    gameState.currentPlayingMidi = midi;
    playTimedMelodyNote(midi, holdMs * 0.94);

    if (!gameState.isRunning) {
      playVocalFormantSingingVoice(midi, holdMs * 0.9, lyricWord);
      return;
    }

    const canvas = document.getElementById('falling-notes-canvas');
    const h = canvas ? canvas.height : 165;
    const hitZoneY = h - 24;

    let matchedTile = null;
    let bestDist = 999;

    for (const tile of gameState.tiles) {
      if (tile.hit) continue;
      if (tile.midi === midi) {
        const dist = Math.abs(tile.y - hitZoneY);
        if (dist < 65 && dist < bestDist) {
          bestDist = dist;
          matchedTile = tile;
        }
      }
    }

    if (matchedTile) {
      matchedTile.hit = true;
      gameState.combo++;
      const pts = bestDist < 22 ? 100 : 60;
      gameState.score += pts + gameState.combo * 10;

      // 2. Sing the Vocal Formant + Hindi Bol AND trigger Dholak rhythm on exact hit!
      playVocalFormantSingingVoice(midi, matchedTile.holdMs * 0.92, matchedTile.word);

      if (matchedTile.stepNum % 2 === 1) {
        triggerDesiPercussionOneShot('dholak_bass', 0.45);
      } else {
        triggerDesiPercussionOneShot('dholak_na', 0.35);
      }
      if (matchedTile.stepNum % 4 === 1) {
        triggerDesiPercussionOneShot('manjira', 0.35);
      }

      if (gameState.combo % 10 === 0) {
        updateStreakAndCoins(10);
      }

      if (gameState.score > gameState.best) {
        gameState.best = gameState.score;
        settings.gameBestScore = gameState.best;
        saveSettings();
      }

      gameState.bursts.push({
        x: matchedTile.x,
        y: hitZoneY,
        radius: 8,
        alpha: 1.0
      });

      const wordDisplay = matchedTile.word ? `"${matchedTile.word}" (${matchedTile.swara})` : matchedTile.swara;
      updateGameScoreboardUI(`★ SINGING: ${wordDisplay} • PERFECT SWARA! (${gameState.combo}x COMBO)`);
    }
  }

  function updateGameScoreboardUI(bannerMsg = null) {
    const elScore = document.getElementById('game-score-val');
    const elCombo = document.getElementById('game-combo-val');
    const elBest = document.getElementById('game-best-val');
    const elBanner = document.getElementById('game-feedback-banner');

    if (elScore) elScore.textContent = String(gameState.score);
    if (elCombo) elCombo.textContent = `${gameState.combo}x`;
    if (elBest) elBest.textContent = String(gameState.best);
    if (bannerMsg && elBanner) elBanner.textContent = bannerMsg;
  }

  function runFallingGameLoop(now) {
    if (!gameState.isRunning) return;

    const canvas = document.getElementById('falling-notes-canvas');
    if (!canvas) return;
    if (canvas.width < 100 || canvas.height < 40) {
      resizeFallingGameCanvas();
    }
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const laneCount = GAME_LANE_MIDIS.length;
    const laneW = w / laneCount;
    const hitZoneY = h - 24;

    const song = GAME_SONGS_DB[gameState.songKey] || GAME_SONGS_DB.hanuman;
    const seq = song.sequence;

    if (now >= gameState.nextSpawnTime) {
      const noteObj = seq[gameState.spawnIndex % seq.length];
      gameState.spawnIndex++;

      const beatDurationMs = ((song.baseBeatMs || 420) * (noteObj.b || 1.0)) / gameState.speedMult;
      gameState.nextSpawnTime = now + beatDurationMs;

      const clampedMidi = noteObj.m < 60 ? noteObj.m + 12 : noteObj.m;
      const laneIdx = Math.max(0, GAME_LANE_MIDIS.indexOf(clampedMidi));
      const swaraLabel = SWARA_NAMES_HINDI[(clampedMidi - 60 + 12) % 12] || 'सा';

      gameState.tiles.push({
        midi: clampedMidi,
        laneIdx,
        x: laneIdx * laneW + laneW * 0.5,
        y: -18,
        swara: swaraLabel,
        word: noteObj.w || '',
        holdMs: beatDurationMs,
        stepNum: gameState.spawnIndex,
        hit: false
      });
    }

    ctx.fillStyle = '#090301';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < laneCount; i++) {
      ctx.strokeStyle = 'rgba(217, 170, 67, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(i * laneW, 0);
      ctx.lineTo(i * laneW, h);
      ctx.stroke();
    }

    ctx.strokeStyle = '#ffba26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, hitZoneY);
    ctx.lineTo(w, hitZoneY);
    ctx.stroke();

    const travelPx = hitZoneY + 18;
    const fallSpeedPxPerFrame = (travelPx / 75) * gameState.speedMult;

    for (let i = gameState.tiles.length - 1; i >= 0; i--) {
      const tile = gameState.tiles[i];
      tile.y += fallSpeedPxPerFrame;

      if (gameState.autoBot && !tile.hit && tile.y >= hitZoneY - 3) {
        const padBtn = document.querySelector(`.game-pad-btn[data-midi="${tile.midi}"]`);
        triggerGamePadHit(tile.midi, padBtn, tile.holdMs, tile.word);
      }

      if (tile.hit) {
        gameState.tiles.splice(i, 1);
        continue;
      }

      if (tile.y > h + 20) {
        gameState.combo = 0;
        updateGameScoreboardUI(`MISSED "${tile.word || tile.swara}" — TAP PADS ON THE GOLD LINE!`);
        gameState.tiles.splice(i, 1);
        continue;
      }

      const tileW = Math.max(32, laneW - 4);
      const tileH = 30;
      const tx = tile.x - tileW / 2;
      const ty = tile.y - tileH / 2;

      ctx.fillStyle = '#d9aa43';
      ctx.strokeStyle = '#fff1b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(tx, ty, tileW, tileH, 6) : ctx.rect(tx, ty, tileW, tileH);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1a0b02';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (tile.word) {
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(tile.word, tile.x, tile.y - 5);
        ctx.font = 'bold 10px Georgia, serif';
        ctx.fillText(tile.swara, tile.x, tile.y + 7);
      } else {
        ctx.font = 'bold 12px Georgia, serif';
        ctx.fillText(tile.swara, tile.x, tile.y);
      }
    }

    for (let i = gameState.bursts.length - 1; i >= 0; i--) {
      const b = gameState.bursts[i];
      b.radius += 1.8;
      b.alpha -= 0.05;
      if (b.alpha <= 0) {
        gameState.bursts.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(45, 255, 122, ${b.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    gameState.rafId = requestAnimationFrame(runFallingGameLoop);
  }

  function renderIdleFallingGameCanvas() {
    const canvas = document.getElementById('falling-notes-canvas');
    if (!canvas) return;
    resizeFallingGameCanvas();
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#090301';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#fff1b8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TAP "▶ START" ABOVE TO HEAR HARMONIUM DHUN + VOCAL BOL SINGING!', w / 2, h / 2);
  }

  /* ========================================================================
     23. STUDIO PAGE 2: LIVE SINGING SUR-METER & RIYAZ PITCH GRAPH ENGINE
     ======================================================================== */
  const surMeterState = {
    isActive: false,
    stream: null,
    analyser: null,
    buffer: null,
    history: [],
    rafId: null
  };

  function setupPage2LiveSurMeter() {
    const btnToggle = document.getElementById('btn-sur-toggle');
    const btnRefSa = document.getElementById('btn-sur-ref-sa');

    if (btnToggle) {
      btnToggle.addEventListener('click', async () => {
        initAudioEngine();
        if (!surMeterState.isActive) {
          try {
            surMeterState.stream = await navigator.mediaDevices.getUserMedia({
              audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
              video: false
            });
            const src = audioCtx.createMediaStreamSource(surMeterState.stream);
            surMeterState.analyser = audioCtx.createAnalyser();
            surMeterState.analyser.fftSize = 2048;
            surMeterState.buffer = new Float32Array(surMeterState.analyser.fftSize);
            src.connect(surMeterState.analyser);

            surMeterState.isActive = true;
            btnToggle.setAttribute('aria-pressed', 'true');
            btnToggle.innerHTML = '&#9632; STOP VOCAL SUR-METER';
            runSurMeterLoop();
          } catch (err) {
            alert('Microphone permission is required for Live Vocal Sur-Meter pitch detection.');
          }
        } else {
          stopLiveSurMeter();
        }
      });
    }

    if (btnRefSa) {
      btnRefSa.addEventListener('click', () => {
        initAudioEngine();
        const btnTanpura = document.getElementById('btn-tanpura-toggle');
        if (btnTanpura) btnTanpura.click();
      });
    }

    drawSurPitchGraph();
  }

  function stopLiveSurMeter() {
    surMeterState.isActive = false;
    if (surMeterState.rafId) {
      cancelAnimationFrame(surMeterState.rafId);
      surMeterState.rafId = null;
    }
    if (surMeterState.stream) {
      surMeterState.stream.getTracks().forEach((t) => t.stop());
      surMeterState.stream = null;
    }
    const btnToggle = document.getElementById('btn-sur-toggle');
    if (btnToggle) {
      btnToggle.setAttribute('aria-pressed', 'false');
      btnToggle.innerHTML = '&#127908; START VOCAL SUR-METER';
    }
  }

  function detectPitchAutocorrelation(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) {
      rms += buf[i] * buf[i];
    }
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.006) return -1;

    const minPeriod = Math.floor(sampleRate / 900);
    const maxPeriod = Math.floor(sampleRate / 80);
    let bestOffset = -1;
    let bestNormCorr = 0;

    for (let offset = minPeriod; offset <= maxPeriod; offset++) {
      let corr = 0;
      let normA = 0;
      let normB = 0;
      for (let i = 0; i < 900; i++) {
        const a = buf[i];
        const b = buf[i + offset];
        corr += a * b;
        normA += a * a;
        normB += b * b;
      }
      const denom = Math.sqrt(normA * normB);
      const normCorr = denom > 0 ? corr / denom : 0;
      if (normCorr > bestNormCorr) {
        bestNormCorr = normCorr;
        bestOffset = offset;
      }
    }

    if (bestOffset > 0 && bestNormCorr > 0.62) {
      return sampleRate / bestOffset;
    }
    return -1;
  }

  function runSurMeterLoop() {
    if (!surMeterState.isActive || !surMeterState.analyser) return;

    surMeterState.analyser.getFloatTimeDomainData(surMeterState.buffer);
    const detectedHz = detectPitchAutocorrelation(surMeterState.buffer, audioCtx.sampleRate);

    const elSwara = document.getElementById('sur-detected-swara');
    const elHz = document.getElementById('sur-detected-hz');
    const elCents = document.getElementById('sur-cents-off');
    const elNeedle = document.getElementById('sur-needle-dot');
    const elMsg = document.getElementById('sur-accuracy-label');
    const elScore = document.getElementById('sur-stability-score');

    if (detectedHz > 80 && detectedHz < 900) {
      const a4 = settings.concertPitch;
      const exactMidi = 69 + 12 * Math.log2(detectedHz / a4);
      const nearestMidi = Math.round(exactMidi);
      const centsOff = Math.round((exactMidi - nearestMidi) * 100);

      const relativeToTonic = ((nearestMidi - (60 + settings.transposeSemitones)) % 12 + 12) % 12;
      const hindiSwara = SWARA_NAMES_HINDI[relativeToTonic];
      const westernNote = WESTERN_NOTE_NAMES[(nearestMidi % 12 + 12) % 12];
      const octaveNum = Math.floor(nearestMidi / 12) - 1;

      if (elSwara) elSwara.textContent = `${hindiSwara} (${westernNote}${octaveNum})`;
      if (elHz) elHz.textContent = `${detectedHz.toFixed(1)} Hz`;
      if (elCents) elCents.textContent = `${centsOff >= 0 ? '+' : ''}${centsOff} cents`;

      if (elNeedle) {
        const pct = Math.max(5, Math.min(95, 50 + centsOff));
        elNeedle.style.left = `${pct}%`;
      }

      const accuracyPct = Math.max(0, 100 - Math.abs(centsOff) * 2);
      if (elScore) elScore.textContent = `Sur Accuracy: ${accuracyPct}%`;

      if (elMsg) {
        if (Math.abs(centsOff) <= 12) {
          elMsg.textContent = '★ PERFECT PAKKA SUR! Hold your breath steady!';
          elMsg.style.color = '#2dff7a';
        } else if (centsOff < -12) {
          elMsg.textContent = '↑ Slightly Low (Komal) — raise your vocal pitch slightly';
          elMsg.style.color = '#ffba26';
        } else {
          elMsg.textContent = '↓ Slightly High (Tivra) — relax your vocal pitch slightly';
          elMsg.style.color = '#ffba26';
        }
      }

      surMeterState.history.push(relativeToTonic + centsOff / 100);
      if (surMeterState.history.length > 140) surMeterState.history.shift();
    }

    drawSurPitchGraph();
    surMeterState.rafId = requestAnimationFrame(runSurMeterLoop);
  }

  function drawSurPitchGraph() {
    const canvas = document.getElementById('sur-pitch-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#05120a';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 12; i++) {
      const y = h - ((i + 0.5) / 12) * h;
      ctx.strokeStyle = i === 0 || i === 7 ? 'rgba(217, 170, 67, 0.35)' : 'rgba(59, 255, 157, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(w, y);
      ctx.stroke();

      ctx.fillStyle = '#d9aa43';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(SWARA_NAMES_HINDI[i], 3, y + 3);
    }

    if (surMeterState.history.length < 2) return;

    ctx.strokeStyle = '#3bff9d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const stepX = (w - 38) / 140;

    for (let i = 0; i < surMeterState.history.length; i++) {
      const val = Math.max(0, Math.min(11.9, surMeterState.history[i]));
      const x = 38 + i * stepX;
      const y = h - ((val + 0.5) / 12) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  /* ========================================================================
     24. STUDIO PAGE 3: AUTHENTIC BHAJAN DHOLAK, MANJIRA & SHANKH DSP ENGINE
     ======================================================================== */
  const rhythmPadState = {
    activeLoop: null,
    timerId: null,
    stepIndex: 0
  };

  function setupPage3BhajanRhythmPad() {
    const loopPads = document.querySelectorAll('.rhythm-pad-card.loop-pad');
    const oneShotPads = document.querySelectorAll('.rhythm-pad-card.oneshot-pad');
    const btnStopAll = document.getElementById('btn-rhythm-stop-all');

    loopPads.forEach((pad) => {
      pad.addEventListener('click', () => {
        initAudioEngine();
        const loopName = pad.dataset.loop;

        if (rhythmPadState.activeLoop === loopName) {
          stopRhythmPadLoops();
        } else {
          loopPads.forEach((p) => p.setAttribute('aria-pressed', 'false'));
          pad.setAttribute('aria-pressed', 'true');
          restartRhythmPadLoop(loopName);
        }
      });
    });

    oneShotPads.forEach((pad) => {
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        initAudioEngine();
        const sfx = pad.dataset.sfx;
        triggerDesiPercussionOneShot(sfx, 1.0);
        pad.classList.add('pad-active');
        setTimeout(() => pad.classList.remove('pad-active'), 160);
      });
    });

    if (btnStopAll) {
      btnStopAll.addEventListener('click', () => stopRhythmPadLoops());
    }
  }

  function restartRhythmPadLoop(loopName) {
    if (rhythmPadState.timerId) clearInterval(rhythmPadState.timerId);
    rhythmPadState.activeLoop = loopName;
    rhythmPadState.stepIndex = 0;

    const stepMs = Math.max(115, (60 / tablaState.bpm) * 500);
    runRhythmLoopStep();
    rhythmPadState.timerId = setInterval(runRhythmLoopStep, stepMs);
  }

  function stopRhythmPadLoops() {
    if (rhythmPadState.timerId) {
      clearInterval(rhythmPadState.timerId);
      rhythmPadState.timerId = null;
    }
    rhythmPadState.activeLoop = null;
    document.querySelectorAll('.rhythm-pad-card.loop-pad').forEach((p) => {
      p.setAttribute('aria-pressed', 'false');
    });
  }

  function runRhythmLoopStep() {
    if (!isAudioInitialized || !audioCtx || !rhythmPadState.activeLoop) return;
    const s = rhythmPadState.stepIndex;
    rhythmPadState.stepIndex++;

    const loop = rhythmPadState.activeLoop;

    if (loop === 'keherwa') {
      const step = s % 8;
      if (step === 0 || step === 6) triggerDesiPercussionOneShot('dholak_bass', 0.9);
      if (step === 0 || step === 2 || step === 4 || step === 6 || step === 7) triggerDesiPercussionOneShot('dholak_na', 0.8);
      if (step === 0 || step === 4) triggerDesiPercussionOneShot('manjira', 0.75);
    } else if (loop === 'dadra') {
      const step = s % 6;
      if (step === 0 || step === 1 || step === 3) triggerDesiPercussionOneShot('dholak_bass', 0.9);
      if (step === 0 || step === 2 || step === 4 || step === 5) triggerDesiPercussionOneShot('dholak_na', 0.8);
      if (step === 0 || step === 3) triggerDesiPercussionOneShot('manjira', 0.75);
    } else if (loop === 'bhajani') {
      const step = s % 8;
      if (step === 0 || step === 1 || step === 4 || step === 5) triggerDesiPercussionOneShot('dholak_bass', 0.95);
      if (step === 2 || step === 3 || step === 6 || step === 7) triggerDesiPercussionOneShot('dholak_na', 0.85);
      if (step % 2 === 0) triggerDesiPercussionOneShot('manjira', 0.85);
    } else if (loop === 'garba') {
      const step = s % 8;
      if (step === 0 || step === 3 || step === 4 || step === 6) triggerDesiPercussionOneShot('dholak_bass', 1.0);
      if (step === 0 || step === 2 || step === 5 || step === 7) triggerDesiPercussionOneShot('dholak_na', 0.9);
      if (step === 0 || step === 4) triggerDesiPercussionOneShot('manjira', 0.8);
    }
  }

  function triggerDesiPercussionOneShot(type, vel = 1.0) {
    if (!isAudioInitialized || !audioCtx) return;
    const now = audioCtx.currentTime;

    if (type === 'dholak_bass') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);
      osc.frequency.linearRampToValueAtTime(74, now + 0.19);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.32);

      gain.gain.setValueAtTime(0.55 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      osc.connect(gain);
      gain.connect(masterLimiter);
      osc.start(now);
      osc.stop(now + 0.35);

      if (sharedNoiseBuffer) {
        const slap = audioCtx.createBufferSource();
        slap.buffer = sharedNoiseBuffer;
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'bandpass';
        lp.frequency.setValueAtTime(420, now);
        lp.Q.setValueAtTime(1.8, now);
        const sg = audioCtx.createGain();
        sg.gain.setValueAtTime(0.24 * vel, now);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        slap.connect(lp);
        lp.connect(sg);
        sg.connect(masterLimiter);
        slap.start(now);
        slap.stop(now + 0.05);
      }
    } else if (type === 'dholak_na') {
      const osc = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(415, now);
      osc.frequency.exponentialRampToValueAtTime(288, now + 0.09);
      osc2.frequency.setValueAtTime(830, now);
      osc2.frequency.exponentialRampToValueAtTime(540, now + 0.06);

      gain.gain.setValueAtTime(0.38 * vel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(masterLimiter);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.15);
      osc2.stop(now + 0.15);

      if (sharedNoiseBuffer) {
        const crack = audioCtx.createBufferSource();
        crack.buffer = sharedNoiseBuffer;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2400, now);
        bp.Q.setValueAtTime(2.0, now);
        const cg = audioCtx.createGain();
        cg.gain.setValueAtTime(0.28 * vel, now);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
        crack.connect(bp);
        bp.connect(cg);
        cg.connect(masterLimiter);
        crack.start(now);
        crack.stop(now + 0.04);
      }
    } else if (type === 'manjira') {
      if (sharedNoiseBuffer) {
        const metalNoise = audioCtx.createBufferSource();
        metalNoise.buffer = sharedNoiseBuffer;
        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5200, now);
        const ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.24 * vel, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        metalNoise.connect(hp);
        hp.connect(ng);
        ng.connect(masterLimiter);
        metalNoise.start(now);
        metalNoise.stop(now + 0.25);
      }

      [4180, 5630, 7420, 9180].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime((0.11 * vel) / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        osc.connect(gain);
        gain.connect(masterLimiter);
        osc.start(now);
        osc.stop(now + 0.3);
      });
    } else if (type === 'shankh_bell' || type === 'bell' || type === 'shankh') {
      const bellBase = 784.0;
      [1.0, 2.756, 5.404].forEach((mult, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bellBase * mult, now);

        gain.gain.setValueAtTime((0.22 * vel) / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

        osc.connect(gain);
        gain.connect(masterLimiter);
        osc.start(now);
        osc.stop(now + 1.85);
      });

      const shankhFreq = computeNoteFrequency(67);
      const sOsc1 = audioCtx.createOscillator();
      const sOsc2 = audioCtx.createOscillator();
      sOsc1.type = 'sawtooth';
      sOsc2.type = 'triangle';
      sOsc1.frequency.setValueAtTime(shankhFreq * 0.97, now);
      sOsc1.frequency.linearRampToValueAtTime(shankhFreq, now + 0.25);
      sOsc2.frequency.setValueAtTime(shankhFreq * 1.99, now);

      const sFilter = audioCtx.createBiquadFilter();
      sFilter.type = 'bandpass';
      sFilter.frequency.setValueAtTime(shankhFreq * 2.2, now);
      sFilter.Q.setValueAtTime(2.6, now);

      const sGain = audioCtx.createGain();
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.28 * vel, now + 0.35);
      sGain.gain.setValueAtTime(0.28 * vel, now + 1.45);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.25);

      sOsc1.connect(sFilter);
      sOsc2.connect(sFilter);
      sFilter.connect(sGain);
      sGain.connect(masterLimiter);

      sOsc1.start(now);
      sOsc2.start(now);
      sOsc1.stop(now + 2.3);
      sOsc2.stop(now + 2.3);
    }
  }

  /* ========================================================================
     25. STUDIO PAGE 4: 4-IN-1 INDIAN INSTRUMENT SWITCHER
     ======================================================================== */
  const INSTRUMENT_NAMES = {
    harmonium: 'Tone: Palitana Harmonium',
    casio: 'Tone: Casio / Benjo Lead',
    bansuri: 'Tone: Vrindavan Bansuri',
    sitar: 'Tone: Royal Sitar & Santoor'
  };

  function setupPage4InstrumentSwitcher() {
    const cards = document.querySelectorAll('.inst-switch-card');
    const pill = document.getElementById('active-engine-pill');
    const btnPlayNow = document.getElementById('btn-inst-play-now');

    const applyInstrumentSelection = (instKey, audition = false) => {
      settings.activeInstrument = instKey;
      forceHarmoniumReedTone = false;
      saveSettings();

      cards.forEach((c) => {
        const isMatch = c.dataset.inst === instKey;
        c.classList.toggle('active', isMatch);
        c.setAttribute('aria-pressed', String(isMatch));
      });

      if (pill) {
        pill.textContent = INSTRUMENT_NAMES[instKey] || 'Tone: Palitana Harmonium';
      }

      if (audition) {
        initAudioEngine();
        physicsState.reservoirPressure = 0.92;
        [60, 64, 67, 72].forEach((m, idx) => {
          setTimeout(() => {
            playTimedMelodyNote(m, 260);
          }, idx * 160);
        });
      }
    };

    applyInstrumentSelection(settings.activeInstrument || 'harmonium', false);

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        applyInstrumentSelection(card.dataset.inst, true);
      });
    });

    if (btnPlayNow) {
      btnPlayNow.addEventListener('click', () => {
        const overlay = document.getElementById('studio-pages-overlay');
        if (overlay) overlay.classList.add('hidden');
      });
    }
  }

  /* ========================================================================
     26. STUDIO PAGE 5: 1-CLICK VIRAL REEL & SHORTS VIDEO MAKER
     ======================================================================== */
  const reelState = {
    isRecordingVideo: false,
    recorder: null,
    chunks: [],
    videoBlobUrl: null,
    demoTimerId: null,
    demoStepIdx: 0,
    recStartMs: 0,
    angle: 0
  };

  function setupPage5ViralReelMaker() {
    const canvas = document.getElementById('reel-video-canvas');
    const btnRender = document.getElementById('btn-render-reel');
    const linkDownload = document.getElementById('btn-download-reel');
    const elStatus = document.getElementById('reel-export-status');

    if (canvas) {
      requestAnimationFrame(renderReelCanvasLoop);
    }

    if (!btnRender || !canvas) return;

    btnRender.addEventListener('click', () => {
      initAudioEngine();

      if (!reelState.isRecordingVideo) {
        if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
          alert('Video captureStream is not supported on this browser.');
          return;
        }

        startReelConcertAutoPerformance();

        const canvasStream = canvas.captureStream(30);
        const combinedStream = new MediaStream();

        canvasStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
        if (recorderDestNode && recorderDestNode.stream) {
          recorderDestNode.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
        }

        reelState.chunks = [];
        let mimeType = 'video/webm';
        if (MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported('video/webm')) {
          mimeType = MediaRecorder.isTypeSupported('audio/mp4') ? 'video/mp4' : '';
        }

        reelState.recorder = mimeType
          ? new MediaRecorder(combinedStream, { mimeType })
          : new MediaRecorder(combinedStream);

        reelState.recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) reelState.chunks.push(ev.data);
        };

        reelState.recorder.onstop = () => {
          stopReelConcertAutoPerformance();
          const blob = new Blob(reelState.chunks, { type: reelState.recorder.mimeType || 'video/webm' });
          if (reelState.videoBlobUrl) URL.revokeObjectURL(reelState.videoBlobUrl);
          reelState.videoBlobUrl = URL.createObjectURL(blob);

          if (linkDownload) {
            linkDownload.href = reelState.videoBlobUrl;
            const ext = (reelState.recorder.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
            linkDownload.download = `SurSangam-Viral-Reel-${Date.now()}.${ext}`;
            linkDownload.classList.remove('disabled');
          }
          if (elStatus) {
            elStatus.textContent = '★ VIDEO + AUDIO READY! Tap "DOWNLOAD VIDEO" to share on Reels, Shorts & WhatsApp!';
            elStatus.style.color = '#2dff7a';
          }
          updateStreakAndCoins(25);
        };

        reelState.recorder.start(200);
        reelState.isRecordingVideo = true;
        reelState.recStartMs = Date.now();
        btnRender.setAttribute('aria-pressed', 'true');
        btnRender.innerHTML = '&#9632; STOP &amp; FINISH VIDEO';
        if (elStatus) {
          elStatus.textContent = '● RECORDING LIVE HARMONIUM VIDEO + AUDIO... Tap "STOP & FINISH VIDEO" after 8-15s!';
          elStatus.style.color = '#ff334b';
        }
      } else {
        if (reelState.recorder && reelState.recorder.state !== 'inactive') {
          reelState.recorder.stop();
        }
        reelState.isRecordingVideo = false;
        btnRender.setAttribute('aria-pressed', 'false');
        btnRender.innerHTML = '&#127916; RECORD LIVE VIDEO REEL';
      }
    });
  }

  function startReelConcertAutoPerformance() {
    stopReelConcertAutoPerformance();
    physicsState.reservoirPressure = 0.92;
    reelState.demoStepIdx = 0;

    const song = GAME_SONGS_DB[gameState.songKey] || GAME_SONGS_DB.hanuman;
    const seq = song.sequence;

    const playNextReelNote = () => {
      if (!reelState.isRecordingVideo) return;
      const item = seq[reelState.demoStepIdx % seq.length];
      reelState.demoStepIdx++;

      const holdMs = 390 * (item.b || 1.0);
      playTimedMelodyNote(item.m, holdMs * 0.92);
      playVocalFormantSingingVoice(item.m, holdMs * 0.88, item.w);

      if (reelState.demoStepIdx % 2 === 1) {
        triggerDesiPercussionOneShot('dholak_bass', 0.45);
      } else {
        triggerDesiPercussionOneShot('dholak_na', 0.35);
      }
      if (reelState.demoStepIdx % 4 === 1) {
        triggerDesiPercussionOneShot('manjira', 0.35);
      }
    };

    playNextReelNote();
    reelState.demoTimerId = setInterval(playNextReelNote, 410);
  }

  function stopReelConcertAutoPerformance() {
    if (reelState.demoTimerId) {
      clearInterval(reelState.demoTimerId);
      reelState.demoTimerId = null;
    }
    Array.from(heldPrimaryMidis).forEach((m) => stopNote(m));
  }

  const reelFreqData = new Uint8Array(64);

  function renderReelCanvasLoop() {
    const canvas = document.getElementById('reel-video-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    reelState.angle += 0.04;

    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.75);
    bgGrad.addColorStop(0, '#4a200a');
    bgGrad.addColorStop(1, '#120601');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#d9aa43';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = '#fff1b8';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ॐ SUR-SANGAM PRO CONCERT STUDIO', w / 2, 22);

    if (reelState.isRecordingVideo) {
      const elapsedSec = Math.floor((Date.now() - reelState.recStartMs) / 1000);
      ctx.fillStyle = '#ff334b';
      ctx.font = 'bold 9.5px Courier New, monospace';
      ctx.fillText(`● LIVE REC ${elapsedSec}s`, w / 2, 36);
    }

    if (isAudioInitialized && analyserNode) {
      analyserNode.getByteFrequencyData(reelFreqData);
    }

    const barCount = 24;
    const barW = (w - 40) / barCount;
    for (let i = 0; i < barCount; i++) {
      const rawVal = isAudioInitialized ? reelFreqData[i] : 0;
      const animatedVal = rawVal > 8 ? rawVal : 18 + Math.sin(reelState.angle + i * 0.45) * 12;
      const barH = Math.max(4, (animatedVal / 255) * 64);
      const bx = 20 + i * barW;
      const by = h - 50 - barH;

      ctx.fillStyle = i % 2 === 0 ? '#ffba26' : '#3bff9d';
      ctx.fillRect(bx, by, barW - 2, barH);
    }

    ctx.fillStyle = '#fff1b8';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(lastActiveSwaraText, w / 2, h / 2 - 10);

    ctx.fillStyle = '#3bff9d';
    ctx.font = 'bold 10.5px Courier New, monospace';
    const activeToneText = INSTRUMENT_NAMES[settings.activeInstrument] || 'Tone: Palitana Harmonium';
    ctx.fillText(`${lastActiveFreqText} • ${activeToneText}`, w / 2, h / 2 + 10);

    const titleInput = document.getElementById('reel-song-title');
    const artistInput = document.getElementById('reel-artist-name');
    const songTitle = titleInput ? titleInput.value : 'Raga Yaman • Live Harmonium';
    const artistName = artistInput ? artistInput.value : 'SurSangam Pro';

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(songTitle, w / 2, h - 28);

    ctx.fillStyle = '#d9aa43';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.fillText(artistName, w / 2, h - 13);

    requestAnimationFrame(renderReelCanvasLoop);
  }

  /* ========================================================================
     27. STUDIO PAGE 6: 24-PAD DESI DJ LAUNCHPAD & NASHIK DHOL REMIX STUDIO
     (16-Step Phase-Locked Quantized Sequencer + 24 Custom DSP Engines +
     60fps Neon Cyan Mirrored Waveform Visualizer + Auto-DJ Party Mixer)
     ======================================================================== */
  const djStudioState = {
    activeLoops: new Set(),
    seqTimerId: null,
    step16: 0,
    autoDjEnabled: false,
    autoDjBarCount: 0,
    waveTimeArray: new Uint8Array(512),
    idleWavePhase: 0
  };

  function setupPage6DesiDjLaunchpad() {
    const allDjPads = document.querySelectorAll('.dj-pad');
    const btnAutoMix = document.getElementById('btn-dj-automix');
    const btnStopDj = document.getElementById('btn-dj-stop-all');
    const waveCanvas = document.getElementById('dj-waveform-canvas');

    allDjPads.forEach((pad) => {
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        initAudioEngine();
        const padId = pad.dataset.djpad;
        const isLoopPad = pad.classList.contains('loop-dj-pad');

        if (isLoopPad) {
          if (djStudioState.activeLoops.has(padId)) {
            djStudioState.activeLoops.delete(padId);
            pad.setAttribute('aria-pressed', 'false');
            if (djStudioState.activeLoops.size === 0) {
              stopDjQuantizedSequencer();
            }
          } else {
            djStudioState.activeLoops.add(padId);
            pad.setAttribute('aria-pressed', 'true');
            if (!djStudioState.seqTimerId) {
              restartDjQuantizedSequencer();
            }
          }
        } else {
          // One-Shot Drop / Synth / Horn / Voice Tag Pad
          pad.classList.add('dj-pad-active');
          setTimeout(() => pad.classList.remove('dj-pad-active'), 180);
          triggerDjOneShotDSP(padId);
        }

        updateStreakAndCoins(2);
      });
    });

    if (btnAutoMix) {
      btnAutoMix.addEventListener('click', () => {
        initAudioEngine();
        djStudioState.autoDjEnabled = !djStudioState.autoDjEnabled;
        btnAutoMix.setAttribute('aria-pressed', String(djStudioState.autoDjEnabled));

        if (djStudioState.autoDjEnabled) {
          applyAutoDjPresetScene(0);
          if (!djStudioState.seqTimerId) restartDjQuantizedSequencer();
        }
      });
    }

    if (btnStopDj) {
      btnStopDj.addEventListener('click', () => {
        stopAllDjLoopsAndAutoMix();
      });
    }

    if (waveCanvas) {
      requestAnimationFrame(renderDjNeonWaveformLoop);
    }
  }

  function applyAutoDjPresetScene(sceneIdx) {
    const scenes = [
      ['nashik_dhol', 'tasha_roll', 'bassline_1'],
      ['punjabi_bhangra', 'bhangra_loop_1', 'edm_bass_drop'],
      ['nashik_dhol', 'tasha_roll', 'edm_bass_drop', 'shehnai_lead'],
      ['rhythm_1', 'rhythm_2', 'bhangra_loop_2', 'bassline_1']
    ];
    const chosen = scenes[sceneIdx % scenes.length];

    djStudioState.activeLoops.clear();
    chosen.forEach((id) => djStudioState.activeLoops.add(id));

    document.querySelectorAll('.dj-pad.loop-dj-pad').forEach((pad) => {
      const active = djStudioState.activeLoops.has(pad.dataset.djpad);
      pad.setAttribute('aria-pressed', String(active));
    });
  }

  function restartDjQuantizedSequencer() {
    if (djStudioState.seqTimerId) clearInterval(djStudioState.seqTimerId);
    // 16th-note step resolution locked to studio BPM
    const step16Ms = Math.max(85, (60 / tablaState.bpm) * 250);
    runDjSequencerStep();
    djStudioState.seqTimerId = setInterval(runDjSequencerStep, step16Ms);
  }

  function stopDjQuantizedSequencer() {
    if (djStudioState.seqTimerId) {
      clearInterval(djStudioState.seqTimerId);
      djStudioState.seqTimerId = null;
    }
    djStudioState.step16 = 0;
  }

  function stopAllDjLoopsAndAutoMix() {
    stopDjQuantizedSequencer();
    djStudioState.activeLoops.clear();
    djStudioState.autoDjEnabled = false;

    const btnAutoMix = document.getElementById('btn-dj-automix');
    if (btnAutoMix) btnAutoMix.setAttribute('aria-pressed', 'false');

    document.querySelectorAll('.dj-pad.loop-dj-pad').forEach((p) => {
      p.setAttribute('aria-pressed', 'false');
    });
  }

  // 16-Step Master Quantized DJ Sequencer (Keeps all 10 DJ Loops 100% Phase-Locked!)
  function runDjSequencerStep() {
    if (!isAudioInitialized || !audioCtx || djStudioState.activeLoops.size === 0) return;

    const step = djStudioState.step16 % 16;
    djStudioState.step16++;

    // Auto-DJ Mix Scene Progression & Automatic Drops every 2 bars
    if (djStudioState.autoDjEnabled && step === 0) {
      djStudioState.autoDjBarCount++;
      if (djStudioState.autoDjBarCount % 2 === 0) {
        applyAutoDjPresetScene(djStudioState.autoDjBarCount / 2);
        triggerDjOneShotDSP(djStudioState.autoDjBarCount % 4 === 0 ? 'horn_lead' : 'cymbal_crash');
      }
    }

    const loops = djStudioState.activeLoops;

    // 1. Nashik Dhol 1 (Heavy Ganpati Procession Barrel Dhol)
    if (loops.has('nashik_dhol')) {
      if (step === 0 || step === 3 || step === 6 || step === 8 || step === 11 || step === 14) {
        playNashikDholBoom(step === 0 || step === 8 ? 1.0 : 0.78);
      }
      if (step === 4 || step === 12 || step === 15) {
        playTashaHit(0.75);
      }
    }

    // 2. Tasha Roll (Rapid Copper-Bowl Metallic Machine-Gun Roll)
    if (loops.has('tasha_roll')) {
      playTashaHit(step % 4 === 0 ? 0.95 : 0.62);
      if (step % 2 === 1) {
        setTimeout(() => playTashaHit(0.48), 45);
      }
    }

    // 3. Punjabi Bhangra 2 (Syncopated Chak-Dhoom Bhangra Groove)
    if (loops.has('punjabi_bhangra')) {
      if (step === 0 || step === 3 || step === 8 || step === 11) {
        triggerDesiPercussionOneShot('dholak_bass', 1.0);
      }
      if (step === 2 || step === 4 || step === 6 || step === 10 || step === 12 || step === 14) {
        triggerDesiPercussionOneShot('dholak_na', 0.92);
      }
    }

    // 4. EDM Bass Drop 3 (Club Four-on-the-Floor Kick + Offbeat Hat + Clap)
    if (loops.has('edm_bass_drop')) {
      if (step % 4 === 0) playEdmClubKick(1.0);
      if (step % 4 === 2) playEdmHiHat(0.75);
      if (step === 4 || step === 12) playEdmClap(0.85);
    }

    // 5. Shehnai Lead 4 (Celebratory Baraat Melodic Hook synced to Tonic)
    if (loops.has('shehnai_lead')) {
      const shehnaiPattern = [60, null, 64, 67, 69, null, 67, 64, 62, null, 64, 62, 60, null, 59, 60];
      const note = shehnaiPattern[step];
      if (note !== null) {
        playShehnaiNoteDSP(note, 0.18, 0.42);
      }
    }

    // 6. Rhythm 1 (Desi Electro Clap + Woodblock + Shaker)
    if (loops.has('rhythm_1')) {
      if (step % 2 === 0) playEdmHiHat(0.5);
      if (step === 4 || step === 12) playEdmClap(0.7);
      if (step === 2 || step === 7 || step === 10 || step === 15) {
        triggerDesiPercussionOneShot('dholak_na', 0.65);
      }
    }

    // 7. Rhythm 2 (Fast Stage Manjira + Rimshot Groove)
    if (loops.has('rhythm_2')) {
      if (step % 2 === 0) triggerDesiPercussionOneShot('manjira', 0.72);
      if (step === 0 || step === 6 || step === 10) triggerDesiPercussionOneShot('dholak_bass', 0.75);
    }

    // 8. Bhangra Loop 1 (Punjabi Tumbi Twang Riff)
    if (loops.has('bhangra_loop_1')) {
      const tumbiNotes = [60, null, 60, 63, 67, null, 65, 63, 60, null, 63, 65, 67, null, 63, 60];
      const tn = tumbiNotes[step];
      if (tn !== null) playTumbiPluckDSP(tn, 0.14);
    }

    // 9. Bhangra Loop 2 (Fast Dholki + Chimta Jingle)
    if (loops.has('bhangra_loop_2')) {
      if (step % 2 === 1) triggerDesiPercussionOneShot('manjira', 0.55);
      if (step === 0 || step === 3 || step === 6 || step === 10 || step === 13) {
        triggerDesiPercussionOneShot('dholak_na', 0.8);
      }
    }

    // 10. Bassline 1 (Rolling 808 Sub-Bass + Acid Sawtooth Bassline)
    if (loops.has('bassline_1')) {
      const bassMidis = [36, null, 36, 39, 43, null, 41, 39, 36, null, 39, 41, 43, null, 39, 36];
      const bm = bassMidis[step];
      if (bm !== null) play808SubBassNote(bm, 0.16);
    }
  }

  // Trigger One-Shot DJ Drops, Synths, Air-Horn & Custom Voice Tag
  function triggerDjOneShotDSP(padId) {
    if (!isAudioInitialized || !audioCtx) return;
    const now = audioCtx.currentTime;

    if (padId === 'dj_voice_tag') {
      // Custom DJ Voice Tag from Input Box + Laser Riser
      const tagInput = document.getElementById('dj-voice-tag-input');
      const text = (tagInput && tagInput.value.trim()) ? tagInput.value.trim() : 'DJ Sarthak Remix!';
      playDjLaserSweep();
      if (typeof window.speechSynthesis !== 'undefined') {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'hi-IN';
          if (cachedHindiVoice) u.voice = cachedHindiVoice;
          u.pitch = 0.85;
          u.rate = 1.05;
          u.volume = 1.0;
          window.speechSynthesis.speak(u);
        } catch (e) {}
      }
    } else if (padId === 'dhol_drop_1') {
      [0, 110, 220, 330].forEach((delay, idx) => {
        setTimeout(() => {
          playNashikDholBoom(1.0);
          playTashaHit(0.95);
          if (idx === 3) playEdmClubKick(1.1);
        }, delay);
      });
    } else if (padId === 'dhol_drop_2') {
      [0, 80, 160, 260, 360].forEach((delay) => {
        setTimeout(() => {
          triggerDesiPercussionOneShot('dholak_bass', 1.0);
          playTashaHit(0.9);
        }, delay);
      });
    } else if (padId === 'snare_roll') {
      for (let i = 0; i < 10; i++) {
        setTimeout(() => {
          playTashaHit(0.4 + i * 0.06, 600 + i * 95);
        }, i * 55);
      }
    } else if (padId === 'cymbal_crash') {
      playEdmClubKick(1.1);
      if (sharedNoiseBuffer) {
        const src = audioCtx.createBufferSource();
        src.buffer = sharedNoiseBuffer;
        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3200, now);
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        src.connect(hp);
        hp.connect(g);
        g.connect(masterLimiter);
        src.start(now);
        src.stop(now + 1.4);
      }
    } else if (padId === 'bhangra_vocals') {
      playVocalFormantSingingVoice(67, 340, 'होइ! बल्ले!');
    } else if (padId === 'edm_synth_1') {
      // Super-Saw Festival Brass Chord Stab (Sa + Ga + Pa + Taar Sa)
      [60, 64, 67, 72].forEach((m) => {
        const freq = computeNoteFrequency(m);
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        osc.connect(g);
        g.connect(masterLimiter);
        osc.start(now);
        osc.stop(now + 0.46);
      });
    } else if (padId === 'edm_synth_2') {
      [60, 63, 67, 70, 72].forEach((m, idx) => {
        setTimeout(() => playTumbiPluckDSP(m, 0.16), idx * 65);
      });
    } else if (padId === 'bassline_2') {
      // Festival LFO Wobble Bass Growl
      const baseF = computeNoteFrequency(36);
      const osc = audioCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseF, now);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, now);
      filter.Q.setValueAtTime(6.0, now);

      const lfo = audioCtx.createOscillator();
      const lfoG = audioCtx.createGain();
      lfo.frequency.setValueAtTime(8.0, now);
      lfoG.gain.setValueAtTime(650, now);
      lfo.connect(lfoG);
      lfoG.connect(filter.frequency);

      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.48, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      osc.connect(filter);
      filter.connect(g);
      g.connect(masterLimiter);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.56);
      lfo.stop(now + 0.56);
    } else if (padId === 'shehnai_melody') {
      [60, 62, 64, 67, 69, 72].forEach((m, idx) => {
        setTimeout(() => playShehnaiNoteDSP(m, 0.22, 0.48), idx * 105);
      });
    } else if (padId === 'shehnai_fx') {
      // Nagin Been Microtonal Pitch-Slide Flourish
      [60, 63, 66, 67, 68, 67, 66, 63, 60].forEach((m, idx) => {
        setTimeout(() => playShehnaiNoteDSP(m, 0.16, 0.48), idx * 85);
      });
    } else if (padId === 'voice_fx') {
      playDjLaserSweep();
      playVocalFormantSingingVoice(72, 360, 'चक दे! बल्ले बल्ले!');
    } else if (padId === 'horn_lead') {
      // Iconic Desi DJ Triple Air-Horn Blast (Pon-Pon-Pooooon!)
      [
        { delay: 0, dur: 0.13 },
        { delay: 155, dur: 0.13 },
        { delay: 310, dur: 0.48 }
      ].forEach((blast) => {
        setTimeout(() => playDjAirHornBlast(blast.dur), blast.delay);
      });
    } else if (padId === 'drum_fill') {
      [220, 180, 145, 110, 82].forEach((freq, idx) => {
        setTimeout(() => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.45, audioCtx.currentTime + 0.12);
          g.gain.setValueAtTime(0.5, audioCtx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.14);
          osc.connect(g);
          g.connect(masterLimiter);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.15);
          if (idx === 4) triggerDjOneShotDSP('cymbal_crash');
        }, idx * 75);
      });
    }
  }

  // Dedicated DJ DSP Building Blocks
  function playNashikDholBoom(vel = 1.0) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    g.gain.setValueAtTime(0.65 * vel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  function playTashaHit(vel = 0.85, pitchHz = 720) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitchHz, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    g.gain.setValueAtTime(0.36 * vel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + 0.075);

    if (sharedNoiseBuffer) {
      const n = audioCtx.createBufferSource();
      n.buffer = sharedNoiseBuffer;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, now);
      bp.Q.setValueAtTime(1.5, now);
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.34 * vel, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(masterLimiter);
      n.start(now);
      n.stop(now + 0.07);
    }
  }

  function playEdmClubKick(vel = 1.0) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    g.gain.setValueAtTime(0.75 * vel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function playEdmHiHat(vel = 0.7) {
    if (!audioCtx || !sharedNoiseBuffer) return;
    const now = audioCtx.currentTime;
    const n = audioCtx.createBufferSource();
    n.buffer = sharedNoiseBuffer;
    const hp = audioCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, now);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.24 * vel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    n.connect(hp);
    hp.connect(g);
    g.connect(masterLimiter);
    n.start(now);
    n.stop(now + 0.08);
  }

  function playEdmClap(vel = 0.8) {
    if (!audioCtx || !sharedNoiseBuffer) return;
    const now = audioCtx.currentTime;
    const n = audioCtx.createBufferSource();
    n.buffer = sharedNoiseBuffer;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.Q.setValueAtTime(1.2, now);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.35 * vel, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    n.connect(bp);
    bp.connect(g);
    g.connect(masterLimiter);
    n.start(now);
    n.stop(now + 0.13);
  }

  function playShehnaiNoteDSP(midi, durSec = 0.2, vel = 0.45) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const freq = computeNoteFrequency(midi);
    const osc = audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.98, now);
    osc.frequency.linearRampToValueAtTime(freq, now + 0.03);

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, now);
    bp.Q.setValueAtTime(2.6, now);

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vel, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(bp);
    bp.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  }

  function playTumbiPluckDSP(midi, durSec = 0.15) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const freq = computeNoteFrequency(midi);
    const osc = audioCtx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.Q.setValueAtTime(2.0, now);

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(bp);
    bp.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + durSec + 0.01);
  }

  function play808SubBassNote(midi, durSec = 0.18) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const freq = computeNoteFrequency(midi);
    const osc = audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.Q.setValueAtTime(3.2, now);

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(lp);
    lp.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + durSec + 0.01);
  }

  function playDjAirHornBlast(durSec = 0.25) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    [480, 615, 962].forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.025);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      osc.connect(g);
      g.connect(masterLimiter);
      osc.start(now);
      osc.stop(now + durSec + 0.01);
    });
  }

  function playDjLaserSweep() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g);
    g.connect(masterLimiter);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  // 60fps Neon Cyan Mirrored Studio Waveform Visualizer (Matches 44f91098.png!)
  function renderDjNeonWaveformLoop() {
    const canvas = document.getElementById('dj-waveform-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;

    djStudioState.idleWavePhase += 0.07;

    ctx.fillStyle = '#030a10';
    ctx.fillRect(0, 0, w, h);

    if (isAudioInitialized && analyserNode) {
      analyserNode.getByteTimeDomainData(djStudioState.waveTimeArray);
    }

    // Center Neon Cyan Reference Line
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    // Draw Mirrored Neon Cyan Spikes
    const spikeCount = 96;
    const stepX = w / spikeCount;
    const isPlayingAnything =
      djStudioState.activeLoops.size > 0 ||
      activeVoices.size > 0 ||
      rhythmPadState.activeLoop !== null ||
      tablaState.isPlaying;

    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let i = 0; i < spikeCount; i++) {
      const bufIdx = Math.floor((i / spikeCount) * djStudioState.waveTimeArray.length);
      const rawNorm = isAudioInitialized
        ? Math.abs((djStudioState.waveTimeArray[bufIdx] - 128) / 128)
        : 0;

      const amp = (isPlayingAnything || rawNorm > 0.03)
        ? Math.min(1.0, rawNorm * 2.4 + 0.06)
        : (Math.sin(djStudioState.idleWavePhase + i * 0.28) * 0.5 + 0.5) * 0.22;

      const spikeH = Math.max(2, amp * (midY - 3));
      const x = i * stepX + stepX * 0.5;

      ctx.moveTo(x, midY - spikeH);
      ctx.lineTo(x, midY + spikeH);
    }

    ctx.stroke();

    requestAnimationFrame(renderDjNeonWaveformLoop);
  }

  /* ========================================================================
     28. BOOTSTRAP CONCERT HARMONIUM WORKSTATION
     ======================================================================== */
  function initStudioWorkstation() {
    setupKeyboardMultiTouch();
    setupMeendRibbon();
    setupBellowsControls();
    setupCabinetStopsAndMechanics();
    setupKeyboardNavigation();
    setupAccompanimentGenerators();
    setupStudioRecorder();
    setupSettingsModal();
    setupRagaAcademyModal();
    setupDesktopKeyboardAndFullscreen();
    setupStudioPagesHub();

    requestAnimationFrame(runBellowsPhysicsLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStudioWorkstation);
  } else {
    initStudioWorkstation();
  }
})();
