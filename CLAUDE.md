# MNP管理アプリ

携帯電話のMNP契約、端末、維持費、キャッシュバック、損益、乗り換え履歴を管理するWebアプリ（PWA）。
GitHub Pages で公開: https://teruteru3bozu4.github.io/mnp-manager/ （main に入れると公開版が更新される）

## 利用者とのやり取り
- 返答は常に日本語。まず結論、次に理由や具体例。
- 専門用語は初心者にもわかるように説明する。手順は操作する順番に書く。
- 推測で補わない。確認できていないことは「確認していない」と書く。
- 質問は、選択肢から選べる形にする。
- 主な利用環境は iPhone（Safari、ホーム画面から起動、ダークモードあり）。

## これまでの不具合（2026-12-23 に確認）
1. **データを消す不具合（修正済み）**: コミット 739e691 の `index.html` は `dateLabel` `fmtPhone` `statusFix` などの定義が消えていた。`init()` で例外が起き、`data=[]` のまま `persist()` が走り、保存済みデータを `[]` で上書きした。main の `index.html` を 90b0396 の内容に戻して解消した。
2. **sw.js の構文エラー（修正済み）**: 閉じカッコが1つ多く（0945193〜c9875f5）、登録に失敗していた。
3. **最初の版が残る端末がある（修正済み）**: 最初の版（aade580）はキャッシュ優先で、キャッシュ名が `mnp-pwa-v1`。いまの sw.js は `mnp-` で始まる古いキャッシュをすべて消し、つながるときは最新版を優先する。切り替わるのは、更新後に1回開いて、その次に開いたとき。
- 更新のたびに `CACHE_NAME` を上げる。上げないと端末に古い版が残る。

## ソースの関係
- `index.html`: 公開用。これを正とする。claude.ai のアーティファクト版をもとに、ファイル保存を置き換え、クラウド同期を外して作った（2026-12-23、同期を外すのは利用者の決定）。
- アーティファクト版のソースは `claude/handoff` ブランチの `docs/artifact-latest.html` にある。**main に入れない。** 公開されると同じ localStorage を使い、開いて保存したときに旧データの項目が消えるおそれがある。
- claude.ai 版と GitHub Pages 版は保存場所が別。データはCSVで移す。

## 保存データの扱い（index.html）
| キー | 内容 |
|---|---|
| mnp_manager_v1 | 契約データ |
| mnp_names_v1 / mnp_sim_v1 / mnp_last_backup | 名前一覧 / 試算 / 最終バックアップ日 |
| mnp_backup_sig | 最後にCSVを書き出した時点の内容の印（控えのない変更を数えるため） |
| mnpData | 最初の版のデータ。読むだけで、消さない |
| mnpData_checked | 最初の版のデータを確認済みの印 |
| （キー名）_before_update | 変換・作り直しの前の控え。中身が違う控えがあれば、末尾に時刻を付けて増やす |

- `load()` が失敗すると `loadErr` が入り、`persist()` は書き込まない。操作の入口では `locked()` を確認する。新しい操作を足すときも同じにする。
- 旧項目名は `norm()` が変換する。先に控えを作り、作れなければ保存しない。
- 契約データが空でも `mnpData` に一覧にない契約があれば、復元するかを画面で尋ねる（自動では戻さない）。

### 内部名の対応（旧 → 新）
```
lineType→line  reservation→mnp  reservationExpiry→mnpExp  holder→owner
deviceMethod→acq  programFee→pfee  programFeeAmount→pfeeAmt
installments→inst  installmentMonthly→instAmt  purchase→buy  sale→sell
fromCustom→fromOther  toCustom→toOther  planCustom→planOther  previousId→prevId
```
id / phone / user / from / to / date / plan / device / fee / monthly / cb / months / status / memo / history は同名。
新しい版だけの項目: devFrom, devFromOther, retd, cbDate, cbDone, endDate, endCost, opts（オプション。JSON の文字列）。

- 旧版は、独自のキャリア名・プラン名を `to` などに直接入れる。新版は `to="その他"` と `toOther=名前` に分ける（プランは `"その他（直接入力）"` と `planOther`）。`norm()` がCSVの読み込み時も含めて直す。
- 旧版のCSVは日本語の見出しが共通なので、新版の「CSV読み込み」で取り込める。最初の版だけは「端末名」の見出しが「端末」なので、`HEAD_ALT` で対応している（テストで確認済み）。

## 守ること
- HTML / CSS / JavaScript のみ。フレームワーク、外部ライブラリ、外部通信は使わない。
- `alert` / `confirm` / `prompt` を使わない（表示されず処理が止まった実績あり）。削除は2回押し方式。
- 金額や月数の欄は `type="text" inputmode="numeric"`。全角数字・カンマを半角に変換する（iPhone で全角入力され計算できなかった実績あり）。
- 日付欄は iPhone の Safari で列からはみ出す。`appearance:none; min-width:0; max-width:100%` と `minmax(0,1fr)` を維持する。
- 入力値は必ず `esc()` を通して表示する。
- 項目を増やしても古いデータを読めるようにする。**読み込みに失敗したときは、絶対に保存データを上書きしない。**
- プラン、返却プログラムの条件は、ソース冒頭の `PLAN_MAP` `RETURN_MAP` `PROGRAM_INFO` に集める（2026年10月の調査。変更時は公式サイトで確認）。
- このリポジトリは公開されている。実際の電話番号、氏名、MNP予約番号、CSVバックアップを入れない。テストは架空のデータで行う。

## 変更したら確認すること
1. ブラウザ（幅375pxと1100px、ライトとダーク）でエラーが出ない。
2. 保存済みデータがある状態で再読み込みしても、データが残る。
3. 旧版（51d387e、739e691 の index.html と、最初の版 aade580）のデータがある状態で開いても、全項目が引き継がれる。
4. CSVを書き出して、別の環境に読み込み、件数と損益が一致する。
5. `node --check sw.js` が通り、`CACHE_NAME` を上げた。
main へ入れる前に、変更点を利用者に説明して了承を得る。

## 資料
- docs/spec.md: 機能の仕様

## 今後の希望（利用者の発言。着手前に確認する）
- Google アカウント連携、自動同期、家族など複数人での共有
- 販売できるかの検討
