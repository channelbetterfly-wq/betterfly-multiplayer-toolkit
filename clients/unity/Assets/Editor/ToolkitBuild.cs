using System.IO;using UnityEditor;using UnityEditor.SceneManagement;using UnityEditor.Build.Reporting;using UnityEngine;using BetterFLY.Multiplayer;
public static class ToolkitBuild {
 public static void Windows(){
  var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);var cam=new GameObject("Clear camera").AddComponent<Camera>();cam.clearFlags=CameraClearFlags.SolidColor;cam.backgroundColor=new Color32(15,22,32,255);cam.cullingMask=0;
  new GameObject("BetterFLY Demo").AddComponent<DemoUI>();Directory.CreateDirectory("Assets/Scenes");var scenePath="Assets/Scenes/ToolkitDemo.unity";EditorSceneManager.SaveScene(scene,scenePath);EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(scenePath,true)};
  PlayerSettings.companyName="BetterFLY";PlayerSettings.productName="BetterFLY Toolkit - Unity";PlayerSettings.bundleVersion="0.1.0-alpha";PlayerSettings.defaultScreenWidth=1000;PlayerSettings.defaultScreenHeight=640;PlayerSettings.fullScreenMode=FullScreenMode.Windowed;PlayerSettings.runInBackground=true;
  string root=System.Environment.GetEnvironmentVariable("BFT_BUILD_ROOT");string dest=Path.GetFullPath(string.IsNullOrEmpty(root)?"../../builds/Unity/BetterFLYUnity.exe":Path.Combine(root,"Unity","BetterFLYUnity.exe"));Directory.CreateDirectory(Path.GetDirectoryName(dest));var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{scenePath},locationPathName=dest,target=BuildTarget.StandaloneWindows64,options=BuildOptions.None});Debug.Log("BFT_UNITY_BUILD "+report.summary.result+" errors="+report.summary.totalErrors+" bytes="+report.summary.totalSize);if(report.summary.result!=BuildResult.Succeeded)throw new System.Exception("Build failed");
 }
}

