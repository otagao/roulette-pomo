// 時間設定のダイアログ
import { $ } from "./dom.js";
import { data, times } from "./state.js";
import { draw } from "./tasks.js";

const dialog = $("dialog");
export const closeSettings = () => dialog.close();

$("#settings").onclick = () => {
  $("#fields").innerHTML = [
    "作業（分）",
    "休憩（分）",
    "長休憩（分）",
    "長休憩までの作業回数",
  ]
    .map(
      (s, i) =>
        "<label class=row>" +
        s +
        "<input type=number required min=1 max=" +
        (i === 3 ? 99 : 180) +
        " value=" +
        times[i] +
        "></label>",
    )
    .join("");
  dialog.showModal();
};
$("#cancel").onclick = closeSettings;
$("form").onsubmit = (e) => {
  e.preventDefault();
  document
    .querySelectorAll("dialog input")
    .forEach((el, i) => (times[i] = +el.value));
  data.round = Math.min(times[3], data.round);
  dialog.close();
  draw();
};
