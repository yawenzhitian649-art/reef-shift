# ORBIT SHIFT No.017 復旧と再検証

開発機で Git、Python 3、Node.js、esbuild 0.28.2 を使用する。自動試験では Playwright、aiohttp、Chromium（実行ファイル /tmp/chromium）、ffmpeg、ImageMagick を使用。ネット対戦には接続環境が必要。単体練習は保存した Orbit-017.html を開く。タイトルのUI切替で旧表示に戻せる。設定はブラウザー内に保存される。

## Git 履歴から復旧
新しい空の親フォルダーに Orbit-017.bundle を置いて実行。ZIPのみの場合は Source-017.zip を reef に展開する。履歴での版比較には bundle が必要。

    git clone -b development/no017 Orbit-017.bundle reef
    cd reef
    git bundle verify ../Orbit-017.bundle
    git log -2 --oneline
    mkdir -p ../prev17 ../review17/{art,tests,films,screens}
    git archive 23cc0e458c675f769d082ca3d9ab4e77e944835e | tar -xC ../prev17
    (cd ../prev17 && python build.py)
    python build.py

本履歴の親はローカル版 23cc0e4。GitHub開発ブランチの36d4979は同一ツリーで履歴が異なる。将来反映の許可が出た時はGitHub側の最新版を起点に差分を移植し、競合とツリーを確認する。公開版は対象外。

## 再試験
結果は別の空フォルダーで再生成する。既存の試験記録を事前に退避する。

    bash tests/regression17.sh
    python tests/journal17.py
    python tests/crowd17.py
    python tests/show17.py
    bash tests/rtc17.sh
    python tests/start17.py
    python tests/bench17.py
    python tests/load17.py
    python tests/endurance17.py

性能試験は他の処理の終了後に順番に行う。最後の試験は約620秒。10秒ごとに ../review17/tests/endurance.jsonl へ書き込み、最後の PASS と先頭・末尾のハッシュ一致を確認する。Gitや試験スクリプトを含まない実装ファイルの合算ハッシュで、配布HTML単体とは異なる。ブラウザーの描画フレーム間隔は span の全要素を連結し昇順で上側順位を採る。RSS は Chromium プロセスの合計で共有メモリーを重複計上し得る。
