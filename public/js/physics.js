import { weights } from "./state.js";

/* ルーレットの物理。角度は度、時間は秒、時計回りが正。
   ペグは盤と一緒に回り、固定された針を押しのけて通過する。針のばねに
   勝てなくなったペグの手前で押し戻され、摩擦で静止する。 */
const DT = 1 / 1000, // 積分の刻み
  TOUCH = 1.6, // 針の中心からこの角度まで近づくとペグが触れる
  BARRIER = 700, // ペグ1本が針を押しのけるのに要るエネルギー
  REBOUND = 0.6, // 針が押し戻すときに返す力の割合
  RUB = 25, // 軸の摩擦による減速
  DRAG = 0.12, // 速度に比例する抵抗
  PUSH = 0.35; // 手で押している時間
export let pegs = [], // 各ペグの盤上の角度
  owners = [], // ペグ i と i+1 の間がどのタスクか
  slip, // 針がこの角度まで曲がるとペグが抜ける
  theta = -1.8; // 盤の角度。初期値は針がペグに重ならない位置
const mod = (i, n) => ((i % n) + n) % n;
export function setPegs() {
  let pos = 0,
    gap = 360;
  pegs = [];
  owners = [];
  // 境界には必ずペグを置き、その間を約15度ごとに分ける
  (weights.length ? weights : [100]).forEach((w, i) => {
    let n = Math.max(1, Math.round(w * 0.24)),
      size = (w * 3.6) / n;
    for (let j = 0; j < n; j++) {
      pegs.push(pos + j * size);
      owners.push(i);
    }
    pos += w * 3.6;
    gap = Math.min(gap, size);
  });
  slip = Math.min(TOUCH + 4, gap - 0.05);
}
// 盤を止まった角度に据える
export function rest(angle) {
  theta = angle;
}
function pegAt(i) {
  let m = mod(i, pegs.length);
  return pegs[m] + ((i - m) / pegs.length) * 360;
}
function launch(speed) {
  let angle = -mod(-theta, 360);
  return {
    angle,
    speed: 0,
    push: speed / PUSH,
    time: 0,
    gap: pegs.findLastIndex((p) => p <= -angle), // 針がいるペグの間
    bend: 0, // 針の曲がり
    done: false,
  };
}
// 1刻み進める。ペグが針に当たった瞬間はその速さを返す
export function step(s) {
  let ahead = pegAt(s.gap) + s.angle + TOUCH,
    behind = pegAt(s.gap + 1) + s.angle - TOUCH,
    was = s.bend,
    hit = 0;
  s.bend = ahead > 0 ? ahead : behind < 0 ? behind : 0;
  if (s.bend && !was) hit = Math.abs(s.speed);
  if (Math.abs(s.bend) > slip) {
    s.gap -= Math.sign(s.bend);
    s.bend = 0;
  }
  let spring = ((-2 * BARRIER) / slip ** 2) * s.bend;
  if (s.bend * s.speed <= 0) spring *= REBOUND;
  let pushing = s.time < PUSH;
  s.speed += (spring - DRAG * s.speed + (pushing ? s.push : 0)) * DT;
  s.speed =
    Math.sign(s.speed) * Math.max(0, Math.abs(s.speed) - RUB * DT);
  s.angle += s.speed * DT;
  s.time += DT;
  s.done = !pushing && !s.speed && Math.abs(spring) <= RUB;
  return hit;
}
export const winner = (s) => owners[mod(s.gap, pegs.length)];
// 表示中の確率を厳密に守るため、当たりを重みで引いてから、実際にそこへ
// 止まる押し方を試行で探す。回転中の補正は一切しない。
export function pickLaunch() {
  let r = Math.random() * 100,
    i = 0,
    speed;
  while (r >= weights[i] && i < weights.length - 1) r -= weights[i++];
  for (let n = 0; n < 3000; n++) {
    speed = 650 + Math.random() * 450;
    let trial = launch(speed);
    while (!trial.done) step(trial);
    if (winner(trial) === i) break;
  }
  return launch(speed);
}
