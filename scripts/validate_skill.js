#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "181",
  "slug": "llm-mcp-server-builder-guide",
  "title": "Building Model Context Protocol (MCP) Servers and Tool Contracts",
  "description": "Architects and implements Model Context Protocol (MCP) servers exposing typed tools, read-only resources, and reusable prompt templates with strict input validation, auth boundaries, and transport safety.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Target Capabilities",
      "detail": "Operations to expose as Tools, data URIs as Resources, and workflows as Prompts."
    },
    {
      "field": "Transport Mode",
      "detail": "Local `stdio` subprocess or remote Streamable HTTP / SSE with authentication."
    },
    {
      "field": "Security Boundary",
      "detail": "Allowed directories, API scopes, rate limits, and credential injection mechanism."
    },
    {
      "field": "Runtime Language",
      "detail": "TypeScript (`@modelcontextprotocol/sdk`) or Python (`mcp` / FastMCP)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Model Primitives (Tools vs. Resources vs. Prompts)",
      "actions": [
        "Map executable operations (search, create ticket, run query) to MCP Tools with clear verb-noun names.",
        "Map static or URI-addressed read-only artifacts (schemas, config files, logs) to MCP Resources and reusable workflows to Prompts."
      ]
    },
    {
      "stepTitle": "Define Strict Input and Output Schemas",
      "actions": [
        "Validate every tool argument using Zod or Pydantic with explicit bounds (min/max lengths, regex patterns, enums).",
        "Return both human-readable text content and structured JSON (or `isError: true` with actionable guidance on failure)."
      ]
    },
    {
      "stepTitle": "Harden Transport and Logging",
      "actions": [
        "Route all application logs, debug traces, and dependency warnings to `stderr` (never `console.log` or `print` to `stdout` in `stdio` mode).",
        "For remote HTTP transports, enforce origin checks, bearer/OAuth token validation, and per-client rate limiting."
      ]
    },
    {
      "stepTitle": "Enforce Least-Privilege Sandboxing",
      "actions": [
        "Resolve and canonicalize file paths against an explicit allowlist root to block `../` path traversal.",
        "Redact secrets, tokens, and PII from tool responses and error messages before returning to the MCP client."
      ]
    },
    {
      "stepTitle": "Test with MCP Inspector and Automated Harness",
      "actions": [
        "Verify capability negotiation, tool listing, schema validation, and error handling using the MCP Inspector or automated JSON-RPC tests.",
        "Document exact client configuration snippets (`command`, `args`, `env`) with zero hardcoded secrets."
      ]
    }
  ],
  "rules": [
    "Stdio Purity Rule: Zero non-JSON-RPC bytes may be written to `stdout` in a `stdio` MCP server; a single stray `console.log` breaks the client parser.",
    "Tool Naming Convention: Use `snake_case` verb-noun names (for example, `search_issues`, `get_customer_orders`) and include read-only/destructive annotations where supported.",
    "Payload Size Guard: Cap single tool responses (for example, <= 25 KB or paginated cursors) so one call cannot overflow the client's context window."
  ],
  "pitfalls": [
    "Writing debug logs or startup banners to `stdout`, corrupting the JSON-RPC stream over `stdio`.",
    "Accepting arbitrary file paths or SQL strings from the LLM without canonical allowlist checks or read-only enforcement.",
    "Exposing low-level CRUD wrappers with 30+ parameters instead of task-oriented tools aligned with how agents reason."
  ],
  "checklist": [
    "MCP server implementation (TypeScript or Python) with clean transport handling.",
    "Strict Zod/Pydantic input schemas and `isError` error mapping.",
    "Least-privilege path/API/auth boundary enforcement.",
    "Automated JSON-RPC / MCP Inspector verification report and client config README."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
