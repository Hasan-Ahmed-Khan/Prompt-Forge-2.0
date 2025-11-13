; NSIS Installer Script for PromptForge
; Custom installation steps for Windows

!macro customInstall
  ; Create registry entries for file associations
  WriteRegStr HKCR ".promptforge" "" "PromptForge.Workflow"
  WriteRegStr HKCR "PromptForge.Workflow" "" "PromptForge Workflow File"
  WriteRegStr HKCR "PromptForge.Workflow\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCR "PromptForge.Workflow\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  
  ; Register URL protocol handler
  WriteRegStr HKCR "promptforge" "" "URL:PromptForge Protocol"
  WriteRegStr HKCR "promptforge" "URL Protocol" ""
  WriteRegStr HKCR "promptforge\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCR "promptforge\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  
  ; Add to Windows Defender exclusions (requires admin)
  nsExec::ExecToLog 'powershell -Command "Add-MpPreference -ExclusionPath \"$INSTDIR\" -ErrorAction SilentlyContinue"'
  
  ; Create Python virtual environment directory
  CreateDirectory "$INSTDIR\python-env"
  CreateDirectory "$INSTDIR\models"
  CreateDirectory "$INSTDIR\workflows"
  CreateDirectory "$INSTDIR\output"
  CreateDirectory "$INSTDIR\cache"
  
  ; Set environment variables
  WriteRegStr HKCU "Environment" "PROMPTFORGE_HOME" "$INSTDIR"
  
  ; Notify system of environment changes
  SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000
!macroend

!macro customUnInstall
  ; Remove registry entries
  DeleteRegKey HKCR ".promptforge"
  DeleteRegKey HKCR "PromptForge.Workflow"
  DeleteRegKey HKCR "promptforge"
  
  ; Remove environment variables
  DeleteRegValue HKCU "Environment" "PROMPTFORGE_HOME"
  
  ; Notify system of environment changes
  SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000
  
  ; Ask user if they want to keep user data
  MessageBox MB_YESNO|MB_ICONQUESTION "Do you want to keep your generated content and models?" IDYES KeepData
    RMDir /r "$INSTDIR\models"
    RMDir /r "$INSTDIR\workflows"
    RMDir /r "$INSTDIR\output"
    RMDir /r "$INSTDIR\cache"
    RMDir /r "$APPDATA\PromptForge"
  KeepData:
!macroend

!macro customHeader
  ; Custom header for installer
  !system 'echo "PromptForge Installer"'
!macroend

!macro preInit
  ; Pre-initialization checks
  SetShellVarContext current
!macroend
