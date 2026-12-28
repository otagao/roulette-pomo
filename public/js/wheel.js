// 盤と針の描画
import { $ } from "./dom.js";
import { colors, names, weights } from "./state.js";
import { pegs, setPegs, theta } from "./physics.js";

const disc = $("#disc");

export function drawWheel() {
  let pos = 0,
    stops = [];
  disc.replaceChildren();
  weights.forEach((w, i) => {
    let angle = (pos + w / 2) * 3.6;
    stops.push(
      "#202035 " + pos + "% " + (pos + 0.13) + "%",
      colors[i] + " " + (pos + 0.13) + "% " + (pos + w) + "%",
    );
    pos += w;
    let label = document.createElement("span");
    let limit = Math.min(8, Math.floor(w * 0.35));
    label.textContent =
      w < 4
        ? ""
        : names[i].length > limit
          ? names[i].slice(0, limit) + "…"
          : names[i];
    label.style.transform =
      "rotate(" +
      angle +
      "deg) translateY(-31%) rotate(" +
      (angle > 90 && angle < 270 ? 180 : 0) +
      "deg)";
    disc.append(label);
  });
  disc.style.background = stops.length
    ? "conic-gradient(" + stops.join(",") + ")"
    : "#ece7da";
  setPegs();
  pegs.forEach((angle) => {
    let peg = document.createElement("i");
    peg.style.transform = "rotate(" + angle + "deg) translateY(-45cqw)";
    disc.append(peg);
  });
  paint(theta, 0);
}

export function paint(angle, bend) {
  disc.style.transform = "rotate(" + angle + "deg)";
  // 45cqw はペグの回転半径、6.1cqw は針の支点からペグまでの距離
  let lean = Math.atan((bend * Math.PI * 45) / 180 / 6.1);
  $("#pin").style.transform = "rotate(" + -lean + "rad)";
}
