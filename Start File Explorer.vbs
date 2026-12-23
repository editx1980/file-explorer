' Starts File Explorer with no terminal window.
' Double-click this file. The app opens in its own window.
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

appDir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = appDir

electron = appDir & "\node_modules\electron\dist\electron.exe"
If fso.FileExists(electron) Then
  sh.Run """" & electron & """ """ & appDir & """", 1, False
Else
  ' First run: install the window part once, then start.
  sh.Run "cmd /c npm install && npm start", 1, False
End If
