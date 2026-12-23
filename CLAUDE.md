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
2. **sw.js の構文エラー（未修正）**: 最後の行の閉じカッコが1つ多い（0945193 以降）。登録に失敗し、オフライン表示も更新も働かない。
3. **最初の版が残る端末がある（未修正）**: 最初の版（aade580）の sw.js は正常で、キャッシュ優先。その版を開いたことがある端末では、新しい sw.js の登録に失敗するため、いまも最初の版が表示され続ける（テストで再現）。sw.js を直すと、その端末も新しい版に切り替わる。最初の版は保存キーが違う（`mnpData`）ので、切り替える前に引き継ぎをテストする。
- sw.js を直したあとは、更新のたびに `CACHE_NAME` を上げる。上げないと端末に古い版が残る。

## 最初の作業（利用者と相談して進める）
1. docs/artifact-latest.html をもとに GitHub Pages 用の `index.html` を作る（下の「変更点」）。
2. 旧版のデータ（`mnp_manager_v1` の旧項目名と `mnpData`）を、起動時に新しい項目名へ変換する。変換前の内容は別のキーに控えを残す。
3. sw.js の構文を直し、`CACHE_NAME` を上げる。
4. 下の「変更したら確認すること」をすべて行い、利用者の了承を得てから main に入れる。

## 2つの版がある
| | main の index.html | docs/artifact-latest.html |
|---|---|---|
| 内容 | 2026-10-16 の内容。機能は少ない | 最新。全機能入り。これを正とする |
| 動作場所 | GitHub Pages | claude.ai のアーティファクト |

両方とも localStorage の同じキー `mnp_manager_v1` を使うが、**項目の内部名が違う**。
そのまま差し替えると、契約者・価格などが空になり、次の保存で元の値も消える（テストで確認済み）。

### 内部名の対応（旧 → 新）
```
lineType→line  reservation→mnp  reservationExpiry→mnpExp  holder→owner
deviceMethod→acq  programFee→pfee  programFeeAmount→pfeeAmt
installments→inst  installmentMonthly→instAmt  purchase→buy  sale→sell
fromCustom→fromOther  toCustom→toOther  planCustom→planOther  previousId→prevId
```
id / phone / user / from / to / date / plan / device / fee / monthly / cb / months / status / memo / history は同名。
新しい版だけの項目: devFrom, devFromOther, retd, cbDate, cbDone, endDate, endCost。

- 旧版は、独自のキャリア名・プラン名を `to` などに直接入れる。新版は `to="その他"` と `toOther=名前` に分ける（プランは `"その他（直接入力）"` と `planOther`）。変換時に直さないと、編集画面で空欄になる。CSVから取り込む場合も同じ。
- 最初の版のキーは `mnpData`。変換方法は main の `index.html` の `init()` と `aliases` を参照。
- 旧版のCSVは日本語の見出しが共通なので、新版の「CSV読み込み」で取り込める（テストで確認済み）。

## docs/artifact-latest.html を GitHub Pages 用にするときの変更点
`window.claude` は claude.ai の中にしかない。外では次が動かない。
1. ファイル保存3か所（CSV書き出し `#exp`、PDF `doPrint`、カレンダー `doIcs`）: `claude.use("downloads")` を、Blob とダウンロードリンク（iPhone では共有シートも検討）に置き換える。
2. クラウド同期 `initSync`: 外では自動で「この端末のみ」になる。同期機能を残すかは利用者に確認する。
3. PWA用のタグ（manifest、apple-touch-icon、theme-color）とサービスワーカーの登録を head / 末尾に入れる。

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
3. 旧版（main の index.html と、最初の版 aade580）のデータがある状態で開いても、全項目が引き継がれる。
4. CSVを書き出して、別の環境に読み込み、件数と損益が一致する。
5. `node --check sw.js` が通り、`CACHE_NAME` を上げた。
main へ入れる前に、変更点を利用者に説明して了承を得る。

## 資料
- docs/spec.md: 機能の仕様
- docs/artifact-latest.html: 最新のソース（上の変更をするまで公開用には使わない）

## 今後の希望（利用者の発言。着手前に確認する）
- Google アカウント連携、自動同期、家族など複数人での共有
- 販売できるかの検討
