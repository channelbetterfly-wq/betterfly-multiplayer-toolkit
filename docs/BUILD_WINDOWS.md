# Build the Windows demo from source

Use Unity 6000.5.4f1 with Windows Standalone support, and Godot 4.6.3 stable with its matching Windows Desktop export templates. No extra asset packages are required. The source does not include vendor binaries or vendor accounts.

From this project root:
```powershell
$unity = "C:\Program Files\Unity\Hub\Editor\6000.5.4f1\Editor\Unity.exe"
$godot = "C:\path\to\Godot_v4.6.3-stable_win64.exe"
npm.cmd ci --ignore-scripts
npm.cmd run build
.\tools\build-windows.ps1 -UnityExe $unity -GodotExe $godot
npm.cmd run qa:interop
```
Adjust executable paths to your own installation. If your PowerShell policy forbids running local scripts, review the script and run it using a permitted local PowerShell session instead of changing machine-wide policy. The script waits for Unity, imports and exports Godot and checks outputs. It writes builds/Unity/BetterFLYUnity.exe and builds/Godot/BetterFLYGodot.exe. Review qa/unity-build.log. For interactive play, close any other server using 9087 then run npm run demo. Godot copyright/third-party notices are in third_party/godot. Source-only checkout intentionally has no vendor binaries. Public binary distribution remains outside this alpha.
