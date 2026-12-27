# 交接紀錄 (Handoff) - 2026-12-27

## 1. 本次完成事項（2026-12-27）
- **一年級 9 層次與日常生活表現評語庫（對齊官方 108 課綱與表 4）**：
  - 下載並解析 NAER 十二年國教第一學習階段課綱 PDF（國語文、數學、生活課程、健康與體育）與校內《表4-彈性學習課程計畫0721.pdf》，產出 [一年級/grade1-9level-comments.md](一年級/grade1-9level-comments.md)（6 科 × 9 層次＝162 句）與 [一年級/grade1-daily-life-comments.md](一年級/grade1-daily-life-comments.md)（9 層次 × 3 句＝27 句），並更新 [一年級/README.md](一年級/README.md)。
- **更新 `taichung-school-autofill` 工作流支援一年級**：
  - 於 `workflows/taichung-school-autofill/runner.mjs` 新增「生活」科目別名與一年級全學期科目（生活、健康、閱讀、梧風啟航）預設評分項目，並通過 `prepareJobPayload` 解析驗證。
- **一年庚班（27 位）校務系統全套自動化寫入（Chrome CDP）**：
  - 透過 `chrome://inspect/#remote-debugging` + Playwright `connectOverCDP` 接手已登入 Chrome 分頁，完成 **6 科期末評語＋努力程度（162 筆，已儲存）**、**平時成績建立與 92～96 分快貼打分（不匯入，重讀驗證通過）**、**日常生活表現（27/27 已儲存）**、**學期輔導記錄檢查（一年級無上學期資料可複製）**，以及 **個別訪談記錄 54 筆（每位 2 筆，以 `record_id` 原筆更新訪談者為「王怡婷」並重讀驗證 54/54）**。
- **一年庚班「父母監護人資料」對調與監護人同父（RDQ 流程）**：
  - 依 `antigravity-rdq` 產出並確認規格卡（`rdq/RDQ-spec-swap-parent-guardian-20261227.md`），先執行 Dry-Run 安全預檢，再針對座號 `2, 7, 8, 10, 14, 16, 17, 21, 22, 23, 24`（11 位）完成父母整組資料對調（雙親 8 位完整對調；原母欄為空之 8, 10, 14 已寫入母欄，父欄受系統不可空白限制保留原值），並完成 **11 位監護人「同父」設定與儲存**。

## 2. 先前完成事項（2026-12-24 & 2026-12-22）
- **四年級期末評語批次填入（ego lite）**：透過 `ego-browser`（ego lite v2.3.1）接手校務系統分頁，依教師提供的 1～28 號 9 層次簡稱對照，完成四年丙班 **全部 8 科**（國語文、數學、社會、綜合活動、健康、梧風啟航、閱讀饗宴、電腦資訊）共 28 位學生（224 筆）評語與 3 階努力程度（高＝表現優異、中＝表現良好、低＝表現尚可）填入並儲存。
- **校訂課程計畫對齊查證**：從學校 Google Drive 官方資料夾下載並核對 `表4-115學年度彈性學習進度總表.pdf` 與 `表3 115課程計畫進度總表-四年級.pdf`，確認四年級「梧風啟航」評語 100% 對齊 115-1 單元（梧棲氣象站、黃槿手偶戲、農民曆漁獲、英語情報站）。
- **平時成績建立與批次打分（不匯入）**：
  - 依 `表3-四年級.pdf` 期末考範圍，為 **國語文（8 項）、數學（7 項）、社會（7 項）** 建立第 2 階段評分項目並依能力分組存入 92～96 分。
  - 為 **綜合活動、健康、閱讀饗宴、梧風啟航、電腦資訊**（全學期成績）各建立 5 項對齊課程計畫與評語重點的評分項目並存入 92～96 分。
- **日常生活表現評語**：產出 `四年級/grade4-daily-life-comments.md`（9 層次 × 3 句＝27 句），批次寫入並儲存 28 位學生日常生活表現（不覆蓋其他檢核與服務欄位）。
- **輔導與訪談紀錄**：完成 28 位學生「學期輔導記錄」複製上學期（28/28），並為每位學生建立 **2 筆** 錯開於 115-1 上課日之「個別訪談」紀錄（1 筆延續上學期事件改善追蹤＋1 筆正向校園事件關懷）。
- **自動化工作流與雙棲技能封裝（`taichung-school-autofill`）**：將四年級全套填寫邏輯封裝為參數化工作流（`workflows/taichung-school-autofill/runner.mjs`、`job.example.json`、`SKILL.md`），並同步安裝至全域技能目錄（`~/.gemini/config/skills/taichung-school-autofill/SKILL.md`），支援 **ego lite (`ego-browser`)** 與 **Chrome（Chrome DevTools MCP）** 雙軌執行。

## 2. 先前完成事項（2026-12-22）
- 讀取 `SKILL.md`，完成 `README.md` 與 `.gitignore` 撰寫並初始化本機 Git Repo（`main` 分支）。
- 將 `subject-report-comments` 技能安裝至全域技能目錄（`~/.gemini/config/skills/subject-report-comments/SKILL.md`）。
- 依 `antigravity-workflow` 完成專案初始化（`AGENTS.md`、`ANTIGRAVITY.md`、`handoff.md`），並於 Obsidian 建立專案駕駛艙。
- 產出一年級「國語、數學、生活、閱讀、健康、梧風啟航」三層次（能力高／中／低，各 5 句約 20 字）期末評語；其中「梧風啟航」係自臺中市梧棲區中正國小網站擷取 115-1 彈性學習課程計畫（`表4-115學年度彈性學習進度總表.pdf`）後對齊生成。
- 透過 Chrome DevTools MCP 接續使用者已登入之校務系統分頁，依座號能力分組（27 位）完成全部 6 科評語與努力程度填入並儲存。
- 完成四年級（國語、數學、電腦、閱讀）RDQ 需求訪談與規格確認（`四年級/RDQ-spec-grade4-comments-20261222.md`），對齊已下載之 NAER 108 課綱第二學習階段 PDF，產出 `四年級/grade4-9level-comments.md`（9 層次 × 3 句＝108 句＋檢核與努力程度對照表）。
- 將一年級與四年級之評語規格與評語庫依年級分拆為 `一年級/` 與 `四年級/` 兩個資料夾。
- 接續下載並讀取 NAER 108 課綱（健康與體育、綜合活動、社會）與中正國小 115-1 彈性課程計畫（四年級「梧風啟航」），於 `四年級/grade4-9level-comments.md` 新增健康、梧風啟航、綜合活動、社會四科 9 層次評語（編號 `109～216`，累計 8 科共 216 句）。

## 3. 即時決策紀錄（Fact：結論＋原因＋檔案）
- [2026-12-27] **一年級評語擴充為 9 層次並對齊第一學習階段課綱與表 4 單元** — 實地讀取 NAER 國語／數學／生活／健體領綱及校內表 4（雙語閱讀、梧風啟航）後編寫，避免幻覺（相關檔案：`一年級/grade1-9level-comments.md`、`一年級/grade1-daily-life-comments.md`）。
- [2026-12-27] **Windows 環境改以 Chrome `chrome://inspect/#remote-debugging` + Playwright `connectOverCDP` 接手已登入分頁** — 免重登且與 `runner.mjs` 同源 AJAX 邏輯相容。
- [2026-12-27] **父母監護人對調前先跑 RDQ 與 Dry-Run** — 確認為整組表單對調（非僅姓名）、保留各自父／母稱謂與 `parent_kind`，並及時揪出單親空值（座號 8, 10, 14）與監護人連動需求（相關檔案：`rdq/RDQ-spec-swap-parent-guardian-20261227.md`）。
- [2026-12-22] **安裝技能至全域 `~/.gemini/config/skills/subject-report-comments/`** — 讓所有工作區皆可觸發 `@期末評語`／`@評語` 技能（相關檔案：`SKILL.md`）
- [2026-12-22] **採用 Antigravity 2 標準結構初始化專案並連結 Obsidian** — 補齊 `AGENTS.md`、`ANTIGRAVITY.md`、`handoff.md` 與 `.gitignore`（相關檔案：`AGENTS.md`、`ANTIGRAVITY.md`、`handoff.md`）
- [2026-12-22] **選用 Chrome DevTools MCP 操作已登入之校務系統分頁** — 校務系統已於 Chrome 登入且含學生資料，直接沿用現有分頁免重登並避免個資跨環境複製。
- [2026-12-22] **「梧風啟航」評語對齊 115-1 學校彈性學習課程計畫** — 依據中正國小公告之 `表4-115學年度彈性學習進度總表.pdf`（風兒變變變、校園尋寶趣、尋找校園風等單元）設計評語，貼近實際教學。

- [2026-12-24] **改用 ego lite (`ego-browser`) 並優化為校務系統同源 AJAX/API 批次處理** — 直接呼叫校務系統表單與查詢端點，將 20+ 項平時成績與 28 位學生輔導訪談操作從逐一彈窗數十秒縮短至 ~12 秒內完成並驗證（相關檔案：`四年級/grade4-daily-life-comments.md`）。
- [2026-12-24] **個人訪談紀錄採「雙軌（事件改善追蹤＋正向校園事件）」設計** — 讀取 `114-2` 過去紀錄為每位學生撰寫延續性改善追蹤，再補上第 2 筆錯開上課日之正向訪談紀錄。
- [2026-12-24] **封裝雙瀏覽器工作流 (`taichung-school-autofill`)** — 以 `runner.mjs` 提供 `runJob`（ego lite）與 `prepareJobPayload`（純 Node.js 供 Chrome DevTools MCP 使用），僅需傳入班級、座號能力分組與科目即可自動讀取網頁並完成全套填寫（相關檔案：`workflows/taichung-school-autofill/runner.mjs`、`workflows/taichung-school-autofill/SKILL.md`）。

## 4. Lesson 行為教訓（觸發情境＋規則＋後果）
- [x2] **校務系統「訪談紀錄」與同源 API 寫入後驗證**：更新既有訪談紀錄必須使用隱藏欄位 `record_id`（非 `edit_id`）；且任何透過同源 AJAX／表單寫入後，務必重讀（`get-score`、`list-data` 或重載頁面檢查）確認資料庫已實際落盤。
- [x1] **校務系統「父母監護人資料」對調與儲存**：`#father` 與 `#mother` 含隱藏欄位 `parent_kind`，對調資料時須保留各自 `parent_kind` 與 `student_parents_relation_id`；另 `#save-btn` 會同時驗證三張表單，若僅需單獨更新父母或監護人，應分別呼叫 `/tutor/tutor-student-families/set-data` 與 `/tutor/tutor-student-families/set-guardian-data`（無 `families/` 前綴）。
- [x1] **切換學生下拉選單（`#student_id`）後讀寫表單**：前端會立即改寫 `student_id` 並異步發起 `$.get` 載入資料，必須等待 AJAX 完成（如 `waitForResponse` 或 `1000ms+`）再讀取或寫入，避免讀到上一位學生的殘留 DOM。
- [x1] **校務系統「快貼成績」呼叫後端 API 時**：必須使用 `\r\n`（CRLF）作為成績換行分隔符；若僅用 `\n`，後端雖回傳 `{"success":true}` 但實際不會寫入資料庫（寫入後務必重新 `get-score` 驗證儲存格非 `"-"`）。
- [x1] **ego lite 批次操作重複性表單時**：先觀察一次頁面 `<script>` 取得同源 API 與欄位格式後，以 `page.evaluate()` 批次執行並重新讀取驗證，速度與穩定度遠高於反覆開關 UI 彈窗。
- [x1] **校務系統已於 Chrome 開啟且需登入態時**：優先使用 Chrome DevTools MCP 或 ego lite 直接操作現有登入分頁，避免使用空 Profile 重登（可省去重登與降低個資外洩風險）。
- [x1] **批次填入校務系統欄位時**：未獲使用者明確授權「直接儲存」前，只填入欄位並提醒確認，由教師親自檢視或授權後再按「儲存」（避免誤覆蓋或誤送出正式成績評語）。

## 5. 目前版本控制狀態
- 本機 `main` 分支領先 `origin/main` 1 個 commit（`0f81ef2`）；待確認提交 `README.md`、`handoff.md`、`一年級/`、`workflows/`、`rdq/`。

## 6. 下一步建議事項
- 確認座號 8, 10, 14 父親欄是否需由畫面或註冊組協助刪除原紀錄。
- 確認提交本次相關檔案至 Git `main` 分支並 push 至遠端。
- 回到 macOS 環境時，將本次進度與 Lesson 同步至 Obsidian 專案駕駛艙（`單科期末評語產生器-專案駕駛艙.md`）。
