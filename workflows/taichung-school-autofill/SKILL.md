---
name: taichung-school-autofill
description: |
  臺中市國中小校務系統（學生成績管理、日常生活表現、學期輔導與訪談記錄）全自動批次填寫工作流。
  支援 ego lite（ego-browser）與 Chrome（Chrome DevTools MCP）雙軌執行。
  當使用者說「跑校務系統工作流」、「幫另一班填寫評語成績」、「替換班級與能力分組自動填入」、「批次填寫期末作業」時觸發。
---

# 臺中市校務系統全自動批次填寫工作流（ego lite / Chrome 雙棲版）

本工作流可接手使用者已登入之臺中市校務系統分頁（支援 **ego lite** 或 **Chrome**），僅需提供 **班級名稱**、**座號能力分組（`高1～低3`）** 與 **選填之科目／模組**，即可自動讀取網頁科目並完成全套填寫。

## 核心自動化模組

| 模組代碼 | 功能說明 | 關鍵機制與安全防護 |
|---|---|---|
| `comments` | 期末評語＋努力程度 | 自動讀取 `#course_id` 科目並對應評語庫章節，同層次輪流選句 |
| `regular_scores` | 平時成績建立與打分 | 自動判斷兩階段（`1`/`2`）或全學期（`255`），以 `\r\n` 快貼 92～96 分，**絕不按匯入** |
| `daily_life` | 日常生活表現 | 讀取既有檢核與服務欄位後僅更新 `behavior[1]`，避免覆蓋 |
| `counseling_copy` | 學期輔導記錄 | 對全班執行 `copy-data` 複製上學期資料 |
| `interviews` | 個人訪談記錄 | 讀取過去學期事件生成改善追蹤，並錯開上課日補齊正向訪談（不重複） |

## 雙瀏覽器自動路由

1. **優先確認使用者目前開啟校務系統的瀏覽器**：
   - 若使用者明確指定 **ego lite** 或 `ego-browser` `listTaskSpaces()` 已看到校務系統分頁 → 走 **路線 A（ego lite）**。
   - 若使用者明確指定 **Chrome**、或 ego lite 未見校務系統分頁且 Chrome DevTools MCP `list_pages` 已開啟校務系統 → 走 **路線 B（Chrome DevTools MCP）**。

## 執行步驟

### 1. 取得最小輸入與產生 `job.json`
- 若使用者尚未提供，僅詢問：**目標班級**、**座號能力分組**（`高1～低3`）、**要執行的項目或科目**（預設全部讀取並執行）。
- 依 [job.example.json](file:///g:/我的雲端硬碟/期末評語/workflows/taichung-school-autofill/job.example.json) 產生本次任務的 `job.json`（放置於暫存目錄，**絕不提交至 Git**）。

### 2. 路線 A：ego lite (`ego-browser nodejs`)
```js
import { runJob } from "file:///g:/我的雲端硬碟/期末評語/workflows/taichung-school-autofill/runner.mjs";
await runJob("C:/Users/ccps/ego/<task>/job.json");
```
```powershell
ego-browser nodejs -e "await import('file:///C:/Users/ccps/ego/<task>/run.mjs')"
```

### 3. 路線 B：Chrome（Chrome DevTools MCP）
1. 在純 Node.js 呼叫 `prepareJobPayload(jobPath)`（來自 `runner.mjs`，無 ego 依賴）取得已解析的評語與設定 JSON。
2. 透過 Chrome DevTools MCP `list_pages` → `select_page` 選定已登入的校務系統分頁。
3. 依目標模組用 `navigate_page` 切換頁面（`/score/comment`、`/score/normal`、`/score/check-list`、`/tutor/tutor-counseling-sign/index`、`/tutor/tutor-counseling-interview/index`），並以 `evaluate_script` 執行同源 `fetch` / `jQuery` 批次寫入與驗證（與 `runner.mjs` 相同之 `\r\n` 與 `record_id` 規範）。

### 4. 回報驗證結果
- 向使用者彙整各模組寫入筆數與抽樣結果；若使用 ego lite，確認呼叫 `task.finish({ keep: [] })` 歸還分頁控制權。
