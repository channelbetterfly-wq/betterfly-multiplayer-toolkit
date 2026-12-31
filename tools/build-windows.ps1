param(
  [Parameter(Mandatory=$true)][string]$UnityExe,
  [Parameter(Mandatory=$true)][string]$GodotExe
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$unity = (Resolve-Path -LiteralPath $UnityExe).Path
$godot = (Resolve-Path -LiteralPath $GodotExe).Path
$builds = Join-Path $root 'builds'
$oldRoot = $env:BFT_BUILD_ROOT
Push-Location $root
try {
  $env:BFT_BUILD_ROOT = $builds
  New-Item -ItemType Directory -Force (Join-Path $builds 'Godot'), (Join-Path $root 'qa') | Out-Null
  $uargs = "-batchmode -nographics -quit -projectPath `"$root\clients\unity`" -executeMethod ToolkitBuild.Windows -logFile `"$root\qa\unity-build.log`""
  $p = Start-Process -FilePath $unity -ArgumentList $uargs -WindowStyle Hidden -PassThru -Wait
  if ($p.ExitCode -ne 0) { throw "Unity build failed: $($p.ExitCode)" }
  if (!(Test-Path -LiteralPath "$builds\Unity\BetterFLYUnity.exe")) { throw "Unity executable missing" }
  & $godot --headless --path "$root\clients\godot" --editor --import
  if ($LASTEXITCODE -ne 0) { throw "Godot import failed" }
  & $godot --headless --path "$root\clients\godot" --export-release "Windows Desktop" "$builds\Godot\BetterFLYGodot.exe"
  if ($LASTEXITCODE -ne 0) { throw "Godot export failed" }
  if (!(Test-Path -LiteralPath "$builds\Godot\BetterFLYGodot.exe")) { throw "Godot executable missing" }
  Write-Output "Both Windows native players built. Run npm run qa:interop or npm run demo."
} finally {
  $env:BFT_BUILD_ROOT = $oldRoot
  Pop-Location
}
