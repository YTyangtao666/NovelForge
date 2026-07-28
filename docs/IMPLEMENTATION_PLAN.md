# NovelForge Implementation Plan

> **For Hermes:** 逐步执行此计划，每个Phase完成后验证再进入下一Phase。

**Goal:** 从零构建一个SaaS级AI网文创作平台，支持五层记忆、场景级生成、双Agent对抗写作。

**Architecture:** Next.js 15全栈 + Prisma + PostgreSQL(pgvector) + rundaocloud(kimi-k2.6) + Vercel AI SDK

**Tech Stack:** Next.js 15 / TypeScript / Tailwind CSS / TipTap / Zustand / Prisma 6 / pgvector / Redis / motion

---

## 当前状态

已完成:
- [x] Next.js项目脚手架 (~/Desktop/novelforge)
- [x] Docker (PostgreSQL+pgvector:5434 / Redis:6390)
- [x] Prisma schema (13张表) + migration已应用
- [x] LLM客户端 (src/lib/ai/llm-client.ts — rundaocloud kimi-k2.6)
- [x] TypeScript类型定义 (src/lib/types/index.ts)
- [x] Design tokens CSS (OKLCH色板 + 字体 + 间距)
- [x] Landing页面 + 灵感工坊页面(占位)
- [x] .env配置

---

## Phase 1: 用户认证 + 基础CRUD（核心地基）

### Task 1.1: NextAuth配置
- 文件: src/lib/auth/config.ts
- 用credentials provider (用户名+密码)
- bcrypt加密密码
- PrismaAdapter对接

### Task 1.2: 注册/登录页面
- 文件: src/app/(auth)/login/page.tsx, register/page.tsx
- 极简表单，Hallmark风格（无框输入框+金色焦点环）
- 注册成功自动登录跳转

### Task 1.3: Novel CRUD API
- 文件: src/app/api/novels/route.ts (GET列表/POST创建)
- 文件: src/app/api/novels/[id]/route.ts (GET详情/PUT更新/DELETE删除)
- 用户隔离: 只能看自己的小说

### Task 1.4: 小说列表页面
- 文件: src/app/(dashboard)/novels/page.tsx
- 卡片网格布局（不是三列等宽，用Bento变体）
- 空状态设计（灵感种子卡片）

### Task 1.5: 小说详情页面
- 文件: src/app/(dashboard)/novels/[id]/page.tsx
- 显示: 封面/标题/状态/进度/章节列表
- 导航到编辑器/大纲/人物/伏笔等子页面

**验证:** 注册→登录→创建小说→列表显示→点击进入详情

---

## Phase 2: 五层记忆系统 + 上下文组装引擎（核心管线）

### Task 2.1: 第一层全局记忆 Provider
- 文件: src/lib/ai/memory/global-memory.ts
- 加载: 小说世界观+主线+卷大纲+人物静态DNA
- 输出: 约2000 token的结构化文本块

### Task 2.2: 第二层章纲记忆 Provider
- 文件: src/lib/ai/memory/chapter-brief.ts
- 加载: 当前章纲+下一章预览+伏笔指令
- 输出: 约1000 token

### Task 2.3: 第三层近期精确记忆 Provider
- 文件: src/lib/ai/memory/recent-window.ts
- 加载: N-1章完整原文 + N-2章完整原文 + N-3~N-5章详细摘要
- 输出: 约8500 token

### Task 2.4: 第四层中期回顾记忆 Provider
- 文件: src/lib/ai/memory/mid-review.ts
- 加载: N-6~N-20章中等摘要（每章150字）
- 输出: 约1800 token

### Task 2.5: 第五层远期记忆 Provider
- 文件: src/lib/ai/memory/remote-recall.ts
- 加载: 第1~N-21章极简摘要的向量检索召回
- 使用pgvector的cosine距离检索
- 输出: 约1500 token

### Task 2.6: 扩展层确定性加载
- 文件: src/lib/ai/memory/extensions.ts
- 加载: 角色动态状态卡+伏笔详细记录+文风指纹+叙事记忆

### Task 2.7: 上下文组装引擎
- 文件: src/lib/ai/memory/context-assembler.ts
- 汇总以上所有层 → 按优先级组装最终prompt
- Token预算管理: 超限时按优先级裁剪

**验证:** 写一个测试API，手动创建3章数据，调用ContextAssembler，打印组装后的完整prompt，检查token数

---

## Phase 3: 创作管线（灵感→大纲→章纲→正文）

### Task 3.1: 灵感Agent
- 文件: src/lib/ai/agents/inspiration-agent.ts
- 灵感工坊页面: src/app/(dashboard)/inspiration/page.tsx
- POST /api/inspiration/structure — 结构化碎片灵感
- POST /api/inspiration/directions — 生成3个发展方向卡片

### Task 3.2: 大纲Agent
- 文件: src/lib/ai/agents/outline-agent.ts
- POST /api/novels/[id]/outline/generate — 生成大纲（含黄金三章+爽点标注）
- 大纲编辑器: src/app/(dashboard)/novels/[id]/outline/page.tsx
- Prompt: 参考 NovelForge-Supplement.md 的2.3大纲生成Prompt

### Task 3.3: 章纲3卡片预测引擎
- 文件: src/lib/ai/agents/brief-predictor.ts
- POST /api/novels/[id]/chapters/[num]/brief-cards — 生成3张章纲卡片
- 章纲选择器UI: src/components/brief-cards/BriefCardSelector.tsx
- 章纲选择页面: src/app/(dashboard)/novels/[id]/brief/[chap]/page.tsx

### Task 3.4: 正文生成（场景级+SSE流式）
- 文件: src/lib/ai/agents/scene-generator.ts
- POST /api/novels/[id]/chapters/[num]/generate — SSE流式生成
- 场景拆分 → 逐场景生成 → 每场景审查
- Prompt: 参考 NovelForge-Supplement.md 的2.1正文生成Prompt

### Task 3.5: 正文编辑器
- 文件: src/app/(dashboard)/novels/[id]/editor/[chap]/page.tsx
- 三栏布局: 章节树 | TipTap编辑器 | AI面板
- SSE流式实时显示（打字机效果）
- 字数统计（CountUp动画）

**验证:** 创建小说→灵感→世界观→大纲→章纲选择→生成第1章正文→流式显示

---

## Phase 4: 双Agent对抗 + 去AI味

### Task 4.1: 审查Agent
- 文件: src/lib/ai/agents/reviewer-agent.ts
- 5维度审查: 一致性/叙事/人物/文风/爽感
- Prompt: 参考 NovelForge-Supplement.md 的2.4审查Prompt
- 审查结果存入review_records表

### Task 4.2: 去AI味Agent
- 文件: src/lib/ai/agents/anti-ai-agent.ts
- 6道关卡检测: 高频套话/结构AI特征/情感/对话/描写/文风偏离
- Prompt含完整50+条禁止词表
- 结果存入review_records

### Task 4.3: 写作Agent重写流程
- 文件: src/lib/ai/agents/writer-agent.ts
- 整合: 生成初稿 → 审查 → 去AI味 → 重写（最多3轮）
- 智能早停: 第2轮后分数>85则停止
- 审查面板UI: src/components/review-panel/ReviewPanel.tsx

**验证:** 生成一章正文后自动审查→有审查报告→AI味检测→不通过自动重写→最终通过

---

## Phase 5: 写作后处理引擎

### Task 5.1: 章节摘要生成
- 文件: src/lib/post-write/summary-generator.ts
- 每章写完后生成300字详细摘要
- 压缩管线: N-6时生成中等摘要, N-21时生成极简摘要
- Embedding向量化（用BGE-M3或kimi的embedding）

### Task 5.2: 叙事记忆提取
- 文件: src/lib/post-write/narrative-extractor.ts
- 提取大纲未体现的隐形细节（6个类别）
- 存入narrative_memories表

### Task 5.3: 角色状态更新
- 文件: src/lib/post-write/character-updater.ts
- 更新位置/情绪/身体/知识/目标/冲突/物品
- 追加成长时间线和关系历史

### Task 5.4: 伏笔更新
- 文件: src/lib/post-write/foreshadowing-tracker.ts
- 更新伏笔状态和progress_log
- 实时超期检查

### Task 5.5: 后处理编排器
- 文件: src/lib/post-write/orchestrator.ts
- 10步串联: 质量→保存→摘要→记忆→角色→伏笔→超期→审查存档

**验证:** 写完一章后检查DB: chapter_summaries有摘要, narrative_memories有记忆, characters状态已更新

---

## Phase 6: 文风指纹 + 人物卡片 + 伏笔系统UI

### Task 6.1: 文风分析
- 文件: src/lib/ai/style/style-analyzer.ts
- 导入参考文本→多维度分析→生成指纹
- POST /api/style-profiles/analyze
- 文风档案管理页面

### Task 6.2: 人物卡片管理
- 文件: src/app/(dashboard)/novels/[id]/characters/page.tsx
- 人物卡片列表+详情编辑
- AI生成人物卡片功能

### Task 6.3: 伏笔管理
- 文件: src/app/(dashboard)/novels/[id]/foreshadowing/page.tsx
- 伏笔列表+状态可视化
- AI建议伏笔功能

---

## Phase 7: 前端设计系统落地（Hallmark + React Bits + 游戏化反馈）

### Task 7.1: React Bits组件集成
- SpotlightCard / DecryptedText / ShinyText / StarBorder
- 文件: src/components/effects/

### Task 7.2: 章节树进度组件
- 关卡节点样式（金色实心/脉冲/灰色空心）
- 进度线连接

### Task 7.3: 游戏化反馈动效
- CountUp数字滚动
- 场景级生成进度（场景状态圆点）
- 章节确认封印动画
- 全书进度条

### Task 7.4: Landing页最终设计
- Workbench宏结构
- SpotlightCard产品预览

---

## Phase 8: 全书优化 + SaaS化

### Task 8.1: 全书优化系统
- AI全书诊断
- 优化工单生成
- diff对比

### Task 8.2: 用户配额 + 用量统计
### Task 8.3: Docker部署
### Task 8.4: GitHub仓库

---

## 执行规则

1. 每个Phase完成后必须端到端验证
2. Phase 1-3是MVP闭环，优先完成
3. Phase 4-5是质量系统，MVP之后
4. Phase 6-8是体验和SaaS化，最后做
5. 每个Task完成后commit
