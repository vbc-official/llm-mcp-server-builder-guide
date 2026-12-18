#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="181"
SKILL_SLUG="llm-mcp-server-builder-guide"
REPO_URL="https://github.com/vbc-official/llm-mcp-server-builder-guide.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Target Capabilities" "Operations to expose as Tools, data URIs as Resources, and workflows as Prompts."
  printf '  - %s: %s\n' "Transport Mode" "Local `stdio` subprocess or remote Streamable HTTP / SSE with authentication."
  printf '  - %s: %s\n' "Security Boundary" "Allowed directories, API scopes, rate limits, and credential injection mechanism."
  printf '  - %s: %s\n' "Runtime Language" "TypeScript (`@modelcontextprotocol/sdk`) or Python (`mcp` / FastMCP)."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] MCP server implementation (TypeScript or Python) with clean transport handling."
  printf '%s\n' "2. [ ] Strict Zod/Pydantic input schemas and `isError` error mapping."
  printf '%s\n' "3. [ ] Least-privilege path/API/auth boundary enforcement."
  printf '%s\n' "4. [ ] Automated JSON-RPC / MCP Inspector verification report and client config README."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
