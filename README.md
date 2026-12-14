# REEF SHIFT 0.1
深海基地で音波を使う人狼ゲームのローカル試作。1人用。外部依存なし。
このディレクトリで python -m http.server 8701 を実行し http://localhost:8701 を開く。
python -X utf8 build.py で親ディレクトリに直接開ける ReefShift.html を生成。
ジョイスティックか WASD・矢印で移動。右下か Space でソナー。退出でタイトルに戻る。
テストは node tests/unit.js と、上記サーバー起動・単体版生成後に python tests/browser.py（Playwright + Chromium）。CHROME で実行ファイルを指定可能。
公開設定は GitHub Pages の main ルート。Google Sites には公開URLを横長で埋め込む。公開後に実機検証が必要。
公開先 https://yawenzhitian649-art.github.io/reef-shift/
