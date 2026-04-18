!macro customInit
  DetailPrint "🐉 Iniciando DragonEmu..."
!macroend

!macro customInstall
  DetailPrint "📦 Copiando archivos..."
  Sleep 500
  DetailPrint "⚙️ Configurando sistema..."
  Sleep 500
  DetailPrint "🔌 Preparando ADB..."
  Sleep 500
!macroend

!macro customFinish
  MessageBox MB_ICONINFORMATION "🎮 DragonEmu listo para usarse!"
!macroend