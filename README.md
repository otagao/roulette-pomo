# Roulette Pomo

public/index.html 単体で動作。画面タップ・Space で停止と再開。停止中に「次へ」で現在の区間を完了扱いにし、「終了」で周回をリセット。ブラウザ内に設定とタイマーを保存。タスクは初期状態では空。1〜8件、各1%以上、復元抽選。ブラウザが停止すると自動遷移は復帰時になる。

フォントは Google Fonts の LINE Seed JP。Worker が中継するのは1ページだけなので、JS や CSS を別ファイルに分ける場合は worker.mjs とルートの変更も必要。

## 休憩とアラート

休憩中はタイマーが上端の帯に縮み、ホーム画面でタスクと確率を編集できる。休憩が終わると編集後の内容で自動的に抽選する。その時点でタスクが0件か名前が空のものがあれば、抽選せずホームで待つ。

作業開始、作業終了（休憩開始）、休憩終了の3種類の音を鳴らす。ブラウザの制限により、ページを開いてから（再読み込み後も）一度も操作していないと鳴らない。

## ルーレット

盤のペグが固定の針を押しのけて進み、摩擦で止まる物理シミュレーション。針がどのペグの間にあるかで結果が決まる。表示どおりの確率を保つため、先に重みで当たりを引き、そこに自然に止まる初速を試行で探してから回す。回転中の補正はしない。クリック音はブラウザの制限により、ページを開いて最初の操作をした後から鳴る。

## 公開

手元の Codex 向け手順。Cloudflare にログインした状態で、まず対象アカウント、既存の Pages プロジェクト、tools-router のソースとルートを確認する。既存のルーティング規則に合わせて追記できる場合はそちらを優先し、他のパスは変更しない。既存 Worker の全体をこのリポジトリの worker.mjs で置き換えないこと。

Pages プロジェクト作成は未作成の場合のみ。ビルドは不要。

    npx wrangler pages project create roulette-pomo --production-branch main
    npx wrangler pages deploy public --project-name roulette-pomo --branch main

Pages の実際の本番URLに合わせて wrangler.toml の PAGES_ORIGIN を確認・修正する。既存ルートと競合していないことを確認してから次を実行する。

    npx wrangler deploy
    curl -fsS https://tools.otagao.net/roulette-pomo | grep 'Roulette Pomo'

tools-router を変更せず、末尾スラッシュ有無の2パスを専用Workerへ向ける構成。既存Worker内で処理する場合は worker.mjs の一致時の処理のみを既存のフォールバック前に追加し、専用Workerはデプロイしない。更新時は Pages の deploy を再実行する。


## テスト

Python で pip install playwright、playwright install chromium の後、リポジトリ直下で python test_timer.py を実行。既存 Chromium を使う場合は CHROMIUM_PATH に指定する。
