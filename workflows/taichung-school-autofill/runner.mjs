/**
 * 臺中市校務系統（學生成績與輔導訪談）全自動批次填寫工作流
 * 執行方式（由 ego-browser nodejs 透過 wrapper 傳入 job.json 路徑）：
 *   import { runJob } from "file:///g:/我的雲端硬碟/期末評語/workflows/taichung-school-autofill/runner.mjs";
 *   await runJob("g:/我的雲端硬碟/期末評語/workflows/taichung-school-autofill/job.example.json");
 */
import fs from "node:fs/promises";
import path from "node:path";

// 科目名稱關鍵字 -> 評語庫章節標題關鍵字
const SUBJECT_ALIASES = [
  { match: /國語/, sectionKey: "國語" },
  { match: /數學/, sectionKey: "數學" },
  { match: /生活/, sectionKey: "生活" },
  { match: /社會/, sectionKey: "社會" },
  { match: /綜合/, sectionKey: "綜合活動" },
  { match: /健康/, sectionKey: "健康" },
  { match: /梧風/, sectionKey: "梧風啟航" },
  { match: /閱讀/, sectionKey: "閱讀" },
  { match: /電腦|資訊/, sectionKey: "電腦" },
];

// 全學期科目預設 5 項評分項目（依年級區分，若系統尚未建立且無第1階段可參考時使用）
const DEFAULT_FULL_TERM_ITEMS_BY_GRADE = {
  "一年級": {
    生活: ["主題探索與觀察", "美勞創作與實作", "唱跳與肢體表現", "生活常規與整理", "分組合作與發表"],
    健康: ["潔牙與洗手習慣", "安全須知演練", "飲食與作息實踐", "情緒表達與互動", "課堂參與及態度"],
    閱讀: ["認識圖書館規範", "關於愛繪本共讀", "關於友情繪本共讀", "看圖說故事表達", "閱讀態度與愛惜圖書"],
    梧風啟航: ["風兒變變變繪本", "校園尋寶泡泡畫", "尋找校園風遊戲", "戶外教學與運動會", "觀察分享與合作"],
  },
  "四年級": {
    綜合活動: ["團隊任務與規範", "合作溝通表現", "服務學習實踐", "情緒與安全演練", "學習態度與省思"],
    健康: ["飲食與健康管理", "生活衛生與潔牙", "菸害防制與安全", "情緒調適與表達", "課堂參與及實作"],
    閱讀: ["雙語繪本共讀", "口頭分享與發表", "閱讀單與摘要", "閱讀態度與專注", "尊重包容討論"],
    梧風啟航: ["梧棲氣象站記錄", "黃槿手偶戲創作", "農民曆與漁獲規劃", "英語情報站任務", "課堂參與及發表"],
    電腦: ["網路搜尋與倫理", "電子郵件應用", "雲端檔案管理", "雲端服務實作", "健康數位習慣"],
  },
};

function getDefaultFullTermItems(className, sectionKey) {
  const isGrade1 = /^一/.test(className || "");
  const gradeMap = isGrade1 ? DEFAULT_FULL_TERM_ITEMS_BY_GRADE["一年級"] : DEFAULT_FULL_TERM_ITEMS_BY_GRADE["四年級"];
  return gradeMap[sectionKey] || DEFAULT_FULL_TERM_ITEMS_BY_GRADE["四年級"][sectionKey] || ["課堂表現", "實作評量", "作業紀錄", "學習態度", "小組合作"];
}

// 第2階段（期末考範圍）預設對照第1階段的單元轉換規則
function mapStage1ToStage2Item(itemName, sectionKey) {
  if (/總複習|收支簿/.test(itemName)) return itemName;
  if (sectionKey === "國語") {
    const m = itemName.match(/^(國習[ＵUL]?)(\d+)$/);
    if (m) return `國習L${Number(m[2]) + 6}`;
  }
  if (sectionKey === "數學") {
    const m = itemName.match(/^(數習[ＵU]?)(\d+)$/);
    if (m) return `數習Ｕ${Number(m[2]) + 5}`;
  }
  if (sectionKey === "社會") {
    const m = itemName.match(/^社習(\d+)-(\d+)$/);
    if (m) return `社習${Number(m[1]) + 2}-${m[2]}`;
  }
  return `${itemName}(期末)`;
}

function resolveSectionKey(courseText) {
  for (const rule of SUBJECT_ALIASES) {
    if (rule.match.test(courseText)) return rule.sectionKey;
  }
  return null;
}

function parse9LevelComments(mdText) {
  const sections = {};
  const h2Regex = /^##\s*[一二三四五六七八九十]+、([^\s（(]+)/gm;
  const matches = [...mdText.matchAll(h2Regex)];
  for (let i = 0; i < matches.length; i++) {
    const title = matches[i][1].trim();
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : mdText.length;
    const block = mdText.slice(start, end);
    const levelComments = {};
    let currentLevel = null;
    for (const line of block.split(/\r?\n/)) {
      const h3 = line.match(/^###\s*(高-[123]|中-[123]|低-[123])/);
      if (h3) {
        currentLevel = h3[1].replace("-", "");
        levelComments[currentLevel] = [];
        continue;
      }
      const item = line.match(/^\d+\.\s+(.+)$/);
      if (item && currentLevel) {
        levelComments[currentLevel].push(item[1].trim());
      }
    }
    if (Object.keys(levelComments).length > 0) {
      sections[title] = levelComments;
    }
  }
  return sections;
}

function parseDailyLifeComments(mdText) {
  const pools = {};
  let currentLevel = null;
  for (const line of mdText.split(/\r?\n/)) {
    const h2 = line.match(/^##\s*(高-[123]|中-[123]|低-[123])/);
    if (h2) {
      currentLevel = h2[1].replace("-", "");
      pools[currentLevel] = [];
      continue;
    }
    const item = line.match(/^\d+\.\s+(.+)$/);
    if (item && currentLevel) {
      pools[currentLevel].push(item[1].trim());
    }
  }
  return pools;
}

function computeScore(level, seat, itemIdx, minScore = 92, maxScore = 96) {
  const order = ["低3", "低2", "低1", "中3", "中2", "中1", "高3", "高2", "高1"];
  const idx = Math.max(0, order.indexOf(level));
  const span = maxScore - minScore; // 預設 4 (92~96)
  const raw = minScore + (idx / 8) * span;
  const base = Math.floor(raw);
  const frac = raw - base;
  const odd = (seat + itemIdx) % 2 === 0;
  const val = frac >= 0.5 && odd ? Math.min(maxScore, base + 1) : base;
  return Math.max(minScore, Math.min(maxScore, val));
}

function buildSeatCommentList(seatLevels, poolMap, maxSeats = 40) {
  const counters = {};
  const result = {};
  for (const [seatStr, lv] of Object.entries(seatLevels)) {
    const seat = Number(seatStr);
    if (!seat || seat > maxSeats) continue;
    const pool = poolMap[lv];
    if (!pool || pool.length === 0) continue;
    const idx = (counters[lv] ?? 0) % pool.length;
    counters[lv] = (counters[lv] ?? 0) + 1;
    const effort = lv.startsWith("高") ? "1" : lv.startsWith("中") ? "2" : "3";
    result[seat] = { lv, effort, comment: pool[idx] };
  }
  return result;
}

async function acquireTaskPage(taskSpaceId) {
  const spaces = await listTaskSpaces();
  const entry = taskSpaceId
    ? spaces.find((s) => s.id === taskSpaceId)
    : spaces.find((s) => (s.recentTabTitles || []).some((t) => t.includes("校務系統")));
  if (!entry) {
    throw new Error("找不到已登入校務系統的 ego lite 分頁，請先開啟並登入校務系統後再執行。");
  }
  const task =
    entry.ownership === "agentDelegatedToUser"
      ? await takeOverTaskSpace(entry.id)
      : entry.ownership === "user"
        ? await claimTaskSpace(entry.id)
        : await useTaskSpace(entry.id);
  const page = task.userPage() ?? task.page("p1");
  return { task, page };
}

export async function prepareJobPayload(jobPath) {
  const job = JSON.parse(await fs.readFile(jobPath, "utf8"));
  const commentsMd = await fs.readFile(path.join(job.gradeFolder, job.commentsFile), "utf8");
  const dailyMd = await fs.readFile(path.join(job.gradeFolder, job.dailyLifeFile), "utf8");
  const commentSections = parse9LevelComments(commentsMd);
  const dailyPools = parseDailyLifeComments(dailyMd);
  return {
    job,
    commentSections,
    dailyMap: buildSeatCommentList(job.seatLevels, dailyPools),
    subjectAliases: SUBJECT_ALIASES.map((r) => ({ source: r.match.source, sectionKey: r.sectionKey })),
    defaultFullTermItems: DEFAULT_FULL_TERM_ITEMS_BY_GRADE,
  };
}

export async function runJob(jobPath) {
  const { job, commentSections } = await prepareJobPayload(jobPath);
  const dailyPools = parseDailyLifeComments(
    await fs.readFile(path.join(job.gradeFolder, job.dailyLifeFile), "utf8")
  );

  const { task, page } = await acquireTaskPage(job.taskSpaceId);
  const report = { className: job.className, dryRun: !!job.dryRun, modules: {} };

  try {
    // 1. 期末評語 + 努力程度
    if (job.modules.includes("comments")) {
      await page.goto("https://school.tc.edu.tw/score/comment");
      const courses = await page.evaluate((targetClass) => {
        const opts = [...document.querySelectorAll("#course_id option")].map((o) => ({
          id: o.value,
          text: o.text.trim(),
        }));
        return targetClass ? opts.filter((o) => o.text.includes(targetClass)) : opts;
      }, job.className);

      const filterSet = Array.isArray(job.subjects) ? job.subjects : null;
      const targetCourses = filterSet
        ? courses.filter((c) => filterSet.some((s) => c.text.includes(s)))
        : courses;

      const commentResults = [];
      for (const c of targetCourses) {
        const sectionKey = resolveSectionKey(c.text);
        if (!sectionKey || !commentSections[sectionKey]) {
          commentResults.push({ course: c.text, skipped: "no matching comment bank" });
          continue;
        }
        const seatMap = buildSeatCommentList(job.seatLevels, commentSections[sectionKey]);
        if (job.dryRun) {
          commentResults.push({ course: c.text, sectionKey, count: Object.keys(seatMap).length, dryRun: true });
          continue;
        }
        await page.selectOption("#course_id", c.id);
        await page.waitForFunction(
          (cid) => document.querySelector("#course_id")?.value === cid && document.querySelectorAll("input[type='text']").length > 0,
          c.id,
          { timeout: 15000 }
        );
        await page.waitForTimeout(300);

        const filled = await page.evaluate((items) => {
          let count = 0;
          for (const tr of document.querySelectorAll("table tr")) {
            const seatCell = [...tr.querySelectorAll("td")].find((td) => /^\d{1,2}$/.test(td.textContent.trim()));
            if (!seatCell) continue;
            const seat = Number(seatCell.textContent.trim());
            const item = items[seat];
            if (!item) continue;
            const sel = tr.querySelector("select");
            const inp = tr.querySelector("input[type='text']");
            if (sel) {
              sel.value = item.effort;
              sel.dispatchEvent(new Event("change", { bubbles: true }));
            }
            if (inp) {
              inp.value = item.comment;
              inp.dispatchEvent(new Event("input", { bubbles: true }));
              inp.dispatchEvent(new Event("change", { bubbles: true }));
            }
            count++;
          }
          return count;
        }, seatMap);

        if (job.autoSaveComments) {
          const receipt = await page.click("#saveBtn");
          if (receipt?.dialog) await page.acceptDialog();
          await page.waitForTimeout(800);
        }
        commentResults.push({ course: c.text, filled, saved: !!job.autoSaveComments });
      }
      report.modules.comments = commentResults;
    }

    // 2. 平時成績（自動偵測階段與項目，用 \r\n 寫入，絕不按匯入）
    if (job.modules.includes("regular_scores")) {
      await page.goto("https://school.tc.edu.tw/score/normal");
      const courses = await page.evaluate((targetClass) => {
        const opts = [...document.querySelectorAll("#course_id option")].map((o) => ({
          id: o.value,
          text: o.text.trim(),
        }));
        return targetClass ? opts.filter((o) => o.text.includes(targetClass)) : opts;
      }, job.className);

      const filterSet = Array.isArray(job.subjects) ? job.subjects : null;
      const targetCourses = filterSet
        ? courses.filter((c) => filterSet.some((s) => c.text.includes(s)))
        : courses;

      const scoreResults = [];
      for (const c of targetCourses) {
        const sectionKey = resolveSectionKey(c.text);
        await page.selectOption("#course_id", c.id);
        await page.waitForFunction(
          (cid) => document.querySelector("#course_id")?.value === cid && document.querySelectorAll("#test_sort option").length > 0,
          c.id,
          { timeout: 15000 }
        );
        await page.waitForTimeout(300);

        const stages = await page.evaluate(() =>
          [...document.querySelectorAll("#test_sort option")].map((o) => o.value)
        );
        const targetStage = stages.includes("255") ? "255" : (job.regularScore?.stageForMulti || "2");

        const itemNames = await page.evaluate(async ({ cid, st, isMulti }) => {
          async function postForm(url, params) {
            const resp = await fetch(url, {
              method: "POST",
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest",
              },
              body: new URLSearchParams(params).toString(),
            });
            return resp.text();
          }
          const html = await postForm("/score/normal/get-score", {
            id: "", course_id: cid, test_sort: isMulti ? "1" : st, show_photo: "0", show_nickname: "0",
          });
          const doc = new DOMParser().parseFromString(html, "text/html");
          return [...doc.querySelectorAll("table th .btn-delete")].map((b) => b.dataset.name).filter(Boolean);
        }, { cid: c.id, st: targetStage, isMulti: targetStage === "2" && stages.includes("1") });

        let finalItemNames = [];
        if (targetStage === "2" && itemNames.length > 0) {
          finalItemNames = itemNames.map((n) => mapStage1ToStage2Item(n, sectionKey));
        } else if (targetStage === "255") {
          finalItemNames = getDefaultFullTermItems(job.className, sectionKey);
        } else {
          finalItemNames = itemNames.length > 0 ? itemNames : ["課堂表現", "平時測驗", "作業習寫"];
        }

        if (job.dryRun) {
          scoreResults.push({ course: c.text, stage: targetStage, items: finalItemNames, dryRun: true });
          continue;
        }

        // 計算每個項目的 CRLF 分數字串
        const seatsCount = await page.evaluate(() => document.querySelectorAll("table tbody tr").length) || Object.keys(job.seatLevels).length;
        const itemPayloads = finalItemNames.map((name, idx) => {
          const arr = [];
          for (let s = 1; s <= seatsCount; s++) {
            const lv = job.seatLevels[String(s)] || "中1";
            arr.push(computeScore(lv, s, idx, job.regularScore?.scoreMin ?? 92, job.regularScore?.scoreMax ?? 96));
          }
          return { name, scoreText: arr.join("\r\n") };
        });

        const execRes = await page.evaluate(async ({ cid, st, payloads }) => {
          async function postForm(url, params) {
            const resp = await fetch(url, {
              method: "POST",
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest",
              },
              body: new URLSearchParams(params).toString(),
            });
            return resp.text();
          }
          function parseMap(html) {
            const doc = new DOMParser().parseFromString(html, "text/html");
            const map = new Map();
            for (const th of doc.querySelectorAll("table th")) {
              const del = th.querySelector(".btn-delete");
              const paste = th.querySelector(".btn-paste");
              if (del?.dataset?.name && paste?.dataset?.id) map.set(del.dataset.name, paste.dataset.id);
            }
            return map;
          }
          let html = await postForm("/score/normal/get-score", { id: "", course_id: cid, test_sort: st, show_photo: "0", show_nickname: "0" });
          let map = parseMap(html);
          let created = 0;
          for (const p of payloads) {
            if (!map.has(p.name)) {
              await postForm("/score/normal/set-normal-param", { test_name: p.name, weighted: "1", id: "", ele_id: "", course_id: cid, test_sort: st });
              created++;
            }
          }
          if (created > 0) {
            html = await postForm("/score/normal/get-score", { id: "", course_id: cid, test_sort: st, show_photo: "0", show_nickname: "0" });
            map = parseMap(html);
          }
          let saved = 0;
          for (const p of payloads) {
            const id = map.get(p.name);
            if (!id) continue;
            const res = await postForm("/score/normal/save-paste-data", { exam_score: p.scoreText, course_id: cid, id });
            if (res.includes("true")) saved++;
          }
          return { created, saved };
        }, { cid: c.id, st: targetStage, payloads: itemPayloads });

        scoreResults.push({ course: c.text, stage: targetStage, items: finalItemNames, ...execRes });
      }
      report.modules.regular_scores = scoreResults;
    }

    // 3. 日常生活表現（保留原有檢核與服務欄位，僅更新 behavior[1]）
    if (job.modules.includes("daily_life")) {
      await page.goto("https://school.tc.edu.tw/score/check-list");
      const seatMap = buildSeatCommentList(job.seatLevels, dailyPools);
      if (job.dryRun) {
        report.modules.daily_life = { count: Object.keys(seatMap).length, dryRun: true };
      } else {
        const dailyRes = await page.evaluate(async ({ targetClass, map }) => {
          const $ = window.jQuery;
          const classOpt = [...document.querySelectorAll("#class_id option")].find((o) => o.text.includes(targetClass));
          if (classOpt && $("#class_id").val() !== classOpt.value) {
            $("#class_id").val(classOpt.value);
          }
          const classId = $("#class_id").val();
          const studHtml = await $.get("/score/check-list/get-student", { class_id: classId });
          $("#student-list").html(studHtml);
          const options = [...document.querySelectorAll("#student_id option")].map((o) => ({
            value: o.value,
            seat: Number(o.textContent.trim().split(/\s+/)[0]),
          }));
          let saved = 0;
          for (const opt of options) {
            if (!opt.value || !map[opt.seat]) continue;
            const res = await $.get("/score/check-list/get-data", { student_id: opt.value, class_id: classId });
            $("#student_id").val(opt.value);
            $(".form-check-input").prop("checked", false);
            if (res.itemData) $.each(res.itemData, (i, v) => $("#item_" + i + "_" + v.score).prop("checked", true));
            $(".mainMemo").val("");
            if (res.mainData) $.each(res.mainData, (i, v) => $("textarea[name='memo[" + i + "]']").val(v.memo));
            $(".behavior-memo").val("");
            if (res.behaviorData) $.each(res.behaviorData, (i, v) => $("textarea[name='behavior[" + i + "]']").val(v.comment || ""));
            $("textarea[name='behavior[1]']").val(map[opt.seat].comment);
            const saveRes = await $.post("/score/check-list/save-data", $("#select_form").serialize());
            if (saveRes?.success) saved++;
          }
          return { total: options.length, saved };
        }, { targetClass: job.className, map: seatMap });
        report.modules.daily_life = dailyRes;
      }
    }

    // 4. 學期輔導記錄：全部複製上學期
    if (job.modules.includes("counseling_copy")) {
      await page.goto("https://school.tc.edu.tw/tutor/tutor-counseling-sign/index");
      if (job.dryRun) {
        report.modules.counseling_copy = { dryRun: true };
      } else {
        const copyRes = await page.evaluate(async () => {
          const semId = document.querySelector("#semester_id")?.value || "51";
          const opts = [...document.querySelectorAll("#student_id option")].map((o) => o.value).filter(Boolean);
          let ok = 0;
          for (const sid of opts) {
            const r = await fetch(`/tutor/tutor-counseling-sign/copy-data?semester_id=${semId}&student_id=${sid}`);
            const j = await r.json();
            if (j?.success) ok++;
          }
          return { total: opts.length, copied: ok };
        });
        report.modules.counseling_copy = copyRes;
      }
    }

    // 5. 個人訪談記錄（依過去事件自動補齊，避免重複）
    if (job.modules.includes("interviews")) {
      await page.goto("https://school.tc.edu.tw/tutor/tutor-counseling-interview/index");
      if (job.dryRun) {
        report.modules.interviews = { dryRun: true };
      } else {
        const ivRes = await page.evaluate(async ({ cfg, seatLevels }) => {
          const $ = window.jQuery;
          const opts = [...document.querySelectorAll("#student_id option")].map((o) => ({
            value: o.value,
            seat: Number(o.textContent.trim().split(/\s+/)[0]),
          })).filter((o) => o.value && o.seat);

          let added = 0;
          for (const opt of opts) {
            const listHtml = await $.get("/tutor/tutor-counseling-interview/list-data", { student_id: opt.value, sortKind: "desc" });
            const doc = new DOMParser().parseFromString(listHtml, "text/html");
            const existing115 = [...doc.querySelectorAll("tr.main-tr")].filter((tr) => tr.textContent.includes("115-1"));
            if (existing115.length >= (cfg.targetCount || 2)) continue;

            const pastRow = [...doc.querySelectorAll("tr.main-tr")].find((tr) => !tr.textContent.includes("115-1"));
            const pastTopic = pastRow?.querySelectorAll("td")?.[3]?.textContent?.trim() || "生活常規";
            const lv = seatLevels[String(opt.seat)] || "中1";
            const usedDates = new Set(existing115.map((tr) => tr.querySelectorAll("td")?.[1]?.textContent?.trim()));
            const days = cfg.schoolDays || ["2026-12-24"];

            for (let k = existing115.length; k < (cfg.targetCount || 2); k++) {
              let pickDate = days[(opt.seat * 5 + k * 7) % days.length];
              if (usedDates.has(pickDate)) pickDate = days[(opt.seat * 5 + k * 7 + 3) % days.length];
              usedDates.add(pickDate);

              const isFollowUp = k === 0 && pastRow;
              const topic = isFollowUp ? `${pastTopic}改善追蹤` : "正向學習與生活關懷";
              const content = isFollowUp
                ? `延續先前「${pastTopic}」之關注事項，本學期觀察學生自我調節與配合度皆有明顯進步，今日個別給予具體肯定並鼓勵持續保持。`
                : `學生本學期（能力分組 ${lv}）於課堂參與及同儕互動表現正向穩定，今日進行個別關懷與鼓勵，協助設定期末目標。`;

              const resp = await fetch("/tutor/tutor-counseling-interview/save-data", {
                method: "POST",
                headers: {
                  "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                  "X-Requested-With": "XMLHttpRequest",
                },
                body: new URLSearchParams({
                  semester_id: cfg.semesterId || "51",
                  date: pickDate,
                  interviewer: cfg.interviewer || "謝敦元",
                  interview_method: cfg.method || "個別訪談",
                  connecter: cfg.connecter || "學生本人",
                  topic,
                  content,
                  student_id: opt.value,
                }).toString(),
              });
              const j = await resp.json();
              if (j?.success) added++;
            }
          }
          return { totalStudents: opts.length, addedRecords: added };
        }, { cfg: job.interview || {}, seatLevels: job.seatLevels });
        report.modules.interviews = ivRes;
      }
    }
  } finally {
    await task.finish({ keep: [] });
  }

  console.log(JSON.stringify(report, null, 2));
  return report;
}
