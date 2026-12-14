# No.002 確定仕様
既存URLのまま ORBIT SHIFT へ改称。Canvas 2D、横向きタッチ・キーボード。作成・参加と操作練習を独立。名前1〜10 UTF-16単位、参加コードは大文字小文字を区別しない英数字6文字。定員4〜15。設定で色変更、ホストは速度0.75/1/1.25/1.5倍を選択。4人以上で開始、開始後は設定固定・参加不可。探索は退出まで継続。
出発デッキ1440×960、船内1800×1200。src/maps/ship.js の部屋矩形から壁と通路を構成。操縦室、カフェテリア、通信室、電気室、保管庫、医務室。移動基準230単位/秒、半幅23。地図、設定、名前、人数、進捗を表示。装備チェックとソナーは端末ごとの動作確認用。
src/roles/ は個別ファイルを registry に登録。id/name/team/description/button/ability/cooldown（秒）/settings/canUse/use/wins/onEvent を定義。陣営IDは拡張可能。crew と impostor は定義のみ。echo は共通操作テスト。No.003で配役と勝敗を接続する。
通信の詳細は ../src/network/DESIGN.md。
