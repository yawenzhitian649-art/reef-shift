# ORBIT SHIFT 0.2
[ブラウザで遊ぶ](https://yawenzhitian649-art.github.io/reef-shift/) ・ 宇宙船を探索する人狼ゲームの通信試作。今回は自由探索まで。配役・投票・勝敗は未実装。

「ルームを作成」で定員4〜15人を選び、画面上部の英数字6文字を仲間に伝える。参加者は「コードで参加」。設定から空き色を選択。4人以上でホストがゲーム開始。左下スティックまたはWASD・矢印で移動、右下またはSpaceでソナー。地図表示中は移動停止。横画面推奨。「ひとりで練習」は通信せずロビーを試すモード。

無料のPeerJS Cloudで仲介、WebRTCで直接通信またはPeerJS標準のTURN候補で中継。ホストはページを表示したままにする。コードは本人確認には使えず、接続相手にIPアドレスが伝わる場合がある。信頼できる相手とニックネームで遊ぶこと。接続条件は [通信設計](src/network/DESIGN.md) を参照。

## 開発
main 直下を GitHub Pages で配信。ビルド不要。Google Sitesでは「埋め込む」から公開URLを指定し、横長の表示枠を使用。サイト側や管理者の制限は別途確認が必要。

- python -m http.server 8701 で起動。http://127.0.0.1:8701/ を開く。
- node tests/unit.js で入室・権限・移動・衝突・役職を検証。
- Python Playwright と Chromium を用意。上記HTTPサーバーに加え、別端末ウィンドウで npx --package=peer@1.0.2 peerjs --port 9000 --path / と python tests/loopback.py を起動。python tests/browser.py で4人、環境変数 SIZE=15 で15人をテスト。CHROME で実行ファイル指定可。テスト時のみ仲介先とSTUNをループバックに差し替え、状態参照を追加する。テスト用サーバーは外部公開しない。
- python tests/embed.py で埋め込みテスト。URL 環境変数で対象を指定可。
- esbuild が利用可能なら python build.py で親フォルダに単体HTMLを生成（旧ファイル名を維持）。PeerJS 1.5.5 MIT、ライセンスは vendor/ を参照。
