# Roulette Pomo

public/index.html 単体で動作。画面タップ・Space で停止と再開。停止中に「次へ」で現在の区間を完了扱いにし、「終了」で周回をリセット。ブラウザ内に設定とタイマーを保存。1〜8件、各1%以上、復元抽選。ブラウザが停止すると自動遷移は復帰時になる。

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
