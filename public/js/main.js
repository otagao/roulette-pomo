// 起動と時刻の刻み
import { $ } from "./dom.js";
import { data } from "./state.js";
import { advanceSpin } from "./spin.js";
import { render } from "./tasks.js";
import { show, tick } from "./timer.js";

render();
if (data.session) show();
else $("main").hidden = false;

function beat() {
  tick();
  advanceSpin();
}
setInterval(beat, 250);
// 裏のタブのタイマーは最長1分間隔まで間引かれてアラートが遅れるため、
// 間引かれない Worker からも刻む
try {
  let code = new Blob(["setInterval(() => postMessage(0), 250)"]);
  new Worker(URL.createObjectURL(code)).onmessage = beat;
} catch {}
