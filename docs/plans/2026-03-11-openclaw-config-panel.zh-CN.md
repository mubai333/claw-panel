# OpenClaw 配置面板实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**目标：** 构建一个独立的、单用户的 OpenClaw 配置面板，用于供应商接入、模型池管理、全局默认值管理，以及每个 agent 的模型分配。

**架构：** 使用 Next.js App Router 应用，部署在与 OpenClaw 相同的主机上。应用服务端负责维护到 OpenClaw Gateway 的本地 WebSocket 连接，并对外暴露面板语义的 HTTP API，把 OpenClaw 原生配置映射为表单优先的 UI 状态。

**技术栈：** Next.js、React、TypeScript、Tailwind CSS、shadcn/ui、ws、基于 Cookie 的登录会话、pnpm

---

### 任务 1：搭建应用骨架与登录壳层

**文件：**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `postcss.config.mjs`
- Create: `components.json`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/login/page.tsx`
- Create: `src/app/page.tsx`
- Create: `src/middleware.ts`
- Create: `src/lib/auth/session.ts`
- Create: `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/logout/route.ts`
- Create: `.env.example`

**Step 1: 编写失败测试**

- 为以下行为编写测试：
  - 未登录请求会被重定向到 `/login`
  - 正确密码登录成功后会写入 session cookie
  - 错误密码会被拒绝

**Step 2: 运行测试，确认失败**

Run: `pnpm test`
Expected: FAIL，因为鉴权文件和登录路由还不存在

**Step 3: 编写最小实现**

- 搭建 Next.js 应用骨架
- 使用 `PANEL_PASSWORD_HASH` 实现单密码登录
- 使用 `SESSION_SECRET` 实现签名 cookie session
- 用 middleware 保护应用

**Step 4: 再次运行测试，确认通过**

Run: `pnpm test`
Expected: PASS，auth/session 相关测试通过

**Step 5: 提交**

```bash
git add .
git commit -m "feat: scaffold panel app and auth shell"
```

### 任务 2：实现服务端 OpenClaw Gateway 客户端

**文件：**
- Create: `src/lib/openclaw/gateway-client.ts`
- Create: `src/lib/openclaw/types.ts`
- Create: `src/lib/openclaw/config-repository.ts`
- Create: `src/lib/openclaw/provider-catalog.ts`
- Create: `src/lib/openclaw/model-catalog.ts`
- Create: `src/app/api/health/route.ts`
- Test: `src/lib/openclaw/gateway-client.test.ts`
- Test: `src/lib/openclaw/config-repository.test.ts`

**Step 1: 编写失败测试**

- 测试基于 mock WebSocket 的请求/响应流程
- 测试超时行为
- 测试可重连前提下的配置读取
- 测试把原生配置映射成面板领域对象

**Step 2: 运行测试，确认失败**

Run: `pnpm test src/lib/openclaw/gateway-client.test.ts src/lib/openclaw/config-repository.test.ts`
Expected: FAIL，因为 gateway client 和 repository 还不存在

**Step 3: 编写最小实现**

- 用 `OPENCLAW_GATEWAY_URL` 和 `OPENCLAW_GATEWAY_TOKEN` 创建服务端 WebSocket 客户端
- 加入 `config.get` 与配置写入能力
- 实现 provider 与 model catalog 的映射辅助函数
- 暴露基础 `/api/health` 路由

**Step 4: 再次运行测试，确认通过**

Run: `pnpm test src/lib/openclaw/gateway-client.test.ts src/lib/openclaw/config-repository.test.ts`
Expected: PASS

**Step 5: 提交**

```bash
git add .
git commit -m "feat: add server-side openclaw gateway client"
```

### 任务 3：实现 Providers 与 Models API 及页面

**文件：**
- Create: `src/app/providers/page.tsx`
- Create: `src/app/models/page.tsx`
- Create: `src/app/api/providers/route.ts`
- Create: `src/app/api/providers/[providerId]/route.ts`
- Create: `src/app/api/models/route.ts`
- Create: `src/app/api/models/selection/route.ts`
- Create: `src/components/providers/provider-card.tsx`
- Create: `src/components/providers/provider-form.tsx`
- Create: `src/components/models/model-pool-table.tsx`
- Create: `src/components/layout/app-shell.tsx`
- Create: `src/components/nav/sidebar-nav.tsx`
- Test: `src/app/api/providers/route.test.ts`
- Test: `src/app/api/models/route.test.ts`

**Step 1: 编写失败测试**

- 测试内置 provider 列表接口
- 测试 provider 配置保存
- 测试模型池列表接口
- 测试模型启用/停用

**Step 2: 运行测试，确认失败**

Run: `pnpm test src/app/api/providers/route.test.ts src/app/api/models/route.test.ts`
Expected: FAIL，因为相关路由和页面尚未存在

**Step 3: 编写最小实现**

- 搭建包含 `Providers` 与 `Models` 的基础导航壳层
- 实现 provider 列表与保存接口
- 实现模型池列表与选择接口
- 构建纯表单的 provider 卡片
- 基于官方 provider/model 名称构建模型池选择表格

**Step 4: 再次运行测试，确认通过**

Run: `pnpm test src/app/api/providers/route.test.ts src/app/api/models/route.test.ts`
Expected: PASS

**Step 5: 提交**

```bash
git add .
git commit -m "feat: add providers and models management"
```

### 任务 4：实现 Defaults 与 Agent 模型分配

**文件：**
- Create: `src/app/defaults/page.tsx`
- Create: `src/app/agents/page.tsx`
- Create: `src/app/agents/[id]/page.tsx`
- Create: `src/app/api/defaults/route.ts`
- Create: `src/app/api/agents/route.ts`
- Create: `src/app/api/agents/[id]/route.ts`
- Create: `src/components/defaults/defaults-form.tsx`
- Create: `src/components/agents/agent-list.tsx`
- Create: `src/components/agents/agent-form.tsx`
- Test: `src/app/api/defaults/route.test.ts`
- Test: `src/app/api/agents/[id]/route.test.ts`

**Step 1: 编写失败测试**

- 测试保存全局默认主模型与 fallback 模型
- 测试带生效模型信息的 agent 列表
- 测试保存 agent 级别模型覆盖
- 测试移除 agent 覆盖并恢复继承

**Step 2: 运行测试，确认失败**

Run: `pnpm test src/app/api/defaults/route.test.ts src/app/api/agents/[id]/route.test.ts`
Expected: FAIL，因为 defaults 与 agent 路由尚未存在

**Step 3: 编写最小实现**

- 基于共享模型池构建 defaults 页面
- 构建 agent 列表页
- 构建单个 agent 编辑页
- 实现带继承语义的保存逻辑
- 同时展示配置值与生效值

**Step 4: 再次运行测试，确认通过**

Run: `pnpm test src/app/api/defaults/route.test.ts src/app/api/agents/[id]/route.test.ts`
Expected: PASS

**Step 5: 提交**

```bash
git add .
git commit -m "feat: add defaults and per-agent model assignment"
```

### 任务 5：补充校验、打磨细节并完善部署支持

**文件：**
- Create: `Dockerfile`
- Create: `.gitignore`
- Create: `README.md`
- Create: `src/lib/validation/provider.ts`
- Create: `src/lib/validation/model.ts`
- Create: `src/lib/validation/agent.ts`
- Test: `src/lib/validation/provider.test.ts`
- Test: `src/lib/validation/model.test.ts`
- Test: `src/lib/validation/agent.test.ts`

**Step 1: 编写失败测试**

- 测试非法 provider 请求体
- 测试非法模型选择
- 测试非法 agent 模型覆盖请求体

**Step 2: 运行测试，确认失败**

Run: `pnpm test src/lib/validation/provider.test.ts src/lib/validation/model.test.ts src/lib/validation/agent.test.ts`
Expected: FAIL，因为校验模块还不存在

**Step 3: 编写最小实现**

- 加入请求体校验
- 添加用户可见的错误提示
- 加入 Docker 部署支持
- 编写本地运行、Tailscale 部署和所需环境变量说明

**Step 4: 再次运行测试，确认通过**

Run: `pnpm test`
Expected: PASS

**Step 5: 提交**

```bash
git add .
git commit -m "feat: finalize validation and deployment docs"
```

## 验证清单

在宣布完成前，执行以下命令：

```bash
pnpm install
pnpm test
pnpm lint
pnpm build
```

Expected:

- tests pass
- lint passes
- production build succeeds

## 说明

- 保持 UI 为表单优先，不要在 v1 加入原始 JSON 编辑
- OpenClaw Gateway token 必须始终只存在于服务端
- 产品聚焦配置工作流，不要扩展成运行控制台
- 页面中展示全部内置 provider 目录，但只对 v1 支持范围提供完整可编辑能力
- UI 优先使用官方 provider / model 名称，而不是 alias
