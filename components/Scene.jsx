import { useEffect, useMemo, useRef, useState } from "react";

function useBirdsong() {
  const audioContextRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  const toggle = async () => {
    if (enabled) {
      setEnabled(false);
      if (audioContextRef.current) {
        await audioContextRef.current.suspend();
      }
      return;
    }
    if (!audioContextRef.current) {
      // Lazily create context on user gesture
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContextCtor();
      audioContextRef.current = ctx;
      // Create gentle wind noise
      const windBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = windBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        // Pink-ish noise approximation
        const white = Math.random() * 2 - 1;
        data[i] = (data[i - 1] || 0) * 0.98 + white * 0.02;
      }
      const wind = ctx.createBufferSource();
      wind.buffer = windBuffer;
      wind.loop = true;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.08;
      wind.connect(windGain).connect(ctx.destination);
      wind.start();

      // Procedural chirps
      const chirpGain = ctx.createGain();
      chirpGain.gain.value = 0.0;
      chirpGain.connect(ctx.destination);

      const scheduleChirp = () => {
        if (!audioContextRef.current) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const base = 1400 + Math.random() * 1200; // base frequency
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * (1.7 + Math.random() * 0.6), now + 0.12 + Math.random() * 0.1);
        osc.type = "triangle";
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18 + Math.random() * 0.04);
        osc.connect(gain).connect(chirpGain);
        osc.start(now);
        osc.stop(now + 0.3);

        const next = 0.6 + Math.random() * 2.2; // interval to next chirp
        setTimeout(scheduleChirp, next * 1000);
      };

      // Gentle breathing of the overall chirp bus
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.05;
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain).connect(chirpGain.gain);
      lfo.start();

      scheduleChirp();
    }
    await audioContextRef.current.resume();
    setEnabled(true);
  };

  return { enabled, toggle };
}

function Dialogue() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const seq = [
      { t: 0, i: 0 },
      { t: 3.2, i: 1 },
      { t: 7.0, i: 2 },
      { t: 11.0, i: 3 }
    ];
    const timers = seq.map(({ t, i }) => setTimeout(() => setStep(i), t * 1000));
    return () => timers.forEach(clearTimeout);
  }, []);

  const lines = [
    "Sunlight glows softly. A peaceful breeze moves the trees.",
    "Harm: Wow, Ahad! The weather feels so nice today.",
    "Ahad: Yeah, it?s perfect for a walk.",
    "They smile as the camera slowly pans up toward the blue sky."
  ];

  return (
    <div className="dialogue" aria-live="polite">
      <span>{lines[step]}</span>
    </div>
  );
}

export default function Scene() {
  const { enabled, toggle } = useBirdsong();

  const trees = useMemo(() => {
    return [
      { left: "10%", delay: "0s", scale: 0.95 },
      { left: "24%", delay: "0.4s", scale: 1.1 },
      { left: "38%", delay: "0.2s", scale: 1.05 },
      { left: "62%", delay: "0.1s", scale: 1.0 },
      { left: "78%", delay: "0.5s", scale: 0.9 }
    ];
  }, []);

  const birds = useMemo(() => {
    return [
      { top: "22vh", delay: "0s", scale: 1 },
      { top: "28vh", delay: "2.6s", scale: 1.2 },
      { top: "18vh", delay: "5.2s", scale: 0.9 }
    ];
  }, []);

  return (
    <div className="scene-root">
      <div className="cinematic-bars" />

      <div className="camera">
        <div className="sun" />

        {trees.map((t, idx) => (
          <div
            key={idx}
            className="tree"
            style={{ left: t.left, animationDelay: t.delay, transform: `scale(${t.scale})` }}
            aria-hidden
          >
            <div className="trunk" />
            <div className="leaves" />
          </div>
        ))}

        {birds.map((b, idx) => (
          <div
            key={idx}
            className="bird"
            style={{ top: b.top, animationDelay: b.delay, transform: `scale(${b.scale})` }}
            aria-label="Bird flying"
            role="img"
          />
        ))}

        <div className="ground" />
        <div className="haze" />
      </div>

      <Dialogue />

      <div className="controls">
        <button onClick={toggle}>{enabled ? "Mute birds" : "Enable birds"}</button>
      </div>
    </div>
  );
}
