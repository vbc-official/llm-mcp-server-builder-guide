<#
.SYNOPSIS
PowerShell runner for standalone skill repository llm-mcp-server-builder-guide.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/llm-mcp-server-builder-guide'
)

$ErrorActionPreference = 'Stop'
$SkillId = '181'
$SkillSlug = 'llm-mcp-server-builder-guide'
$RepoUrl = 'https://github.com/vbc-official/llm-mcp-server-builder-guide.git'

$RequiredInputs = @(
    @{ Field = 'Target Capabilities'; Detail = 'Operations to expose as Tools, data URIs as Resources, and workflows as Prompts.' },
    @{ Field = 'Transport Mode'; Detail = 'Local `stdio` subprocess or remote Streamable HTTP / SSE with authentication.' },
    @{ Field = 'Security Boundary'; Detail = 'Allowed directories, API scopes, rate limits, and credential injection mechanism.' },
    @{ Field = 'Runtime Language'; Detail = 'TypeScript (`@modelcontextprotocol/sdk`) or Python (`mcp` / FastMCP).' }
)
$Checklist = @(
    'MCP server implementation (TypeScript or Python) with clean transport handling.',
    'Strict Zod/Pydantic input schemas and `isError` error mapping.',
    'Least-privilege path/API/auth boundary enforcement.',
    'Automated JSON-RPC / MCP Inspector verification report and client config README.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Building Model Context Protocol (MCP) Servers and Tool Contracts'
            Category = 'AI, LLM & Agent Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
