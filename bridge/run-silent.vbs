' Starts Mixer Bridge with no console window.
' Put a shortcut to this file in shell:startup to launch it at sign-in.
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
here = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = here
shell.Run "pythonw -3 """ & here & "\mixer_bridge.py""", 0, False
