// 保存されるデータ。names と weights と times は中身だけを書き換え、差し替えない
const key = "roulette-pomo.v1";
export const colors = [
  "#ff896e",
  "#ffda53",
  "#7fdac3",
  "#b5a2fa",
  "#8dcaff",
  "#ffacc9",
  "#badc72",
  "#ffb46d",
];
export let data;
try {
  data = JSON.parse(localStorage.getItem(key));
} catch {}
// 旧版が自動保存していたサンプルタスクは、未編集なら取り除く
if (
  data &&
  !data.session &&
  data.names + "" === "イラスト,英語,プログラミング,読書" &&
  data.weights + "" === "30,25,25,20"
)
  data.names = data.weights = null;
data = {
  times: [25, 5, 20, 4],
  round: 1,
  ...data,
  names: data?.names ?? [],
  weights: data?.weights ?? [],
};
export const { names, weights, times } = data;

export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}
