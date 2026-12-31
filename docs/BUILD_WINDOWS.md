# Build the Windows demo from source

Use Unity 6000.5.4f1 with Windows Standalone support and Godot 4.6.3 stable with its matching Windows Desktop export templates. No extra asset packages are required.

From this project root:
```powershell
$unity = "C:\Program Files\Unity\Hub\Editor\6000.5.4f1\Editor\Unity.exe"
$godot = "C:\path\to\Godot_v4.6.3-stable_win64.exe"
New-Item -ItemType Directory -Force builds\Godot | Out-Null
& $unity -batchmode -nographics -quit -projectPath "$PWD\clients\unity" -executeMethod ToolkitBuild.Windows -logFile "$PWD\unity-build.log"
& $godot --headless --path "$PWD\clients\godot" --editor --import
& $godot --headless --path "$PWD\clients\godot" --export-release "Windows Desktop" "$PWD\builds\Godot\BetterFLYGodot.exe"
npm.cmd run qa:interop
```
Adjust executable paths for your installation. Unity's build method generates and saves Assets/Scenes/ToolkitDemo.unity and writes builds/Unity/BetterFLYUnity.exe. Do not copy editor caches. Check Unity's build report and verify both actual players before sharing any release. Godot's bundled runtime notices are in third_party/godot. Source-only checkout intentionally has no vendor binaries.
