# OpenClaw Panel Framework Design

**Date:** 2026-03-11

**Status:** Approved

**Supersedes for product direction:** the earlier over-detailed config-panel-only draft. This document is the current high-level direction.

## Goal

Build a standalone OpenClaw management panel that extracts the most useful user-facing parts of the existing Control UI, reorganizes them around user tasks instead of low-level system areas, and fills gaps that Control UI does not handle well, such as:

- creating agents
- model setup and model assignment
- skill editing and binding
- more usable agent file management

This is intentionally a high-level framework document, not a field-by-field product spec.

## Product Direction

This product is not:

- a 1:1 clone of OpenClaw Control UI
- a runtime-heavy Studio replacement
- a pure model-config tool

This product is:

- a reorganized OpenClaw management console
- optimized for common user workflows
- broader than model management, but simpler than the full Control UI

## Deployment Assumptions

- standalone Web app
- deployed on the same VPS or PC as OpenClaw
- single user
- remote access through Tailscale

## Design Principle

The new panel should be organized by **user task domains**, not by OpenClaw's internal technical boundaries.

Examples:

- "I want to manage agents"
- "I want to configure models"
- "I want to install or change skills"
- "I want to connect channels"
- "I want to manage automations"

This is the main architectural difference from Control UI.

## High-Level Structure

### Primary navigation

- `Dashboard`
- `Agents`
- `Models`
- `Skills`
- `Channels`
- `Automation`
- `Settings`

### Global shell

Primary navigation must live in a product-wide shell, not inside the local sidebar
of a single domain page.

The global shell should consistently contain:

- product identity
- primary navigation
- current connection / mode status
- user entry point or panel settings entry

This means:

- `Agents` and `Models` are peer top-level destinations
- primary navigation must not be embedded inside the `Agents` sidebar
- the same primary shell should remain visible across every top-level module

### Secondary / section structure

- `Agents`
  - `Agent List`
  - `Create Agent`
  - `Agent Templates` (optional later)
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

### Tertiary / object detail structure

Object-detail navigation should only appear once the user is inside a concrete
object.

- `Agent Detail`
  - `Overview`
  - `Config`
  - `Files`
  - `Skills`
  - `Automation`

`Overview / Config / Files` should not compete with the top-level navigation.
They belong only to a specific agent detail context.

### Page hierarchy rules

To keep the UI understandable, these rules should be explicit:

1. Primary navigation switches between product task domains such as `Agents`
   and `Models`
2. Secondary navigation switches work areas inside the selected domain
3. Tertiary navigation is reserved for detail views of a concrete object
4. One layer must not absorb responsibilities from the other layers

A correct example:

- `Agents` is primary
- `Agent List` is secondary
- `Main Assistant > Files` is tertiary

An incorrect example:

- one `Agents` sidebar containing primary navigation, the agent list, and the
  current agent detail tabs at the same time

## Framework Diagram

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

## Navigation Decisions

### Why the current implementation feels messy

The UI becomes confusing when the `Agents` sidebar tries to do all of these at
once:

- hold the global primary navigation
- act as the agent list and local section navigation
- imply current object context

That blurs the distinction between:

- switching modules
- switching agents
- switching tabs within a specific agent

So the framework should first be split into:

- a global app shell
- an `Agents` section shell
- an `Agent Detail` shell

`Models` should follow the same pattern:

- a global app shell
- a `Models` section shell
- the selected models work area

### Why these are primary navigation items

| Module | Reason |
| --- | --- |
| `Dashboard` | Unified high-level entry point |
| `Agents` | Core object management center |
| `Models` | Important missing capability in current Control UI workflows |
| `Skills` | User-facing library and agent capability management |
| `Channels` | Important setup and connectivity domain |
| `Automation` | Clear user-facing workflow area |
| `Settings` | Global defaults and system-level configuration |

### Why these are not primary navigation items

| Module | Reason |
| --- | --- |
| `Files` | Agent-scoped, not global; belongs under `Agent Detail` |
| `Advanced` | Technical fallback area, not a primary user task |

## Functional Domain Summary

### Dashboard

Purpose:

- high-level summary
- most important entry points
- lightweight operational overview

### Agents

Purpose:

- create agents
- manage per-agent configuration
- access agent-specific files
- assign models to agents
- bind skills to agents
- attach automations to agents

This should be the main object-centered workflow in the product.

### Models

Purpose:

- configure model providers
- build the shared model pool
- define default model policy
- support per-agent model assignment from a global perspective

### Skills

Purpose:

- manage skill library
- install and enable skills
- edit necessary skill configuration
- bind skills to agents

### Channels

Purpose:

- show channel status
- support channel setup
- show account and connection information

### Automation

Purpose:

- manage cron / automation jobs globally
- create and edit jobs
- review run history

### Settings

Purpose:

- global defaults
- common system settings
- panel settings
- access to advanced technical tools

## Relationship To Existing Control UI

The new panel reuses the functional pool of the existing Control UI, but changes the information architecture.

### Existing Control UI capability pool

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

### Reorganized in the new panel

- user-facing, high-frequency workflows move to top-level navigation
- agent-scoped functionality moves under `Agent Detail`
- technical and low-frequency functions move into `Settings > Advanced`

## What This Document Does Not Define

This document intentionally does not define:

- exact page fields
- exact API routes
- config mapping details
- detailed implementation sequencing
- final visual design

Those should be defined after this framework is accepted.

## Next Design Step

Once this framework is accepted, the next step should be:

1. define the page tree for each primary navigation area
2. define the rough content blocks for each page
3. identify which capabilities come from existing Control UI and which are new

Only after that should the work move into detailed form design and implementation planning.
