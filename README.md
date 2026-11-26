# 香港藝文活動通 · EventPulse HK

即時康文署文化節目指南 — 音樂、展覽、戲劇、舞蹈、戲曲、電影、親子與工作坊，一個週末就可以出發。

A production-ready Next.js 15 guide to **live** Leisure and Cultural Services Department (LCSD) cultural
programmes across Hong Kong's 18 districts: an editorial "programme wall", a weekend calendar, and a
venue map with real coordinates — bilingual, with `.ics` export and saved favourites.

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-000?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/tests-35%20unit%20%C2%B7%2054%20e2e-059669)](#verification)
[![License: MIT](https://img.shields.io/badge/license-MIT-1a1a1a)](LICENSE)

![EventPulse HK — 節目牆 desktop view](docs/desktop.png)

## 目錄 · Contents

- [功能 Features](#功能-features)
- [資料來源 Data](#資料來源-data)
- [設計 Design](#設計-design)
- [技術 Tech](#技術-tech)
- [開發 Getting started](#開發-getting-started)
- [指令 Scripts](#指令-scripts)
- [專案結構 Structure](#專案結構-structure)
- [Verification](#verification)
- [授權 License](#授權-license)

## 功能 Features

**三種睇法 · Three views**

| 節目牆 Wall | 週末日曆 Calendar | 場地地圖 Map |
| --- | --- | --- |
| 1 / 2 / 3 欄自適應卡片，日期、類別、免費標籤、票價、場地一眼睇清 | 星期五至日三欄 + 未來十四日，按開場時間排序，長期展覽另設「展出中」分組 | Leaflet 地圖，場地圓點顯示節目數，密集地區自動聚合，點擊即睇該場地全部節目 |
| ![Wall](docs/tablet.png) | ![Calendar](docs/calendar.png) | ![Map](docs/map.png) |

- **即時康文署資料** — 伺服器每次請求抓取 LCSD `events.xml` / `venues.xml` 並解析，5 分鐘記憶體快取、手動「重新擷取」，全部時間以香港時區（`Asia/Hong_Kong`）計算，避免 UTC hydration 不一致。
- **存檔後備** — LCSD 連不上時自動改用 `data/` 內真實快照，介面清楚標示「即時連線 / 存檔資料」與更新時間（HKT）。
- **搜尋與篩選** — 關鍵字（節目／主辦／場地／地區）、今個週末、免費入場、收藏、12 個類別、地區（港島／九龍／新界）及 18 區分區。
- **節目詳情抽屜** — 中英標題、主辦、日期場次、票價、年齡限制、查詢電話、場地地址與 Google Maps／OpenStreetMap 連結、節目網頁／URBTIX 連結、備註。
- **收藏 + .ics 匯出** — 收藏存於 `localStorage`；每個節目可下載 RFC 5545 合規 `.ics`（多場次以 `RDATE` 表達，75 octet 行折疊）。
- **雙語切換** — 繁中（預設）／English，狀態會寫入網址，可直接分享篩選後嘅連結。
- **響應式** — 1440×900、980×1400（Chrome 桌面模式）與 390×844 均無橫向溢出、無重疊、下拉選單有實際選項。

![Event detail drawer](docs/detail.png)

## 資料來源 Data

| 來源 | 用途 |
| --- | --- |
| [康文署「文化節目」開放數據](https://www.lcsd.gov.hk/datagovhk/event/events.xml) | 節目、日期、票價、場地、主辦、描述（約 1,000+ 個節目，每日更新） |
| [康文署場地資料](https://www.lcsd.gov.hk/datagovhk/event/venues.xml) | 場地名稱及部分官方座標 |
| [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) | 補齊 LCSD 未提供的場地座標、地址與十八區分區（一次性建檔，結果已提交於 `data/venue-meta.json`） |

- 類別依康文署資料字典的 `cat1` / `cat2` 標準編碼對應（例如 `inc4sc1` = 音樂、`inc4sc2` = 中國戲曲、`inc7sc1` = 圖書館兒童閱讀活動），並歸納成 12 個篩選類別。
- 日期文字由 `lib/dates.ts` 解析：`19/12/2026 (六) 19:30`、`18-20/12/2026`、`1/12/2026-15/12/2026`、`2026年7月13日至12月14日 (逢星期一)`、`07/2026-12/2026 (Every Wed)` 等格式，覆蓋快照中 **99.8%** 節目；逢星期節目會展開成實際日期。
- 155 個場地全部有分區，其中 141 個有精確座標（14 個「XX區內場地」代表區內多個場地，不在地圖上放置假座標）。
- 「XX區內場地」與場地分區資料存於 `data/venue-meta.json`；重建方式見 `scripts/build-venue-meta.mjs`。

> 資料版權屬康樂及文化事務署所有；地圖圖資 © OpenStreetMap contributors。

## 設計 Design

「Art Gallery」編輯雜誌風格：暖白紙色 `#FAF8F5`、炭黑 `#1A1A1A`、免費節目用翡翠綠 `#059669`，襯線大標題配細字距 uppercase 小標，髮絲線分隔，每個類別有專屬色。

| Token | Value |
| --- | --- |
| Paper / Ink | `#FAF8F5` / `#1A1A1A` |
| Free (emerald) | `#059669` / deep `#047857` / pale `#E7F4EE` |
| Hairline | `#E6DFD4` |
| Type | Serif display（Songti／Noto Serif TC／Georgia）+ system sans |

![English interface](docs/en.png)

## 技術 Tech

- **Next.js 15.5**（App Router、`dynamic = "force-dynamic"` SSR + Route Handler）· **React 19** · **TypeScript 5.7**（strict）
- **Tailwind CSS 3.4** 設計系統 · **Leaflet 1.9** 地圖（無需 API key，OSM 圖磚 + 灰度濾鏡 + 自訂聚合標記）
- **fast-xml-parser 5** 解析 LCSD XML · 零 runtime UI 依賴
- **Vitest** 單元測試 · **Playwright** 端對端測試
- `npm audit`：**0 vulnerabilities**

## 開發 Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

Production：

```bash
npm run build
npm run start
```

環境需求：Node.js 20.19+ / 22.13+（開發時使用 Node 22.11 亦可執行測試與建置）。

## 指令 Scripts

| 指令 | 作用 |
| --- | --- |
| `npm run dev` | 開發伺服器 |
| `npm run build` | Production build |
| `npm run start` | 啟動 production 伺服器 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint（next/core-web-vitals + typescript） |
| `npm test` | Vitest：日期解析、週末判斷、篩選、XML 解析、`.ics` 產生 |
| `npm run e2e` | Playwright：三種視窗、篩選、三種檢視、詳情、收藏、ICS 下載、語言、更新 |
| `npm run snapshot` | 重新抓取 LCSD XML 到 `data/`（存檔後備） |
| `node scripts/build-venue-meta.mjs` | 重建場地座標／地址／分區（Nominatim，已快取） |

E2E 需要 Playwright 瀏覽器：`npm i -D playwright && npx playwright install chromium`。
可用 `E2E_BASE` 指向已啟動的伺服器、`SHOT_DIR` 指定截圖位置（預設 `docs/`）。

## 專案結構 Structure

```
app/
  page.tsx            伺服器端抓取 + 初始 URL 狀態
  api/events/route.ts  JSON API（?refresh=1 強制重抓）
  layout.tsx  globals.css  icon.svg
components/
  EventPulseApp.tsx   狀態協調、網址同步、收藏、更新
  Header Hero FilterBar EventWall EventCard
  WeekendCalendar    MapView   VenueMap
  EventDetail        Footer    Badges  Icons
lib/
  lcsd.ts       抓取、解析、快取、快照後備
  dates.ts      LCSD 日期文字 → 場次；香港時區工具
  categories.ts 類別編碼 → 12 個類別、18 區
  filters.ts    純函數篩選／排序／統計
  ics.ts        RFC 5545 匯出
  venues.ts     場地合併（同一場地不同場館）
  i18n.ts  display.ts  download.ts  useFavourites.ts  types.ts
data/
  events.xml venues.xml        真實 LCSD 快照（後備）
  snapshot-meta.json           快照擷取時間
  venue-meta.json              155 個場地座標／地址／分區
scripts/
  build-snapshot.mjs  build-venue-meta.mjs  e2e.mjs
lib/__tests__/                 35 個單元測試
```

## Verification

執行於 2026-11-26（香港時間）：

| 檢查 | 結果 |
| --- | --- |
| `tsc --noEmit` | ✅ 無錯誤 |
| `eslint .` | ✅ 0 errors / 0 warnings |
| `vitest run` | ✅ **35 tests**（XML 解析、99.8% 日期覆蓋、週末判斷、篩選、ICS 折疊／跳脫） |
| `next build` | ✅ 編譯成功，首頁 19.5 kB / 123 kB First Load JS |
| `npm audit` | ✅ **0 vulnerabilities** |
| Playwright E2E | ✅ **54/54**：1440×900、980×1400、390×844；0 console error、0 page error、0 failed request、0 橫向溢出；三種檢視、篩選、詳情、收藏（重新載入後保留）、`.ics` 下載、語言切換、即時更新、深層連結 |
| 乾淨 re-clone build | ✅ `git clone` → `npm ci` → `npm run build` 成功 |

截圖：`docs/desktop.png`、`docs/mobile.png`、`docs/calendar.png`、`docs/map.png`、`docs/detail.png`、`docs/tablet.png`。

## 授權 License

[MIT](LICENSE) © 2026 Jacky

節目資料 © 康樂及文化事務署（Leisure and Cultural Services Department, HKSAR）。
地圖圖資 © OpenStreetMap contributors（ODbL）。
