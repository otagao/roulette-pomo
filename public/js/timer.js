// 作業と休憩の進行。data.session があるあいだがタイマー動作中
import { $ } from "./dom.js";
import { data, save, times } from "./state.js";
import { playAlarm } from "./audio.js";
import { closeSettings } from "./settings.js";
import { spin } from "./spin.js";
import { canSpin, render } from "./tasks.js";

const stage = $("#stage"),
  controls = $("#controls");

function drawLots() {
  // 休憩中の編集が途中でも、入力を確定させてから回す
  document.activeElement?.blur();
  closeSettings();
  document.body.className = "spin";
  $("main").hidden = false;
  stage.hidden = true;
  scrollTo(0, 0);
  spin((name) => begin(0, name));
}
function begin(mode, title) {
  data.session = { mode, title, until: Date.now() + times[mode] * 60000 };
  save();
  playAlarm(mode ? 1 : 0);
  if (mode) render();
  show();
}
export function show() {
  let rest = data.session.mode > 0;
  $("main").hidden = !rest;
  stage.hidden = false;
  document.body.className = rest ? "break" : "";
  $("#task").textContent = data.session.title;
  controls.hidden = data.session.remaining == null;
  tick();
}
function next() {
  let s = data.session;
  delete data.session;
  if (!s.mode) {
    let long = data.round >= times[3];
    return begin(long ? 2 : 1, long ? "長休憩" : "休憩");
  }
  data.round = s.mode === 2 ? 1 : Math.min(times[3], data.round + 1);
  save();
  playAlarm(2);
  if (canSpin()) return drawLots();
  // 休憩中の編集でタスクが空や名前なしになったら、回さずホームで待つ
  stage.hidden = true;
  document.body.className = "";
  document.title = "Roulette Pomo";
  $("small").textContent = "休憩終了　•　タスクを入力してスタート";
}
export function tick() {
  let s = data.session;
  if (!s) return;
  let seconds = Math.ceil((s.remaining ?? s.until - Date.now()) / 1000);
  if (seconds <= 0) return next();
  let str = [Math.floor(seconds / 60), seconds % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
  if ($("#clock").textContent !== str)
    $("#clock").innerHTML = str.replace(/\d/g, "<span>$&</span>");
  document.title = str + " · " + s.title;
}
function toggle() {
  let s = data.session;
  if (!s) return;
  if (s.remaining == null) s.remaining = Math.max(1, s.until - Date.now());
  else {
    s.until = Date.now() + s.remaining;
    delete s.remaining;
  }
  save();
  show();
}
$("#start").onclick = drawLots;
stage.onclick = (e) => {
  if (!e.target.closest("footer")) toggle();
};
document.onkeydown = (e) => {
  if (data.session && e.code === "Space" && !e.target.closest("button, input")) {
    e.preventDefault();
    if (!e.repeat) toggle();
  }
};
$("#resume").onclick = toggle;
$("#skip").onclick = next;
$("#end").onclick = () => {
  delete data.session;
  data.round = 1;
  save();
  location.reload();
};
