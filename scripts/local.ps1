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
  throw 'Select Node 24.19+ (24.x) with nvm before running this script.'
}
$env:ASTRO_TELEMETRY_DISABLED = '1'
Push-Location -LiteralPath $projectRoot
try {
  if ($Action -eq 'test') {
    $testFiles = Get-ChildItem -LiteralPath 'tests' -Filter '*.test.ts' | ForEach-Object { $_.FullName }
    & $nodeExecutable --test @testFiles
  } elseif ($Action -eq 'verify') {
    & $nodeExecutable scripts/verify.mjs
  } elseif ($Action -eq 'dev') {
    & $nodeExecutable node_modules/astro/astro.js dev --host 127.0.0.1
  } else {
    & $nodeExecutable node_modules/astro/astro.js $Action
  }
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
