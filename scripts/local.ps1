param(
  [ValidateSet('dev', 'check', 'test', 'build', 'verify')]
  [string]$Action = 'dev'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$bundledNode = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
$activeNode = Get-Command node -ErrorAction SilentlyContinue
$nodeExecutable = $null
if ($activeNode) {
  $null = & $activeNode.Source --version 2>$null
  if ($LASTEXITCODE -eq 0) { $nodeExecutable = $activeNode.Source }
}
if (-not $nodeExecutable -and (Test-Path -LiteralPath $bundledNode)) {
  $nodeExecutable = $bundledNode
}
if (-not $nodeExecutable) {
  throw 'Select a Node 22.18+ version with nvm before running this script.'
}
$env:ASTRO_TELEMETRY_DISABLED = '1'
Push-Location -LiteralPath $projectRoot
try {
  if ($Action -eq 'test') {
    & $nodeExecutable --test tests/signal.test.ts
  } elseif ($Action -eq 'verify') {
    & $nodeExecutable node_modules/astro/astro.js check
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $nodeExecutable --test tests/signal.test.ts
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $nodeExecutable node_modules/astro/astro.js build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & $nodeExecutable scripts/verify-build.mjs
  } elseif ($Action -eq 'dev') {
    & $nodeExecutable node_modules/astro/astro.js dev --host 127.0.0.1
  } else {
    & $nodeExecutable node_modules/astro/astro.js $Action
  }
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
