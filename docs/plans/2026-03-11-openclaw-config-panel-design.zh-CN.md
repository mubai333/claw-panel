# OpenClaw Panel 设计文档

**日期：** 2026-03-11

**状态：** 已确认

## 目标

构建一个独立的 OpenClaw Web 应用，聚焦“配置管理”，而不是运行态操作。这个面板应当让用户可以方便地：

- 配置内置模型供应商
- 管理共享模型池
- 管理全局默认模型配置
- 给不同 agent 分配模型

该面板面向单用户使用，部署在与 OpenClaw 相同的 VPS 或 PC 上，并支持从多个设备远程访问。

## 产品定位

这是一个 OpenClaw 配置面板，不是完整控制台。

它明确 **不** 以替代 OpenClaw 自带的完整 Control UI 为目标，也 **不** 打算复现 OpenClaw Studio 那种偏运行态、偏 workflow 的复杂交互。

### v1 包含范围

- 单用户登录
- OpenClaw 内置模型供应商的配置
- 模型池管理
- 全局默认模型配置
- 每个 agent 的模型分配
- 对本机 OpenClaw Gateway 的基础连通性检查

### v1 不包含范围

- 聊天 UI
- 运行态 transcript 查看
- agent 活动时间线
- 审批中心
- SSE / 事件流推送
- 日志 / 调试控制台
- skills / nodes / channels 管理
- 全量原始 JSON 配置编辑
- 自定义 provider schema 编辑
- OAuth 型 provider 的复杂接入流程

## 部署模型

面板与 OpenClaw 部署在同一台主机上。

### 网络拓扑

```text
Browser
  -> Tailscale HTTPS
Panel Web App
  -> ws://127.0.0.1:18789
OpenClaw Gateway
```

### 访问方式

- OpenClaw Gateway 保持仅本机访问
- 远程只暴露 Panel
- 使用 Tailscale 提供远程访问
- 不要求用户购买或绑定自定义域名

## 架构

推荐采用轻量级 control-plane sidecar 架构。

### 分层

1. `UI Layer`
   - Next.js App Router 页面与表单组件
   - 只负责配置相关交互

2. `Panel API Layer`
   - Next.js Route Handlers
   - 暴露面板语义的 API，而不是直接暴露 OpenClaw 底层 RPC 语义

3. `Gateway Client Layer`
   - 服务端 WebSocket 客户端
   - 连接本机 OpenClaw Gateway
   - 负责鉴权、请求响应、超时、重连

4. `Mapping Layer`
   - 把 OpenClaw 原生配置映射为面板表单状态
   - 把表单提交映射回合法的 OpenClaw 配置

### 核心约束

- 浏览器绝不能直接连接 OpenClaw Gateway
- 浏览器绝不能拿到 OpenClaw Gateway token
- v1 只使用普通 HTTP API
- v1 不需要 SSE
- v1 不需要数据库

## 技术栈

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- `ws` 作为服务端 Gateway 客户端
- 基于安全 Cookie 的 session 登录

## 鉴权

该应用是单用户应用。

### 推荐鉴权方式

- 独立登录页，只输入一个密码
- 密码哈希保存在服务端环境变量或服务端配置中
- 登录成功后签发 `httpOnly`、`secure`、`sameSite=lax` 的 session cookie
- 使用 middleware 保护页面和 API

### 必需环境变量

- `PANEL_PASSWORD_HASH`
- `SESSION_SECRET`
- `OPENCLAW_GATEWAY_URL`
- `OPENCLAW_GATEWAY_TOKEN`

## 信息架构

### `/login`

- 单密码登录表单

### `/providers`

用途：配置模型供应商。

每个 provider 以卡片形式展示，并具有以下状态：

- 未配置
- 已配置
- 配置不完整
- 即将支持

页面应该展示 OpenClaw 内置 provider 全目录，但 v1 只对适合“纯表单配置”的 provider 提供完整支持。

#### v1 完整支持

- `openai`
- `anthropic`
- `google`
- `openrouter`
- `mistral`
- `huggingface`
- `moonshot`
- `zai`
- `venice`
- `qianfan`
- `nvidia`

#### v1 可选高级支持

- `ollama`
- `vllm`
- `vercel-ai-gateway`
- `cloudflare-ai-gateway`
- `bedrock`

#### v1 仅展示 / coming soon

- `openai-codex`
- `github-copilot`
- `google-antigravity`
- `google-gemini-cli`
- `qwen-portal`
- `opencode`
- `kilocode`
- `synthetic`
- `litellm`
- `minimax`
- `xiaomi`
- `glm`

#### Provider 表单字段

- 启用 / 配置状态
- API Key
- Base URL
- 在必要时展示 provider 专属高级字段
- 测试连接
- 保存

UI 中不要暴露 `models.providers.*` 这类底层配置术语。

### `/models`

用途：定义共享模型池。

用户应当可以：

- 选择一个已配置 provider
- 浏览或搜索官方模型名称
- 将模型加入或移出共享模型池
- 可选地对候选模型排序，以决定主模型 / fallback 顺序

UI 尽量使用官方模型名称。

v1 不支持 alias 管理，也不鼓励手填 model id。

### `/defaults`

用途：配置全局默认模型行为。

v1 字段：

- 默认主模型
- 默认 fallback 模型
- 如果后续确有需要，再补少量全局能力默认值

所有模型选择都必须来自共享模型池。

### `/agents`

用途：列出 agent，并编辑每个 agent 的模型分配。

列表页：

- agent 名称
- 实际生效模型
- 当前是继承默认值还是有独立覆盖

详情页：

- 使用全局默认值开关
- 主模型选择器
- fallback 模型选择器
- 保存
- 重置为默认

详情页必须同时展示：

- 配置值
- 生效值

这样用户才能清楚理解继承关系。

## 配置映射

这个面板是“表单优先”，但底层仍然写入 OpenClaw 原生配置。

### Providers

主要配置目标：

- `models.providers.<providerId>`

v1 支持映射的字段：

- `apiKey`
- `baseUrl`
- 必要时的 provider 专属高级字段

### Models

主要配置目标：

- `agents.defaults.models`
- 在必要时写 `models.providers.<providerId>.models`

这两者的内部差异不应暴露给用户。

用户在 UI 上只感知为：从官方模型列表中选择哪些模型进入面板管理的共享模型池。

### Defaults

主要配置目标：

- `agents.defaults.model.primary`
- `agents.defaults.model.fallbacks`

### Agents

主要配置目标：

- `agents.list[].model`

如果某个 agent 使用全局默认值，面板应移除该 agent 的 `model` override，而不是新增一个自定义的 inherit 字段。

## 保存策略

所有写操作都建议统一采用以下流程：

1. 从 Gateway 读取当前配置
2. 映射为面板领域对象
3. 应用经过校验的表单变更
4. 再映射回 OpenClaw 原生配置
5. 通过 Gateway 配置写接口保存

前端不应直接传原始 JSON patch 或原始配置路径。

## UX 原则

- 表单优先，不是 JSON 优先
- 使用官方 provider 和官方模型名称
- 继承关系必须可见
- 页面数量少、信息密度高
- v1 不尝试覆盖 OpenClaw 所有配置项

## 与现有项目的关系

### OpenClaw 自带 UI

OpenClaw 自带 UI 范围很广，覆盖 chat、sessions、usage、cron、config、logs、debug、nodes、agent tooling 等多个面向，不适合当前这个配置面板的定位。

### OpenClaw Studio

OpenClaw Studio 的产品边界比内置 UI 更聚焦，但它仍然明显偏运行态，且内部复杂度高于当前所需。

本项目刻意把范围收窄为“只做配置工作流”。

## 成功标准

如果 v1 能做到以下几点，就算成功：

- 用户可以通过 Tailscale 在远程打开面板
- 用户可以在不接触 JSON 的情况下配置支持的 model provider
- 用户可以定义共享模型池
- 用户可以设置全局默认模型
- 用户可以给不同 agent 分配不同模型
- 完成这些操作时，不需要再打开 OpenClaw 的完整复杂控制台
