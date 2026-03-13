# OpenClaw 面板框架设计文档

**日期：** 2026-03-11

**状态：** 已确认

**当前产品方向以本文为准：** 本文替代前面那版过于细化、且过度收缩到“仅配置面板”的产品方向。

## 目标

构建一个独立的 OpenClaw 管理面板，从现有 Control UI 中提取普通用户真正常用的部分，并按“用户任务”而不是“底层技术模块”重新组织，同时补上 Control UI 不好做或做不到的部分，例如：

- 创建 agent
- 模型配置与模型分配
- skill 修改与绑定
- 更友好的 agent 文件管理

这是一份高层框架设计文档，不是字段级产品规格说明。

## 产品方向

这个产品不是：

- OpenClaw Control UI 的 1:1 克隆
- 一个偏运行态的 Studio 替代品
- 一个只做模型配置的工具

这个产品是：

- 一个重新组织过的 OpenClaw 管理台
- 面向普通用户高频任务优化
- 比“模型配置器”更完整，但比完整 Control UI 更简单

## 部署前提

- 独立 Web App
- 与 OpenClaw 部署在同一台 VPS 或 PC
- 单用户
- 通过 Tailscale 远程访问

## 设计原则

新面板应该按照 **用户任务域** 来组织，而不是按照 OpenClaw 的底层技术边界来组织。

用户任务域的例子：

- “我要管理 agent”
- “我要配置模型”
- “我要安装或修改 skill”
- “我要接入渠道”
- “我要管理自动化”

这是它与现有 Control UI 最大的结构差异。

## 高层结构

### 一级导航

- `Dashboard`
- `Agents`
- `Models`
- `Skills`
- `Channels`
- `Automation`
- `Settings`

### 一级框架壳子

一级导航必须是整个产品共享的全局框架，而不是某个域页面里的局部组件。

全局壳子应当固定承载：

- 产品标识
- 一级导航
- 当前连接状态 / 模式
- 用户入口或面板设置入口

这意味着：

- `Agents` 和 `Models` 是并列一级入口
- 一级导航不能嵌在 `Agents` 的 sidebar 里
- 进入任意一级模块后，一级导航都应保持位置与样式一致

### 二级 / 域内结构

- `Agents`
  - `Agent List`
  - `Create Agent`
  - `Agent Templates`（后续可选）
  - `Agent Detail`

- `Models`
  - `Provider Setup`
  - `Model Pool`
  - `Default Policy`
  - `Assignment View`

- `Skills`
  - `Skill Library`
  - `Installed / Enabled`
  - `Bindings`

- `Channels`
  - `Channel Status`
  - `Channel Setup`
  - `Accounts`

- `Automation`
  - `Job List`
  - `Create / Edit`
  - `Run History`

- `Settings`
  - `Global Defaults`
  - `Common Settings`
  - `Panel Settings`
  - `Advanced`
    - `Sessions`
    - `Nodes / Devices`
    - `Debug`
    - `Logs`
    - `Raw Config`

### 三级 / 对象详情结构

只有进入某个具体对象后，才出现对象详情级导航。

- `Agent Detail`
  - `Overview`
  - `Config`
  - `Files`
  - `Skills`
  - `Automation`

这里的 `Overview / Config / Files` 不应该和一级导航并排竞争，它们只属于某个 agent 详情页。

### 页面层级规则

为避免界面混乱，必须遵守以下规则：

1. 一级导航负责切换产品主任务域，例如 `Agents`、`Models`
2. 二级导航负责切换该任务域内部的工作区
3. 三级导航只用于具体对象详情页，例如某个 agent 的 tabs
4. 任意一层都不能混入更高层或更低层的职责

一个典型例子：

- `Agents` 是一级
- `Agent List` 是二级
- `Main Assistant > Files` 是三级

而不是：

- 在 `Agents` sidebar 里同时放一级导航、agent 列表和 agent 详情 tabs

## 框架图

```mermaid
flowchart TB
    A["OpenClaw Panel"] --> B["Dashboard"]
    A --> C["Agents"]
    A --> D["Models"]
    A --> E["Skills"]
    A --> F["Channels"]
    A --> G["Automation"]
    A --> H["Settings"]

    C --> C1["Agent List"]
    C --> C2["Create Agent"]
    C --> C3["Agent Detail"]
    C3 --> C31["Overview"]
    C3 --> C32["Config"]
    C3 --> C33["Files"]
    C3 --> C34["Skills"]
    C3 --> C35["Automation"]

    D --> D1["Provider Setup"]
    D --> D2["Model Pool"]
    D --> D3["Default Model Policy"]
    D --> D4["Assign Models To Agents"]

    E --> E1["Skill Library"]
    E --> E2["Install / Enable"]
    E --> E3["Skill Config"]
    E --> E4["Bind To Agent"]

    F --> F1["Channel Status"]
    F --> F2["Channel Setup"]
    F --> F3["Account / Connection Info"]

    G --> G1["Automation List"]
    G --> G2["Create / Edit Job"]
    G --> G3["Run History"]

    H --> H1["Global Defaults"]
    H --> H2["Common Settings"]
    H --> H3["Panel Settings"]
    H --> H4["Advanced"]

    H4 --> I1["Sessions"]
    H4 --> I2["Nodes / Devices"]
    H4 --> I3["Debug"]
    H4 --> I4["Logs"]
    H4 --> I5["Raw Config"]
```

## 导航判断

### 为什么当前实现会显得混乱

如果把 `Agents` 域 sidebar 同时承担下面三件事，界面就会混层：

- 全局一级导航
- agent 列表这样的二级导航
- 当前 agent 的局部上下文

这样用户会分不清自己是在切换“模块”，还是在切换“某个 agent”，还是在切换“某个 agent 的 tab”。

所以框架上应该先拆成：

- 全局 App Shell
- `Agents` Section Shell
- `Agent Detail` Shell

`Models` 也一样：

- 全局 App Shell
- `Models` Section Shell
- 具体功能页内容

### 为什么这些适合作为一级导航

| 模块 | 原因 |
| --- | --- |
| `Dashboard` | 统一首页和总入口 |
| `Agents` | 产品最核心的对象管理中心 |
| `Models` | 这是当前 Control UI 工作流中的明显缺口 |
| `Skills` | 用户可感知的能力库和 agent 能力管理中心 |
| `Channels` | 用户关注的接入与连接能力域 |
| `Automation` | 独立、清晰的任务域 |
| `Settings` | 承接全局默认值与系统配置 |

### 为什么这些不适合作为一级导航

| 模块 | 原因 |
| --- | --- |
| `Files` | 它是 agent 作用域，不是全局作用域；应放在 `Agent Detail` 下 |
| `Advanced` | 它是技术兜底区，不是用户主任务 |

## 功能域说明

### Dashboard

职责：

- 提供全局摘要
- 放置高频快捷入口
- 承载轻量级总览信息

### Agents

职责：

- 创建 agent
- 管理单个 agent 的核心配置
- 访问 agent 相关文件
- 给 agent 分配模型
- 给 agent 绑定 skill
- 给 agent 关联自动化

这是整个产品最核心的对象中心。

### Models

职责：

- 配置模型 provider
- 建立共享模型池
- 定义默认模型策略
- 从全局视角支持 agent 模型分配

### Skills

职责：

- 管理 skill 库
- 安装与启停 skill
- 编辑必要的 skill 配置
- 将 skill 绑定到 agent

### Channels

职责：

- 展示渠道状态
- 完成渠道基础配置
- 展示账户与连接信息

### Automation

职责：

- 全局管理 cron / 自动化任务
- 创建和编辑任务
- 查看运行记录

### Settings

职责：

- 管理全局默认配置
- 管理常用系统设置
- 管理面板自身设置
- 提供高级技术能力入口

## 与现有 Control UI 的关系

新面板复用了 Control UI 的功能池，但重组了信息架构。

### 当前 Control UI 的功能池

- overview
- chat
- channels
- instances
- sessions
- usage
- cron
- agents
- skills
- nodes
- config
- debug
- logs

### 在新面板中的重组方式

- 用户高频、用户可理解的功能放到一级导航
- agent 作用域功能收进 `Agent Detail`
- 技术性、低频功能下沉到 `Settings > Advanced`

## 本文刻意不定义的内容

这份文档刻意不定义以下内容：

- 具体页面字段
- 具体 API 路由
- 配置映射细节
- 详细实施顺序
- 最终视觉设计

这些应在框架确认之后再继续细化。

## 下一步设计建议

当这版框架确认后，下一步应当是：

1. 为每个一级导航定义页面树
2. 为每个页面定义粗粒度内容区块
3. 标出哪些能力来自现有 Control UI，哪些是新增补齐

在这之后，再进入具体表单设计和实现规划。
