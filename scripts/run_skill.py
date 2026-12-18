#!/usr/bin/env python3
"""Python runner and input validator for llm-mcp-server-builder-guide."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def export_markdown_report(payload: Dict[str, Any], out_path: Path) -> None:
    """Write a complete Markdown audit and checklist report to disk."""
    validation = validate_payload(payload)
    sections = [
        render_runbook(payload),
        "",
        "## Readiness Assessment",
        f"- Ready: {validation['ready']}",
        f"- Readiness Score: {validation['readinessPercent']}%",
        f"- Missing Fields: {', '.join(validation['missingFields']) or 'None'}",
        "",
        "## Key Rules & Guardrails",
    ]
    for rule in SKILL_SPEC["rules"]:
        sections.append(f"- {rule}")
    sections.append("")
    sections.append("## Common Pitfalls")
    for pitfall in SKILL_SPEC["pitfalls"]:
        sections.append(f"- {pitfall}")
    out_path.write_text("\n".join(sections) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
