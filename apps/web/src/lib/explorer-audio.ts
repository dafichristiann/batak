import type { VehicleKind } from './store';

export interface ExplorerAudioController {
  update: (
    enabled: boolean,
    vehicle: VehicleKind,
    speedKmh: number,
    justTransformed: boolean,
    justCrashed?: boolean,
    justJumped?: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Synthesizer Web Audio prosedural untuk suara mesin Motor Batak, riak Perahu Solu,
 * baling-baling Pesawat Perintis Toba, serta efek transisi tanpa ketergantungan berkas audio eksternal.
 */
export function createExplorerAudioController(): ExplorerAudioController {
  let ctx: AudioContext | null = null;
  let motorOsc: OscillatorNode | null = null;
  let motorGain: GainNode | null = null;
  let boatSource: AudioBufferSourceNode | null = null;
  let boatFilter: BiquadFilterNode | null = null;
  let boatGain: GainNode | null = null;
  let planeOsc: OscillatorNode | null = null;
  let planeSubOsc: OscillatorNode | null = null;
  let planeGain: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let failed = false;

  const ensureContext = () => {
    if (failed || ctx || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      failed = true;
      return;
    }
    try {
      ctx = new AudioCtx();
      const now = ctx.currentTime;

      // 1. Kanal mesin motor trail (triangle terfilter hangat, modulasi RPM halus)
      motorOsc = ctx.createOscillator();
      motorOsc.type = 'triangle';
      motorOsc.frequency.setValueAtTime(52, now);
      const motorLp = ctx.createBiquadFilter();
      motorLp.type = 'lowpass';
      motorLp.frequency.setValueAtTime(220, now);
      motorGain = ctx.createGain();
      motorGain.gain.setValueAtTime(0, now);
      motorOsc.connect(motorLp);
      motorLp.connect(motorGain);
      motorGain.connect(ctx.destination);
      motorOsc.start(now);

      // 2. Kanal suara air/ombak perahu solu (noise loop terfilter bandpass)
      const bufSize = Math.floor(ctx.sampleRate * 1.5);
      noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.65;
      }
      boatSource = ctx.createBufferSource();
      boatSource.buffer = noiseBuf;
      boatSource.loop = true;
      boatFilter = ctx.createBiquadFilter();
      boatFilter.type = 'bandpass';
      boatFilter.frequency.setValueAtTime(340, now);
      boatFilter.Q.setValueAtTime(1.1, now);
      boatGain = ctx.createGain();
      boatGain.gain.setValueAtTime(0, now);
      boatSource.connect(boatFilter);
      boatFilter.connect(boatGain);
      boatGain.connect(ctx.destination);
      boatSource.start(now);

      // 3. Kanal baling-baling pesawat perintis (sawtooth + sub sine terfilter hangat)
      planeOsc = ctx.createOscillator();
      planeOsc.type = 'sawtooth';
      planeOsc.frequency.setValueAtTime(78, now);
      planeSubOsc = ctx.createOscillator();
      planeSubOsc.type = 'sine';
      planeSubOsc.frequency.setValueAtTime(39, now);
      const planeLp = ctx.createBiquadFilter();
      planeLp.type = 'lowpass';
      planeLp.frequency.setValueAtTime(360, now);
      planeGain = ctx.createGain();
      planeGain.gain.setValueAtTime(0, now);
      planeOsc.connect(planeLp);
      planeSubOsc.connect(planeLp);
      planeLp.connect(planeGain);
      planeGain.connect(ctx.destination);
      planeOsc.start(now);
      planeSubOsc.start(now);
    } catch {
      failed = true;
    }
  };

  const playTransformSfx = (targetVehicle: VehicleKind) => {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    if (targetVehicle === 'pesawat') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.34);
    } else if (targetVehicle === 'perahu') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.24);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.24);
    }
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  };

  const playExplosionSfx = () => {
    if (!ctx) return;
    const now = ctx.currentTime;
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sawtooth';
    boomOsc.frequency.setValueAtTime(98, now);
    boomOsc.frequency.exponentialRampToValueAtTime(22, now + 0.55);
    boomGain.gain.setValueAtTime(0.18, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(now);
    boomOsc.stop(now + 0.65);

    if (noiseBuf) {
      const blastSrc = ctx.createBufferSource();
      blastSrc.buffer = noiseBuf;
      const blastFilter = ctx.createBiquadFilter();
      blastFilter.type = 'lowpass';
      blastFilter.frequency.setValueAtTime(920, now);
      blastFilter.frequency.exponentialRampToValueAtTime(95, now + 0.68);
      const blastGain = ctx.createGain();
      blastGain.gain.setValueAtTime(0.24, now);
      blastGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      blastSrc.connect(blastFilter);
      blastFilter.connect(blastGain);
      blastGain.connect(ctx.destination);
      blastSrc.start(now);
      blastSrc.stop(now + 0.75);
    }
  };

  const playJumpSfx = () => {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(265, now + 0.14);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.068, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  };

  return {
    update: (enabled, vehicle, speedKmh, justTransformed, justCrashed, justJumped) => {
      if (!enabled) {
        if (ctx && motorGain && boatGain && planeGain) {
          const now = ctx.currentTime;
          motorGain.gain.setTargetAtTime(0, now, 0.05);
          boatGain.gain.setTargetAtTime(0, now, 0.05);
          planeGain.gain.setTargetAtTime(0, now, 0.05);
        }
        return;
      }

      ensureContext();
      if (!ctx || !motorOsc || !motorGain || !boatFilter || !boatGain || !planeOsc || !planeSubOsc || !planeGain) {
        return;
      }
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const spdFrac = Math.min(1, speedKmh / 95);
      const planeFrac = Math.min(1, speedKmh / 165);

      if (vehicle === 'pesawat') {
        motorGain.gain.setTargetAtTime(0, now, 0.05);
        boatGain.gain.setTargetAtTime(0, now, 0.05);
        planeOsc.frequency.setTargetAtTime(74 + planeFrac * 68, now, 0.07);
        planeSubOsc.frequency.setTargetAtTime(37 + planeFrac * 34, now, 0.07);
        planeGain.gain.setTargetAtTime(0.012 + planeFrac * 0.024, now, 0.07);
      } else if (vehicle === 'motor') {
        motorOsc.frequency.setTargetAtTime(48 + spdFrac * 74, now, 0.06);
        motorGain.gain.setTargetAtTime(0.008 + spdFrac * 0.026, now, 0.06);
        boatGain.gain.setTargetAtTime(0, now, 0.05);
        planeGain.gain.setTargetAtTime(0, now, 0.05);
      } else if (vehicle === 'parasut') {
        motorGain.gain.setTargetAtTime(0, now, 0.05);
        boatFilter.frequency.setTargetAtTime(520 + spdFrac * 420, now, 0.08);
        boatGain.gain.setTargetAtTime(0.012 + spdFrac * 0.036, now, 0.08);
        planeGain.gain.setTargetAtTime(0, now, 0.05);
      } else if (vehicle === 'pejalan') {
        motorGain.gain.setTargetAtTime(0, now, 0.05);
        boatGain.gain.setTargetAtTime(0, now, 0.05);
        planeGain.gain.setTargetAtTime(0, now, 0.05);
      } else {
        motorGain.gain.setTargetAtTime(0, now, 0.05);
        boatFilter.frequency.setTargetAtTime(280 + spdFrac * 360, now, 0.08);
        boatGain.gain.setTargetAtTime(0.006 + spdFrac * 0.032, now, 0.08);
        planeGain.gain.setTargetAtTime(0, now, 0.05);
      }

      if (justTransformed) {
        playTransformSfx(vehicle);
      }
      if (justCrashed) {
        playExplosionSfx();
      }
      if (justJumped) {
        playJumpSfx();
      }
    },
    dispose: () => {
      try {
        motorOsc?.stop();
        boatSource?.stop();
        planeOsc?.stop();
        planeSubOsc?.stop();
        void ctx?.close();
      } catch {
        // Abaikan error saat teardown context
      }
      ctx = null;
    },
  };
}
