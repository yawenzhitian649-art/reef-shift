# ORBIT SHIFT 0.3 開発版

承認図3枚分の探索・通信試作。正式ページは0.2のまま。原本4画像と指示書は [docs/design/reference](docs/design/reference/) に保存。動作確認後に統合予定。

ひとりで練習 → 名前とマップを選択 → 出発。移動はスティック、WASD、矢印。3室で「使用」またはSpaceを押して点検。大型のはしごと移動床は乗り口で使用。右上の設定から退出。練習は音響士で固定。端末が許可する場合は名前を保存。

オンラインは作成時に定員とマップを選び、6文字のコードで参加。ホストはロビー設定からマップ、速度、役職設定を変更。4～15人で開始。探索と配役を確認できる。通報、会議、投票、勝敗は未実装。ボット0人。

無料のPeerJS Cloudで仲介、WebRTCで直接通信またはPeerJS標準のTURN候補で中継。ホストはページを表示したままにする。コードは本人確認には使えず、接続相手にIPアドレスが伝わる場合がある。信頼できる相手とニックネームで遊ぶこと。接続条件は [通信設計](src/network/DESIGN.md) を参照。

## 開発
main 直下を GitHub Pages で配信。ビルド不要。Google Sitesでは「埋め込む」から公開URLを指定し、横長の表示枠を使用。サイト側や管理者の制限は別途確認が必要。

- python -m http.server 8701 で起動。http://127.0.0.1:8701/ を開く。
- node tests/unit.js で入室・権限・移動・衝突・役職を検証。
- Python Playwright と Chromium を用意。上記HTTPサーバーに加え、別端末ウィンドウで npx --package=peer@1.0.2 peerjs --port 9000 --path / と python tests/loopback.py を起動。python tests/browser.py で4人、環境変数 SIZE=15 で15人をテスト。CHROME で実行ファイル指定可。テスト時のみ仲介先とSTUNをループバックに差し替え、状態参照を追加する。テスト用サーバーは外部公開しない。
- python tests/embed.py で埋め込みテスト。URL 環境変数で対象を指定可。
- esbuild が利用可能なら python build.py で親フォルダに単体HTMLを生成（Orbit-3.html）。PeerJS 1.5.5 MIT、ライセンスは vendor/ を参照。

追加検査は node tests/maps.js とビルド後の CHROME=/path/to/chromium python tests/screens.py。
