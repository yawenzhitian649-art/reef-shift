# No.016-R の復旧手順

1. ソースを作業用ディレクトリに展開します。Node.js、esbuild 0.28.2、Python、Playwright、Chromiumを使用します。テスト内の /tmp/chromium は使用環境の実行パスに合わせます。
2. python build.py で親ディレクトリに Orbit-016-R.html を作成します。マップを変更した際は node scripts/visibility16.js で視界データを再生成してください。ビルドが古いデータを検出した場合は停止します。
3. 比較元は No.015 の 08fc25f と復元した No.016 の 9825a9a です。前者は親の prev16、後者は親の baseline16 に展開し、それぞれで python build.py を実行します。元の No.016 HTML の SHA-256 は f474b5a76de413e5960289c0092bc9ce846d05b599267738cce86f9ec537f51e です。
4. tests/bench16.py は015と016、tests/revised16.py は016-R、tests/cold16.py と tests/load16.py は3版比較です。各スクリプトをソース直下から python で1本ずつ実行します。revised.csv の版番号16はR版です。各試験で親の review16/tests に結果を書きます。
5. 長時間試験前にソース、ビルド、Git履歴を別途保存します。tests/endurance16.py は620秒の実時間試験です。10秒ごとの結果を endurance.jsonl に追記し、ディスク同期します。PASS行と開始・終了ハッシュが揃った場合に限り完了です。中断時はログを退避して連続試験を最初から行います。
6. 履歴の復旧には git clone Orbit-016-R.bundle reef を使用します。単体で展開する場合はソースZIPを使用します。公開版の更新操作は含みません。
