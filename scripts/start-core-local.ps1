param([switch]$Check)
$ErrorActionPreference = 'Stop'
$dir = Join-Path $PSScriptRoot '..\.localtools\core-agent'
$bin = Join-Path $dir 'runtime\ollama.exe'
$models = Join-Path $dir 'models'
if (!(Test-Path -LiteralPath $bin -PathType Leaf) -or !(Test-Path -LiteralPath $models -PathType Container)) {
    throw 'Portable Ollama and the local test model are absent. Select your own local Ollama installation in Studio.'
}
if ($Check) {
    Write-Output 'Portable runtime and model directory found.'
    exit 0
}
if (Get-NetTCPConnection -LocalPort 11434 -State Listen -ErrorAction SilentlyContinue) {
    throw 'Port 11434 is in use. Select the existing local provider or close it first.'
}
$env:HOME = $dir
$env:USERPROFILE = $dir
$env:OLLAMA_MODELS = $models
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_NO_CLOUD = '1'
$env:OLLAMA_DEBUG = 'false'
$env:OLLAMA_CONTEXT_LENGTH = '2048'
$env:OLLAMA_NUM_PARALLEL = '1'
Write-Output 'Local only. In Ask choose Find local models, then core-qa. Press Ctrl+C here to stop.'
& $bin serve
