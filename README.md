# Roulette Pomo

ビルド不要の静的サイト。画面タップ・Space で停止と再開。停止中に「次へ」で現在の区間を完了扱いにし、「終了」で周回をリセット。ブラウザ内に設定とタイマーを保存。タスクは初期状態では空。1〜8件、各1%以上、復元抽選。ブラウザが停止すると自動遷移は復帰時になる。

フォントは Google Fonts の LINE Seed JP。

## 構成

ES モジュールなので、index.html を直接開いても動かない。手元では `python -m http.server -d public` などで配信する。

| public/ 以下 | 役割 |
|---|---|
| index.html, style.css | 画面の骨組みと見た目 |
| js/main.js | 起動と時刻の刻み |
| js/timer.js | 作業・休憩の進行と画面の切り替え |
| js/tasks.js | タスク一覧と確率の編集 |
| js/settings.js | 時間設定のダイアログ |
| js/spin.js | 抽選の回転アニメーション |
| js/wheel.js | 盤と針の描画 |
| js/physics.js | 回転の物理演算と当たりの決定（DOM に触れない） |
| js/audio.js | クリック音とアラート |
| js/state.js | 保存データの読み書き（DOM に触れない） |
| js/dom.js | 要素取得の短縮関数 |
| 404.html | これがないと Pages は不明なパスにも index.html を返す |

## 休憩とアラート

休憩中はタイマーが上端の帯に縮み、ホーム画面でタスクと確率を編集できる。休憩が終わると編集後の内容で自動的に抽選する。その時点でタスクが0件か名前が空のものがあれば、抽選せずホームで待つ。

作業開始、作業終了（休憩開始）、休憩終了の3種類の音を鳴らす。ブラウザの制限により、ページを開いてから（再読み込み後も）一度も操作していないと鳴らない。

## ルーレット

盤のペグが固定の針を押しのけて進み、摩擦で止まる物理シミュレーション。針がどのペグの間にあるかで結果が決まる。表示どおりの確率を保つため、先に重みで当たりを引き、そこに自然に止まる初速を試行で探してから回す。回転中の補正はしない。クリック音はブラウザの制限により、ページを開いて最初の操作をした後から鳴る。

## 公開

https://tools.otagao.net/roulette-pomo/ への経路は tools-router リポジトリが管理する。ここからは Pages だけをデプロイする。ビルドは不要。

    wrangler pages deploy public --project-name roulette-pomo --branch main

サブパスで配信されるため、ファイルの参照は必ず相対パスにする。

## テスト

Python で pip install playwright、playwright install chromium の後、リポジトリ直下で python test_timer.py を実行。既存 Chromium を使う場合は CHROMIUM_PATH に指定する。
