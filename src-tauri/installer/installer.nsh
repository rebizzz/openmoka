; OpenMoka NSIS custom finish page. Warm, concise copy matching the in-app palette.
!macro NSIS_HOOK_PREFINISHPAGE
  !define MUI_FINISHPAGE_TITLE "Your focus cat is ready"
  !define MUI_FINISHPAGE_TEXT "OpenMoka lives in your system tray. Click the cat to start a focus session, or open the panel to set tasks, sounds, and your Focus Guard sites."
  !define MUI_FINISHPAGE_RUN_TEXT "Start OpenMoka now"
  !undef MUI_FINISHPAGE_SHOWREADME_TEXT
  !define MUI_FINISHPAGE_SHOWREADME_TEXT "Create a desktop shortcut"
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; Nothing extra: shortcuts and tray autostart are handled by OpenMoka itself.
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ; Keep local data unless the user picks the standard delete-app-data option.
!macroend
