[CmdletBinding()]
param([switch]$Build)
$ErrorActionPreference = 'Stop'
$frontendRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$envFile = Join-Path $PSScriptRoot '.env'
if (!(Test-Path -LiteralPath $envFile)) {
    throw 'Falta deploy/local/.env con las variables del backend. No publiques ese archivo.'
}
$composeArgs = @('compose', '--env-file', $envFile, '-p', 'conlact-local',
    '-f', (Join-Path $frontendRoot 'deploy/debian/compose.yaml'),
    '-f', (Join-Path $PSScriptRoot 'override.yaml'))
function Invoke-LocalDocker {
    param([string[]]$DockerArguments)
    # Docker writes normal build progress to stderr. Windows PowerShell can
    # turn it into NativeCommandError when output is redirected; use the real
    # exit code to distinguish progress from failures.
    $previousPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & docker @DockerArguments 2>&1 | ForEach-Object { Write-Host ([string]$_) }
        $commandExitCode = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previousPreference
    }
    if ($commandExitCode -ne 0) { throw "Docker termino con codigo $commandExitCode. Revisa la salida anterior." }
}
Invoke-LocalDocker ($composeArgs + @('config', '--quiet'))
if ($Build) {
    Invoke-LocalDocker ($composeArgs + @('build'))
}
Invoke-LocalDocker ($composeArgs + @('up', '-d', '--wait', '--wait-timeout', '300'))
Invoke-LocalDocker ($composeArgs + @('ps'))
Write-Host 'CONLAC-T local: http://localhost:3079'
