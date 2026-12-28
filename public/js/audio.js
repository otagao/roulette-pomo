// クリック音とアラート。すべてその場で合成する
let audio, clack;
function unlockAudio() {
  if (audio || !window.AudioContext) return;
  audio = new AudioContext();
  clack = audio.createBuffer(1, audio.sampleRate * 0.05, audio.sampleRate);
  let wave = clack.getChannelData(0);
  for (let i = 0; i < wave.length; i++) {
    let t = i / audio.sampleRate;
    wave[i] =
      0.5 * (Math.random() * 2 - 1) * Math.exp(-t * 260) +
      0.4 * Math.sin(t * 2 * Math.PI * 1900) * Math.exp(-t * 140) +
      0.3 * Math.sin(t * 2 * Math.PI * 820) * Math.exp(-t * 100);
  }
}
// 音声は操作後にしか鳴らせないので、最初の操作で用意する
addEventListener("click", unlockAudio, true);
addEventListener("keydown", unlockAudio, true);
export function playClack(speed, delay) {
  if (audio?.state !== "running") return;
  let source = audio.createBufferSource(),
    gain = audio.createGain();
  source.buffer = clack;
  source.playbackRate.value = 0.94 + Math.random() * 0.12;
  gain.gain.value = 0.12 + 0.4 * Math.min(1, speed / 500);
  source.connect(gain).connect(audio.destination);
  source.start(audio.currentTime + delay);
}

// 各音は [鳴らし始める秒, 周波数]
const ALARMS = [
  [0, 0.16, 0.32].map((t, i) => [t, [659, 880, 1319][i]]), // 作業開始
  [0, 0.3, 0.6, 1.2, 1.5, 1.8].map((t, i) => [t, [1047, 880, 698][i % 3]]), // 作業終了・休憩開始
  [0, 0.15, 0.3, 0.8, 0.95, 1.1].map((t) => [t, 988]), // 休憩終了
];
let ringing = 0,
  awake = false;
// 回転中は音声を動かしたままにする
export function keepAwake(on) {
  awake = on;
  if (on) audio?.resume();
}
export function playAlarm(kind) {
  if (!audio) return;
  audio.resume();
  ALARMS[kind].forEach(([delay, pitch]) => {
    let tone = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + 0.05 + delay;
    tone.type = "triangle";
    tone.frequency.value = pitch;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.45, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.7);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.7);
    ringing++;
    // 鳴り終わったら次の出番まで音声を止めておく
    tone.onended = () => {
      if (!--ringing && !awake) audio.suspend();
    };
  });
}
