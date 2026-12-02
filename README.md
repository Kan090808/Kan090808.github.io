# Kan090808.github.io

GitHub Pages 個人站：四個分頁（個人資料、作品、推薦列表、貼文）。公開網站是靜態、唯讀的；內容存在 `content/`，用 git push 發布。作品放在 `content/works.json`。

## 語言與履歷內容

- 預設為 **English**，頁首只有一顆語言切換按鈕，沒有額外說明或下拉選單：英文頁顯示「繁體中文」，中文頁顯示「English」，點一下直接切換。手動選擇以 `localStorage` 的 `site-language` 記住；儲存空間無法使用時仍可切換，但重新載入不保留偏好。
- 切換會同步更新履歷、導覽、推薦分類、公開介面提示及 `<html lang>`，不改變目前分頁或推薦分類篩選。
- `content/profile.json` 的 `translations.en` 與 `translations.zh-Hant` 各自保存 `name`、`tagline`、Markdown `bio`；兩種語言都必須有名稱。`avatar` 與 `links` 共用。
- `content/recommendations.json` 的分類 `label` 使用 `{ "en": "...", "zh-Hant": "..." }`。推薦項目、作品及貼文等作者自訂內容保留原文，不自動翻譯。
- 履歷已同步中英文 HackMD 的年資、居住地、成果範圍、RAG、AI 翻譯與輔助開發經驗及語言能力，並保留原網站的 Bedrock、AI OCR 與 CocoaPods 經驗。

## 本機編輯

```bash
npm install
npm run dev
```

瀏覽器打開 `http://localhost:5173`。右下角會有一顆「Edit／編輯」按鈕；先選擇要修改的語言，再進入編輯模式，點頁面上的文字修改。完成後再點「Done／完成」離開。履歷的姓名、標語與簡介，以及推薦分類名稱，只修改目前語言；頭像、連結及其他作者自訂內容共用。只有本機開發伺服器有編輯按鈕。存檔會直接改 `content/` 裡的檔案。

不要把 `vite` 綁到區網或公開 IP；寫入 API 只接受 `localhost`。

## 發布

```bash
git add content
git commit -m "更新內容"
git push
```

GitHub Actions 會執行測試、建置 `dist/`，並部署到 GitHub Pages。第一次請到 repo Settings → Pages，把 Source 設成 GitHub Actions。線上網站沒有編輯按鈕，也沒有寫入 API。

## 指令

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 本機預覽 + 編輯 |
| `npm test` | 單元測試 |
| `npm run build` | 正式建置，並檢查包裡沒有本機 CMS |
| `npm run preview` | 預覽正式包（無編輯功能） |
