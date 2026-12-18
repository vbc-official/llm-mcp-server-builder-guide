import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
