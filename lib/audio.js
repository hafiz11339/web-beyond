// Procedural audio engine — no external assets.
// Builds an ambient drone + interaction SFX with Web Audio API.

class AudioEngine {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.ambient = null;
        this.enabled = false;
        this.profile = 'space'; // 'space' (JWST) or 'gravity' (black hole)
        this.listeners = new Set();
    }

    subscribe(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    _emit() {
        for (const fn of this.listeners) fn(this.enabled);
    }

    _init() {
        if (this.ctx) return;
        if (typeof window === 'undefined') return;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
    }

    isEnabled() {
        return this.enabled;
    }

    setProfile(profile) {
        if (this.profile === profile) return;
        this.profile = profile;
        if (this.enabled) {
            this._stopAmbient();
            this._startAmbient();
        }
    }

    async setEnabled(on) {
        this._init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') {
            try { await this.ctx.resume(); } catch {}
        }
        this.enabled = on;
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.linearRampToValueAtTime(on ? 0.42 : 0, now + 0.6);
        if (on) this._startAmbient();
        else this._stopAmbient();
        this._emit();
    }

    _startAmbient() {
        if (this.ambient || !this.ctx) return;
        const ctx = this.ctx;
        // Much lower base — sub-bass territory. Drops below the threshold
        // where a sustained tone becomes irritating.
        const baseFreq = this.profile === 'gravity' ? 26 : 38;

        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = baseFreq;

        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.value = baseFreq * 1.5;
        osc2.detune.value = 7;

        // Heavy lowpass — strips anything that would feel like a "tone".
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = this.profile === 'gravity' ? 130 : 170;
        filter.Q.value = 0.8;

        // Slow volume LFO ("breathing") — average ~0.10, swings between
        // ~0.04 (nearly silent) and ~0.16 over a ~14s cycle.
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.gain.linearRampToValueAtTime(0.10, ctx.currentTime + 0.8);

        const breathLfo = ctx.createOscillator();
        breathLfo.type = 'sine';
        breathLfo.frequency.value = 0.07;
        const breathDepth = ctx.createGain();
        breathDepth.gain.value = 0.06;
        breathLfo.connect(breathDepth);
        breathDepth.connect(gain.gain);

        // Slow pitch LFO on osc1 detune for subtle motion.
        const pitchLfo = ctx.createOscillator();
        pitchLfo.frequency.value = 0.05;
        const pitchDepth = ctx.createGain();
        pitchDepth.gain.value = 6;
        pitchLfo.connect(pitchDepth);
        pitchDepth.connect(osc1.detune);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);

        osc1.start();
        osc2.start();
        breathLfo.start();
        pitchLfo.start();

        this.ambient = { osc1, osc2, breathLfo, pitchLfo, gain };
    }

    _stopAmbient() {
        if (!this.ambient || !this.ctx) return;
        const { osc1, osc2, breathLfo, pitchLfo, gain } = this.ambient;
        const now = this.ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.linearRampToValueAtTime(0, now + 0.45);
        const stopAt = now + 0.5;
        try { osc1.stop(stopAt); } catch {}
        try { osc2.stop(stopAt); } catch {}
        try { breathLfo.stop(stopAt); } catch {}
        try { pitchLfo.stop(stopAt); } catch {}
        this.ambient = null;
    }

    _noiseBuffer(duration) {
        const len = Math.floor(this.ctx.sampleRate * duration);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        return buf;
    }

    playClick(volume = 0.28) {
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(1500, now);
        o.frequency.exponentialRampToValueAtTime(820, now + 0.08);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(volume, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        o.connect(g);
        g.connect(this.master);
        o.start(now);
        o.stop(now + 0.12);
    }

    playWoosh(volume = 0.35) {
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const noise = ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.65);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 2.2;
        filter.frequency.setValueAtTime(220, now);
        filter.frequency.exponentialRampToValueAtTime(1900, now + 0.45);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(volume, now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

        noise.connect(filter);
        filter.connect(g);
        g.connect(this.master);
        noise.start(now);
        noise.stop(now + 0.65);
    }

    playThud(volume = 0.6) {
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        // Low sine boom
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(95, now);
        o.frequency.exponentialRampToValueAtTime(38, now + 0.45);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0, now);
        og.gain.linearRampToValueAtTime(volume, now + 0.02);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        o.connect(og);
        og.connect(this.master);
        o.start(now);
        o.stop(now + 0.75);

        // Crunchy noise burst on top
        const noise = ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.3);
        const nf = ctx.createBiquadFilter();
        nf.type = 'lowpass';
        nf.frequency.value = 900;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0, now);
        ng.gain.linearRampToValueAtTime(volume * 0.55, now + 0.005);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        noise.connect(nf);
        nf.connect(ng);
        ng.connect(this.master);
        noise.start(now);
        noise.stop(now + 0.3);
    }

    // ─── Per-planet character sounds ─────────────────────────────────────
    // Each sound is a short signature (~0.8–1.6s) that conveys the planet's
    // character: rocky/airless = sharp pings, gas giants = deep sweeps,
    // Saturn = ringy harmonics, etc.

    playMercury(volume = 0.22) {
        // Tiny rocky world, no atmosphere → sharp metallic pings descending.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const pitches = [2400, 1900, 1500];
        pitches.forEach((p, i) => {
            const start = now + i * 0.08;
            const o = ctx.createOscillator();
            o.type = 'square';
            o.frequency.value = p;
            const filt = ctx.createBiquadFilter();
            filt.type = 'lowpass';
            filt.frequency.value = 3500;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(volume, start + 0.004);
            g.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
            o.connect(filt); filt.connect(g); g.connect(this.master);
            o.start(start); o.stop(start + 0.16);
        });
    }

    playVenus(volume = 0.28) {
        // Hellish greenhouse → harsh sustained tone + dense filtered noise.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(180, now);
        o.frequency.linearRampToValueAtTime(140, now + 1.0);
        const oFilt = ctx.createBiquadFilter();
        oFilt.type = 'bandpass';
        oFilt.Q.value = 8;
        oFilt.frequency.setValueAtTime(700, now);
        oFilt.frequency.exponentialRampToValueAtTime(1500, now + 0.6);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0, now);
        og.gain.linearRampToValueAtTime(volume, now + 0.08);
        og.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        o.connect(oFilt); oFilt.connect(og); og.connect(this.master);
        o.start(now); o.stop(now + 1.15);

        const noise = ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(1.0);
        const nf = ctx.createBiquadFilter();
        nf.type = 'highpass';
        nf.frequency.value = 600;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0, now);
        ng.gain.linearRampToValueAtTime(volume * 0.4, now + 0.1);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        noise.connect(nf); nf.connect(ng); ng.connect(this.master);
        noise.start(now); noise.stop(now + 1.0);
    }

    playEarth(volume = 0.22) {
        // Lush, harmonic — major triad chord with gentle swell.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        // A3 major triad: 220, 277, 330 Hz
        const pitches = [220, 277, 330, 440];
        pitches.forEach((p, i) => {
            const o = ctx.createOscillator();
            o.type = i === 0 ? 'sine' : 'triangle';
            o.frequency.value = p;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, now);
            g.gain.linearRampToValueAtTime(volume * (i === 0 ? 1 : 0.55), now + 0.15);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
            o.connect(g); g.connect(this.master);
            o.start(now); o.stop(now + 1.45);
        });
    }

    playMars(volume = 0.3) {
        // Dry, rusty — low rumble + wind-like filtered noise.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(70, now);
        o.frequency.exponentialRampToValueAtTime(50, now + 1.2);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0, now);
        og.gain.linearRampToValueAtTime(volume * 0.8, now + 0.1);
        og.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
        o.connect(og); og.connect(this.master);
        o.start(now); o.stop(now + 1.35);

        const noise = ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(1.2);
        const nf = ctx.createBiquadFilter();
        nf.type = 'lowpass';
        nf.frequency.value = 700;
        nf.Q.value = 0.8;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0, now);
        ng.gain.linearRampToValueAtTime(volume * 0.5, now + 0.15);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        noise.connect(nf); nf.connect(ng); ng.connect(this.master);
        noise.start(now); noise.stop(now + 1.2);
    }

    playJupiter(volume = 0.32) {
        // Massive gas giant → deep bass + slow harmonic sweep.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = 42;
        const subG = ctx.createGain();
        subG.gain.setValueAtTime(0, now);
        subG.gain.linearRampToValueAtTime(volume, now + 0.15);
        subG.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
        sub.connect(subG); subG.connect(this.master);
        sub.start(now); sub.stop(now + 1.65);

        // Harmonic sweep — sawtooth through a resonant lowpass
        const saw = ctx.createOscillator();
        saw.type = 'sawtooth';
        saw.frequency.value = 84;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.Q.value = 8;
        filt.frequency.setValueAtTime(120, now);
        filt.frequency.exponentialRampToValueAtTime(800, now + 0.9);
        filt.frequency.exponentialRampToValueAtTime(150, now + 1.5);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0, now);
        sg.gain.linearRampToValueAtTime(volume * 0.6, now + 0.2);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
        saw.connect(filt); filt.connect(sg); sg.connect(this.master);
        saw.start(now); saw.stop(now + 1.6);
    }

    playSaturn(volume = 0.24) {
        // The rings — bright harmonic series with shimmery overtones.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        // Harmonic series on 200Hz: 200, 400, 600, 800, 1000
        const base = 200;
        [1, 2, 3, 4, 5, 6].forEach((mult, i) => {
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.value = base * mult;
            // Slight detune for shimmer
            o.detune.value = (i % 2 === 0 ? 1 : -1) * (4 + i * 2);
            const g = ctx.createGain();
            const amp = volume / (mult * 0.7);
            g.gain.setValueAtTime(0, now);
            g.gain.linearRampToValueAtTime(amp, now + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
            o.connect(g); g.connect(this.master);
            o.start(now); o.stop(now + 1.65);
        });
    }

    playUranus(volume = 0.25) {
        // Tilted, weird → two opposing pitch-bending tones.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        const o1 = ctx.createOscillator();
        o1.type = 'triangle';
        o1.frequency.setValueAtTime(330, now);
        o1.frequency.exponentialRampToValueAtTime(520, now + 1.2);
        const g1 = ctx.createGain();
        g1.gain.setValueAtTime(0, now);
        g1.gain.linearRampToValueAtTime(volume, now + 0.12);
        g1.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
        o1.connect(g1); g1.connect(this.master);
        o1.start(now); o1.stop(now + 1.35);

        const o2 = ctx.createOscillator();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(660, now);
        o2.frequency.exponentialRampToValueAtTime(440, now + 1.2);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0, now);
        g2.gain.linearRampToValueAtTime(volume * 0.55, now + 0.12);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
        o2.connect(g2); g2.connect(this.master);
        o2.start(now); o2.stop(now + 1.35);
    }

    playNeptune(volume = 0.3) {
        // Windiest planet → heavy filtered wind + slow deep pulses.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        const noise = ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(1.6);
        const nf = ctx.createBiquadFilter();
        nf.type = 'lowpass';
        nf.frequency.setValueAtTime(500, now);
        nf.frequency.exponentialRampToValueAtTime(900, now + 0.7);
        nf.frequency.exponentialRampToValueAtTime(400, now + 1.4);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0, now);
        ng.gain.linearRampToValueAtTime(volume, now + 0.18);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
        noise.connect(nf); nf.connect(ng); ng.connect(this.master);
        noise.start(now); noise.stop(now + 1.6);

        // Two deep pulses
        [0, 0.6].forEach((offset) => {
            const start = now + offset;
            const sub = ctx.createOscillator();
            sub.type = 'sine';
            sub.frequency.value = 52;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(volume * 0.7, start + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
            sub.connect(g); g.connect(this.master);
            sub.start(start); sub.stop(start + 0.55);
        });
    }

    playSingularity(volume = 1.0) {
        // Sgr A* consumption — catastrophic, multi-phase crash. ~3s total.
        if (!this.enabled || !this.ctx) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        // Phase 1 (t=0): sharp impact transient — high snap collapsing fast.
        const crack = ctx.createOscillator();
        crack.type = 'sine';
        crack.frequency.setValueAtTime(3600, now);
        crack.frequency.exponentialRampToValueAtTime(140, now + 0.09);
        const crackG = ctx.createGain();
        crackG.gain.setValueAtTime(0, now);
        crackG.gain.linearRampToValueAtTime(volume * 0.55, now + 0.003);
        crackG.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        crack.connect(crackG); crackG.connect(this.master);
        crack.start(now); crack.stop(now + 0.2);

        // Phase 2: three layered pitch plunges (rich, dissonant crash).
        const plunges = [
            { from: 320, to: 24, dur: 1.2, vol: volume * 0.95 },
            { from: 520, to: 38, dur: 1.0, vol: volume * 0.6 },
            { from: 860, to: 62, dur: 0.85, vol: volume * 0.35 },
        ];
        plunges.forEach(({ from, to, dur, vol }) => {
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.setValueAtTime(from, now);
            o.frequency.exponentialRampToValueAtTime(to, now + dur);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, now);
            g.gain.linearRampToValueAtTime(vol, now + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.45);
            o.connect(g); g.connect(this.master);
            o.start(now); o.stop(now + dur + 0.5);
        });

        // Phase 3: wide-band crash — debris/spaghetti roar swept down.
        const crash = ctx.createBufferSource();
        crash.buffer = this._noiseBuffer(0.85);
        const cf = ctx.createBiquadFilter();
        cf.type = 'bandpass';
        cf.Q.value = 1.4;
        cf.frequency.setValueAtTime(2800, now);
        cf.frequency.exponentialRampToValueAtTime(160, now + 0.75);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0, now);
        cg.gain.linearRampToValueAtTime(volume * 0.75, now + 0.006);
        cg.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
        crash.connect(cf); cf.connect(cg); cg.connect(this.master);
        crash.start(now); crash.stop(now + 0.85);

        // Phase 4: heavy low boom slightly after impact.
        const boom = ctx.createOscillator();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(85, now + 0.05);
        boom.frequency.exponentialRampToValueAtTime(32, now + 0.6);
        const boomG = ctx.createGain();
        boomG.gain.setValueAtTime(0, now + 0.05);
        boomG.gain.linearRampToValueAtTime(volume * 0.95, now + 0.09);
        boomG.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        boom.connect(boomG); boomG.connect(this.master);
        boom.start(now + 0.05); boom.stop(now + 1.15);

        // Phase 5: lingering sub-bass tail — the gravitational wake.
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = 25;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0, now + 0.2);
        sg.gain.linearRampToValueAtTime(volume * 0.8, now + 0.45);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
        sub.connect(sg); sg.connect(this.master);
        sub.start(now + 0.2); sub.stop(now + 3.05);
    }

    // Dispatch by planet name (case-sensitive, matches PLANET_INFO keys).
    playPlanetSound(name) {
        switch (name) {
            case 'Mercury': return this.playMercury();
            case 'Venus':   return this.playVenus();
            case 'Earth':   return this.playEarth();
            case 'Mars':    return this.playMars();
            case 'Jupiter': return this.playJupiter();
            case 'Saturn':  return this.playSaturn();
            case 'Uranus':  return this.playUranus();
            case 'Neptune': return this.playNeptune();
            default:        return this.playWoosh();
        }
    }
}

const engine = new AudioEngine();
export default engine;
