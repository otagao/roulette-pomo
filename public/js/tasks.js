// ホーム画面のタスク一覧と確率の編集
import { $ } from "./dom.js";
import { colors, data, names, save, times, weights } from "./state.js";
import { drawWheel } from "./wheel.js";

// 合計 total の整数に、比率を保ち各1以上で割り振る
function distribute(total, values) {
  let sum = values.reduce((a, b) => a + b, 0),
    prev = 0;
  return values.map((v, i) => {
    let next = Math.min(
      total - values.length + i + 1,
      Math.max(
        prev + 1,
        Math.round(
          (total * values.slice(0, i + 1).reduce((a, b) => a + b, 0)) / sum,
        ),
      ),
    );
    let w = next - prev;
    prev = next;
    return w;
  });
}

export const canSpin = () => names.length > 0 && names.every((n) => n.trim());

// 行を作り直さずに、確率、盤、見出しだけを更新して保存する
export function draw() {
  document.querySelectorAll("#list .row").forEach((row, i) => {
    row.querySelector("output").textContent = weights[i] + "%";
    row.querySelector("[type=range]").value = weights[i];
  });
  drawWheel();
  $("small").textContent =
    "ROUND " + data.round + " / " + times[3] + "　•　" + times[0] + " MIN";
  $("#start").disabled = !canSpin();
  save();
}

export function render() {
  $("#list").replaceChildren();
  names.forEach((name, i) => {
    let row = document.createElement("div");
    row.className = "row";
    row.innerHTML =
      '<b></b><input maxlength=40 placeholder="タスク名"><input type=range min=1><output></output><button>×</button>';
    let [field, range] = row.querySelectorAll("input"),
      del = row.querySelector("button");
    field.value = name;
    field.ariaLabel = "タスク " + (i + 1);
    field.oninput = () => {
      names[i] = field.value;
      draw();
    };
    range.max = 101 - names.length;
    range.disabled = names.length === 1;
    range.ariaLabel = "確率 " + (i + 1);
    del.ariaLabel = "削除 " + (i + 1);
    range.style.accentColor = row.firstChild.style.backgroundColor =
      colors[i];
    let base;
    range.onpointerdown = () => (base = weights.filter((_, j) => i !== j));
    range.onpointerup = range.onpointercancel = () => (base = null);
    range.oninput = () => {
      let n = +range.value,
        rest = distribute(
          100 - n,
          base || weights.filter((_, j) => i !== j),
        );
      rest.splice(i, 0, n);
      weights.splice(0, weights.length, ...rest);
      draw();
    };
    del.onclick = () => {
      names.splice(i, 1);
      weights.splice(i, 1);
      normalize();
    };
    $("#list").append(row);
  });
  if (!names.length) {
    let empty = document.createElement("p");
    empty.textContent =
      "まだタスクがありません。「＋ タスクを追加」から登録してください。";
    $("#list").append(empty);
  }
  $("#equal").disabled = names.length < 2;
  $("#add").disabled = names.length >= colors.length;
  draw();
}

function normalize() {
  weights.splice(0, weights.length, ...distribute(100, weights));
  render();
}
$("#equal").onclick = () => {
  weights.fill(1);
  normalize();
};
$("#add").onclick = () => {
  names.push("");
  weights.push(100 / (weights.length || 1));
  normalize();
  $("#list .row:last-child input").focus();
};
