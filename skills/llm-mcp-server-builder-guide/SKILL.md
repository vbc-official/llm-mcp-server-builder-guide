---
name: llm-mcp-server-builder-guide
description: >-
  Use when: Exposing internal APIs, databases, or developer tools to MCP-compatible AI clients (IDEs, desktop assistants, or custom agent runtimes). Architects and implements Model Context Protocol (MCP) servers exposing typed tools, read-only resources, and reusable prompt templates with strict input validation, auth boundaries, and transport safety. Produces: MCP server implementation (TypeScript or Python) with clean transport handling. | Kích hoạt khi cần: Xây dựng máy chủ Model Context Protocol (MCP) và hợp đồng Tool - Thiết kế và triển khai MCP server cung cấp tool có kiểu dữ liệu rõ ràng, resource chỉ đọc và prompt mẫu với kiểm tra đầu vào chặt chẽ, phân quyền và an toàn truyền tải..
---

# Building Model Context Protocol (MCP) Servers and Tool Contracts (Xây dựng máy chủ Model Context Protocol (MCP) và hợp đồng Tool)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-mcp-server-builder-guide`
> **VI Summary:** Thiết kế và triển khai MCP server cung cấp tool có kiểu dữ liệu rõ ràng, resource chỉ đọc và prompt mẫu với kiểm tra đầu vào chặt chẽ, phân quyền và an toàn truyền tải.

## 1. When to Use / Khi nào kích hoạt
- Exposing internal APIs, databases, or developer tools to MCP-compatible AI clients (IDEs, desktop assistants, or custom agent runtimes).
- Standardizing fragmented tool integrations behind a single versioned MCP server.
- Auditing an existing MCP server for stdout corruption, path traversal, or overly broad permissions.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Respect MCP transport boundaries: for `stdio` servers, reserve `stdout` strictly for JSON-RPC frames and write all logs to `stderr`.
- Distinguish MCP primitives properly: Tools for actions/queries with side effects or compute, Resources for addressable read-only data, and Prompts for user-invoked templates.
- Validate all inputs with strict schemas (Zod/Pydantic) and enforce least-privilege scoping on filesystem, network, and DB access.
- Design tool outputs to be concise, structured, and agent-friendly rather than dumping raw multi-megabyte payloads.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Target Capabilities** | Operations to expose as Tools, data URIs as Resources, and workflows as Prompts. |
| **Transport Mode** | Local `stdio` subprocess or remote Streamable HTTP / SSE with authentication. |
| **Security Boundary** | Allowed directories, API scopes, rate limits, and credential injection mechanism. |
| **Runtime Language** | TypeScript (`@modelcontextprotocol/sdk`) or Python (`mcp` / FastMCP). |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Model Primitives (Tools vs. Resources vs. Prompts)
  - Map executable operations (search, create ticket, run query) to MCP Tools with clear verb-noun names.
  - Map static or URI-addressed read-only artifacts (schemas, config files, logs) to MCP Resources and reusable workflows to Prompts.

### Step 2: Define Strict Input and Output Schemas
  - Validate every tool argument using Zod or Pydantic with explicit bounds (min/max lengths, regex patterns, enums).
  - Return both human-readable text content and structured JSON (or `isError: true` with actionable guidance on failure).

### Step 3: Harden Transport and Logging
  - Route all application logs, debug traces, and dependency warnings to `stderr` (never `console.log` or `print` to `stdout` in `stdio` mode).
  - For remote HTTP transports, enforce origin checks, bearer/OAuth token validation, and per-client rate limiting.

### Step 4: Enforce Least-Privilege Sandboxing
  - Resolve and canonicalize file paths against an explicit allowlist root to block `../` path traversal.
  - Redact secrets, tokens, and PII from tool responses and error messages before returning to the MCP client.

### Step 5: Test with MCP Inspector and Automated Harness
  - Verify capability negotiation, tool listing, schema validation, and error handling using the MCP Inspector or automated JSON-RPC tests.
  - Document exact client configuration snippets (`command`, `args`, `env`) with zero hardcoded secrets.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Stdio Purity Rule: Zero non-JSON-RPC bytes may be written to `stdout` in a `stdio` MCP server; a single stray `console.log` breaks the client parser.
- Tool Naming Convention: Use `snake_case` verb-noun names (for example, `search_issues`, `get_customer_orders`) and include read-only/destructive annotations where supported.
- Payload Size Guard: Cap single tool responses (for example, <= 25 KB or paginated cursors) so one call cannot overflow the client's context window.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Writing debug logs or startup banners to `stdout`, corrupting the JSON-RPC stream over `stdio`.
- [!] Accepting arbitrary file paths or SQL strings from the LLM without canonical allowlist checks or read-only enforcement.
- [!] Exposing low-level CRUD wrappers with 30+ parameters instead of task-oriented tools aligned with how agents reason.

### Verification Checklist
- [ ] MCP server implementation (TypeScript or Python) with clean transport handling.
- [ ] Strict Zod/Pydantic input schemas and `isError` error mapping.
- [ ] Least-privilege path/API/auth boundary enforcement.
- [ ] Automated JSON-RPC / MCP Inspector verification report and client config README.
