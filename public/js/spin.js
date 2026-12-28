// 抽選の回転アニメーション
import { $ } from "./dom.js";
import { colors, names } from "./state.js";
import { keepAwake, playClack } from "./audio.js";
import { pickLaunch, rest, step, theta, winner } from "./physics.js";
import { paint } from "./wheel.js";

let spinFrame; // 回転中だけ入る
// 裏のタブでは描画コールバックが止まるため、main.js の beat からも進める
export function advanceSpin() {
  spinFrame?.();
}

// 回して、止まった先のタスク名を done に渡す
export function spin(done) {
  $("small").textContent = "抽選中…";
  keepAwake(true);
  let slow = matchMedia("(prefers-reduced-motion: reduce)").matches,
    s = pickLaunch();
  if (slow) {
    while (!s.done) step(s);
    return finish(s, slow, done);
  }
  let start = performance.now(),
    bend = 0;
  const frame = () => {
    if (s.done) return;
    let from = s.time,
      now = (performance.now() - start) / 1000;
    while (!s.done && s.time < now) {
      let hit = step(s);
      if (hit > 2 && now - from < 0.1) playClack(hit, s.time - from);
    }
    // 抜けた針は一瞬で戻る
    bend = s.bend || bend * Math.exp((from - now) / 0.025);
    paint(s.angle, bend);
    if (s.done) {
      spinFrame = null;
      finish(s, slow, done);
    }
  };
  spinFrame = frame;
  const loop = () => {
    frame();
    if (!s.done) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function finish(s, slow, done) {
  let name = names[winner(s)];
  rest(s.angle);
  paint(theta, s.bend);
  $("small").textContent = name;
  if (!slow)
    for (let j = 0; j < 65; j++) {
      let el = document.createElement("em");
      el.style.cssText =
        "left:" +
        Math.random() * 94 +
        "%;background:" +
        colors[j % 8] +
        ";animation-delay:" +
        Math.random() * 0.18 +
        "s";
      document.body.append(el);
      el.onanimationend = () => el.remove();
    }
  setTimeout(() => {
    keepAwake(false);
    done(name);
  }, 1200);
}
