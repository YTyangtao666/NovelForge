# NovelForge 架构修复计划：分卷系统 + 记忆适配 + 功能闭环

> **For Hermes:** 用 execute_code + 直接 tool call 逐步执行，不用 delegate_task。

**目标:** 修复三个断裂点，让整个AI写小说流水线形成可用闭环

**架构:**
```
灵感 → 大纲(Phase1策划案) → [自动建空章节+分卷归属]
  → 章纲卡片(传分卷上下文) → 正文生成(传分卷上下文+SSE流式)
  → 文风档案(注入prompt) → 后处理(摘要+记忆提取)
```

---

## Task 1: 修复 global-memory.ts — 适配v2数据格式 [P0]

**问题:** 读 worldSetting.power_system 用旧v1格式(.name/.levels array of strings)，
但DB存的是v2格式 { overview: string, levels: [{level,name,desc}] }
读 mainPlot 用旧v1字段(.premise/.core_conflict)，但DB是v2 { blurb, logline, plot_walkthrough, volumes }

**文件:** `src/lib/ai/memory/global-memory.ts`

**改法:** 完全重写 getGlobalMemory，适配v2格式：

```typescript
// worldSetting v2 格式:
// { background, geography: { overview, locations: [{name,desc,significance}] },
//   power_system: { overview, levels: [{level,name,desc}] },
//   factions: [{name,type,desc,responsibility,relation_to_mc}],
//   rules, special_systems: [{name,desc}] }

// mainPlot v2 格式:
// { blurb, logline, plot_walkthrough, characters: {...}, volumes: [...], key_items: [...] }
```

**验证:** `curl` 调正文生成API，检查server日志中 `[context]` 输出包含力量体系

---

## Task 2: 创建 getVolumeContext 工具函数 [P0]

**问题:** 章纲卡片和正文生成都不知道当前章节属于哪一卷、这卷讲什么

**文件:** 新建 `src/lib/ai/memory/volume-context.ts`

**功能:** 给定 novelId + chapterNum，返回该章节所属卷的完整上下文：
- 卷号、卷名
- 卷剧情梗概 (plot_summary)
- 关键事件 (key_events)
- 卷高潮 (climax)
- 下一卷钩子 (volume_hook)

**逻辑:**
1. 读取 novel.mainPlot.volumes
2. 读取 chapter.outline.volumeNum (空章节创建时写入的)
3. 如果没有 volumeNum，根据章节号推算所属卷
4. 返回该卷数据

---

## Task 3: 章纲卡片加入分卷上下文 [P0]

**文件:** `src/lib/ai/agents/outline-agent.ts` — generateChapterBriefCards 函数

**改法:** 在prompt里加入当前卷的信息：

```
【当前分卷信息】
卷号：第X卷
卷名：XXX
本卷剧情：XXX
关键事件：XXX1、XXX2、XXX3
本卷高潮：XXX

【本章定位】
这是本卷的第Y章（共Z章），请确保本章推进本卷剧情...
```

同时加入前一章摘要（渐进式披露）：从 chapter_summaries 表读前一章的 briefSummary。

---

## Task 4: 正文生成加入分卷上下文 [P0]

**文件:** `src/lib/ai/memory/context-assembler.ts`

**改法:** 在 assembleContext 中调用 getVolumeContext，结果加入 toPrompt()：

```typescript
import { getVolumeContext } from './volume-context'

// 在 assembleContext 函数中：
const volumeContext = await getVolumeContext(novelId, chapterNum)

// 在 toPrompt() 中加入：
if (volumeContext) parts.push(volumeContext)
```

---

## Task 5: 大纲生成后正确写入章节的分卷归属 [P0]

**文件:** `src/lib/ai/agents/outline-agent.ts` — Phase2空章节创建逻辑

**当前问题:** 所有章节 volumeNum = 1（硬编码）

**改法:** 根据分卷的 chapters 范围正确分配 volumeNum：

```typescript
// 对每个章节，找它属于哪个卷
let volNum = 1
for (const v of setting.volumes) {
  const m = v.chapters?.match(/(\d+)\s*[-~]\s*(\d+)/)
  if (m && i >= parseInt(m[1]) && i <= parseInt(m[2])) {
    volNum = v.volumeNum
    break
  }
}
```

---

## Task 6: 前端章节侧栏按分卷分组 [P1]

**文件:** `src/app/novels/[id]/editor/[num]/workspace.tsx`

**改法:** 从 allChapters 数据中提取 volumeNum（需要page.tsx传入），按卷分组显示：

```
▼ 第一卷 雪中投资 (第1-15章)
  01  乱葬岗上...
  02  青石城内...
▼ 第二卷 末日降临 (第16-30章)
  16  位面解锁...
```

需要 page.tsx 在 select 中加入 outline 字段以获取 volumeNum。

---

## Task 7: 文风档案接入正文生成 [P1]

**文件:** `src/app/api/novels/[id]/chapters/[num]/generate/route.ts`

**改法:**
1. 读取 novel.styleProfileId
2. 如果有，查 style_profiles 表获取 instruction
3. 调用 applyStylePrompt() 合并到 systemPrompt
4. 传入 assembleContext 或直接在 generate route 里用

---

## Task 8: 后处理前端入口 [P1]

**文件:** `workspace.tsx` 审查面板

**改法:** 正文生成完后，"审查"面板加一个"运行后处理"按钮：
- 调 POST /api/novels/[id]/post-write
- 生成章节摘要、提取记忆、更新状态
- 显示成功/失败

---

## 执行顺序

```
Task 1 (global-memory v2适配)
  ↓
Task 2 (getVolumeContext 工具)
  ↓
Task 3 (章纲卡片分卷上下文)  ← 依赖 Task 2
  ↓
Task 4 (正文生成分卷上下文)  ← 依赖 Task 2
  ↓
Task 5 (章节分卷归属)       ← 独立
  ↓
Task 6 (前端分卷侧栏)       ← 依赖 Task 5
  ↓
Task 7 (文风接入正文)       ← 独立
  ↓
Task 8 (后处理入口)         ← 独立
```

Task 1-5 是 P0（核心闭环），Task 6-8 是 P1（体验完善）。
