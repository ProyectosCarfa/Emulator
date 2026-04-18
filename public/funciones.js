// ========== FUNCIONES.JS - VERSIÓN SIMPLIFICADA FUNCIONAL ==========
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

// ========== VARIABLES GLOBALES ==========
let ventanaActiva = false;
let grabando = false;
let tiempoGrabacion = 0;
let intervaloGrabacion = null;
let capturasCount = 0;
let grabacionesCount = 0;
let procesoGrabacion = null;
let ultimaCaptura = null;
let rutaCapturas = "";
let rutaGrabaciones = "";

// Rutas
const isDev = process.env.NODE_ENV !== 'production';

const BASE_PATH = isDev
    ? process.cwd()
    : process.resourcesPath;

const SCRCPY_DIR = path.join(BASE_PATH, 'scrcpy-win64-v3.3.4');
const ADB_PATH = path.join(SCRCPY_DIR, 'adb.exe');
const SCRCPY_PATH = path.join(SCRCPY_DIR, 'scrcpy.exe');

// ========== FUNCIÓN DE LOG ==========
function agregarLogFunciones(texto) {
    const logContainer = document.getElementById("logComandos");
    if (logContainer) {
        const linea = document.createElement("div");
        linea.classList.add("log-line");
        linea.textContent = `> ${new Date().toLocaleTimeString()} - ${texto}`;
        logContainer.appendChild(linea);
        logContainer.scrollTop = logContainer.scrollHeight;
    }
    console.log("[LOG]", texto);
}

// ========== CONFIGURACIÓN DE RUTAS ==========
function cargarRutasGuardadas() {
    const guardadas = localStorage.getItem("rutasArchivos");
    const basePath = BASE_PATH;
    if (guardadas) {
        const rutas = JSON.parse(guardadas);
        rutaCapturas = rutas.capturas;
        rutaGrabaciones = rutas.grabaciones;
    } else {
        rutaCapturas = path.join(basePath, "capturas");
        rutaGrabaciones = path.join(basePath, "grabaciones");
    }

    const inputCapturas = document.getElementById('rutaCapturas');
    const inputGrabaciones = document.getElementById('rutaGrabaciones');
    if (inputCapturas) inputCapturas.value = rutaCapturas;
    if (inputGrabaciones) inputGrabaciones.value = rutaGrabaciones;

    actualizarMostrarRutas();
    crearCarpetasSiNoExisten();
}

function actualizarMostrarRutas() {
    const spanCapturas = document.getElementById('rutaActualCapturas');
    const spanGrabaciones = document.getElementById('rutaActualGrabaciones');
    if (spanCapturas) spanCapturas.innerHTML = `📸 Capturas: ${rutaCapturas}`;
    if (spanGrabaciones) spanGrabaciones.innerHTML = `🎬 Grabaciones: ${rutaGrabaciones}`;
}

function crearCarpetasSiNoExisten() {
    try {
        if (!fs.existsSync(rutaCapturas)) {
            fs.mkdirSync(rutaCapturas, { recursive: true });
            agregarLogFunciones(`📁 Carpeta de capturas creada: ${rutaCapturas}`);
        }
        if (!fs.existsSync(rutaGrabaciones)) {
            fs.mkdirSync(rutaGrabaciones, { recursive: true });
            agregarLogFunciones(`📁 Carpeta de grabaciones creada: ${rutaGrabaciones}`);
        }
    } catch (error) {
        agregarLogFunciones(`❌ Error creando carpetas: ${error.message}`);
    }
}

window.guardarRutas = () => {
    const inputCapturas = document.getElementById('rutaCapturas');
    const inputGrabaciones = document.getElementById('rutaGrabaciones');

    if (inputCapturas) rutaCapturas = inputCapturas.value;
    if (inputGrabaciones) rutaGrabaciones = inputGrabaciones.value;

    localStorage.setItem("rutasArchivos", JSON.stringify({
        capturas: rutaCapturas,
        grabaciones: rutaGrabaciones
    }));

    crearCarpetasSiNoExisten();
    actualizarMostrarRutas();
    agregarLogFunciones(`💾 Rutas guardadas`);
    alert(`✅ Rutas guardadas correctamente`);
};

window.seleccionarRuta = (tipo) => {
    alert(`✏️ Escribe la ruta manualmente en el campo de texto`);
};

window.abrirCarpetaActual = (tipo) => {
    const carpeta = tipo === 'capturas' ? rutaCapturas : rutaGrabaciones;
    if (!carpeta) {
        alert("⚠️ Primero configura y guarda una ruta");
        return;
    }
    exec(`start "" "${carpeta}"`);
    agregarLogFunciones(`📁 Abriendo carpeta de ${tipo}`);
};

// ========== DETECCIÓN DE VENTANA ==========
function detectarVentanaScrcpy() {
    agregarLogFunciones("🔍 Detectando ventana SCRCPY...");

    exec('tasklist | findstr "scrcpy.exe"', (error, stdout) => {
        const existe = stdout && stdout.includes("scrcpy.exe");
        ventanaActiva = existe;

        const statusDiv = document.getElementById('ventanaStatus');
        if (statusDiv) {
            if (existe) {
                statusDiv.innerHTML = '<i class="fa-solid fa-circle-check"></i> ✅ Ventana SCRCPY detectada';
                statusDiv.style.color = '#00ff55';
                agregarLogFunciones("✅ Ventana detectada");
            } else {
                statusDiv.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> ⚠️ No detectada. Abre SCRCPY primero.';
                statusDiv.style.color = '#ff6666';
                agregarLogFunciones("❌ No detectada");
            }
        }
    });
}

function enfocarVentanaScrcpy() {
    if (!ventanaActiva) { alert("⚠️ Primero detecta la ventana"); return; }
    agregarLogFunciones("👆 Enfocando ventana");
    exec('powershell -Command "$sig = \'[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);\'; Add-Type -MemberDefinition $sig -Name NativeMethods -Namespace Win32; $hwnd = (Get-Process scrcpy).MainWindowHandle; [Win32.NativeMethods]::ShowWindow($hwnd, 9)"');
}

// ========== CAPTURA DE PANTALLA (MÉTODO QUE SÍ FUNCIONA) ==========
function capturarPantallaVentana() {
    if (!ventanaActiva) {
        alert("⚠️ Primero abre SCRCPY y detecta la ventana");
        return;
    }

    crearCarpetasSiNoExisten();

    agregarLogFunciones("📸 Capturando pantalla...");
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const nombreArchivo = `captura_${timestamp}.png`;
    const rutaCompleta = path.join(rutaCapturas, nombreArchivo);

    // MÉTODO 1: Usar archivo temporal en el dispositivo
    const tempDevice = "/sdcard/screenshot_temp.png";

    exec(`"${ADB_PATH}" shell screencap ${tempDevice}`, (error) => {
        if (error) {
            agregarLogFunciones(`❌ Error en screencap: ${error.message}`);
            alert("❌ Error al capturar. ¿ADB conectado?");
            return;
        }

        exec(`"${ADB_PATH}" pull ${tempDevice} "${rutaCompleta}"`, (error2) => {
            if (error2) {
                agregarLogFunciones(`❌ Error al descargar: ${error2.message}`);
                alert("❌ Error al descargar la captura");
                return;
            }

            exec(`"${ADB_PATH}" shell rm ${tempDevice}`);

            if (fs.existsSync(rutaCompleta)) {
                const stats = fs.statSync(rutaCompleta);
                if (stats.size > 1000) {
                    capturasCount++;
                    const capSpan = document.getElementById('capturasCount');
                    if (capSpan) capSpan.innerHTML = capturasCount;

                    // MOSTRAR PREVIEW
                    const previewDiv = document.getElementById('capturaPreview');
                    const imgElement = document.getElementById('capturaImagen');

                    if (previewDiv && imgElement) {
                        const url = `file:///${rutaCompleta.replace(/\\/g, '/')}`;
                        imgElement.src = url;
                        previewDiv.style.display = 'block';
                        ultimaCaptura = rutaCompleta;

                        agregarLogFunciones(`✅ Captura guardada: ${rutaCompleta}`);
                        alert(`📸 Captura guardada en:\n${rutaCompleta}`);
                    }
                } else {
                    agregarLogFunciones(`❌ Captura vacía`);
                    alert("❌ Captura vacía. ¿Pantalla apagada?");
                }
            }
        });
    });
}

function abrirCapturas() {
    if (!rutaCapturas) {
        alert("⚠️ Primero configura una ruta");
        return;
    }
    exec(`start "" "${rutaCapturas}"`);
}

// ========== GRABACIÓN ==========
function iniciarGrabacionVentana() {
    if (!ventanaActiva) {
        alert("⚠️ Primero abre SCRCPY");
        return;
    }
    if (grabando) {
        alert("⚠️ Ya hay grabación en curso");
        return;
    }

    crearCarpetasSiNoExisten();

    const fps = document.getElementById('grabacionFps')?.value || "30";
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const nombreArchivo = `grabacion_${timestamp}.mkv`;
    const rutaCompleta = path.join(rutaGrabaciones, nombreArchivo);

    agregarLogFunciones(`🎬 Grabando: ${rutaCompleta}`);

    const comando = `"${SCRCPY_PATH}" --record "${rutaCompleta}" --max-fps ${fps} --no-window --no-playback`;

    procesoGrabacion = exec(comando);
    grabando = true;
    tiempoGrabacion = 0;

    const infoDiv = document.getElementById('grabacionInfo');
    if (infoDiv) infoDiv.style.display = 'block';

    intervaloGrabacion = setInterval(() => {
        tiempoGrabacion++;
        const minutos = Math.floor(tiempoGrabacion / 60);
        const segundos = tiempoGrabacion % 60;
        const tiempoSpan = document.getElementById('tiempoGrabacion');
        if (tiempoSpan) tiempoSpan.innerHTML = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
    }, 1000);

    agregarLogFunciones(`✅ Grabación iniciada`);
}

function detenerGrabacionVentana() {
    if (!grabando) {
        alert("⚠️ No hay grabación activa");
        return;
    }

    grabando = false;
    clearInterval(intervaloGrabacion);

    if (procesoGrabacion) {
        procesoGrabacion.kill();
        procesoGrabacion = null;
    }

    document.getElementById('grabacionInfo').style.display = 'none';
    grabacionesCount++;
    document.getElementById('grabacionesCount').innerHTML = grabacionesCount;

    agregarLogFunciones(`⏹️ Grabación detenida`);
    alert(`💾 Grabación guardada en:\n${rutaGrabaciones}`);
}

// ========== CONTROLES DE VENTANA ==========
function minimizarVentana() {
    if (!ventanaActiva) return;
    exec('powershell -Command "$sig = \'[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);\'; Add-Type -MemberDefinition $sig -Name NativeMethods -Namespace Win32; $hwnd = (Get-Process scrcpy).MainWindowHandle; [Win32.NativeMethods]::ShowWindow($hwnd, 6)"');
}

function maximizarVentana() {
    if (!ventanaActiva) return;
    exec('powershell -Command "$sig = \'[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);\'; Add-Type -MemberDefinition $sig -Name NativeMethods -Namespace Win32; $hwnd = (Get-Process scrcpy).MainWindowHandle; [Win32.NativeMethods]::ShowWindow($hwnd, 3)"');
}

function restaurarVentana() {
    if (!ventanaActiva) return;
    exec('powershell -Command "$sig = \'[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);\'; Add-Type -MemberDefinition $sig -Name NativeMethods -Namespace Win32; $hwnd = (Get-Process scrcpy).MainWindowHandle; [Win32.NativeMethods]::ShowWindow($hwnd, 9)"');
}

function cerrarVentana() {
    if (!ventanaActiva) return;
    exec('taskkill /F /IM scrcpy.exe');
    ventanaActiva = false;
    document.getElementById('ventanaStatus').innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Ventana cerrada';
}

function iniciarAudioVentana() {
    if (!ventanaActiva) return;
    exec(`"${SCRCPY_PATH}" --audio-source=output --no-video`);
}

function detenerAudioVentana() {
    exec('taskkill /F /IM scrcpy.exe /FI "WINDOWTITLE eq *audio*"');
}

function cambiarVolumen(valor) {
    document.getElementById('volumenValor').innerHTML = valor + '%';
    const volumenAdb = Math.floor((parseInt(valor) / 100) * 15);
    exec(`"${ADB_PATH}" shell media volume --stream 3 --set ${volumenAdb}`);
}

window.guardarCaptura = () => {
    if (ultimaCaptura && fs.existsSync(ultimaCaptura)) {
        alert(`✅ Captura en: ${ultimaCaptura}`);
    } else {
        alert("⚠️ No hay captura");
    }
};

window.copiarCaptura = () => {
    if (ultimaCaptura && fs.existsSync(ultimaCaptura)) {
        exec(`powershell -Command "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Clipboard]::SetImage([System.Drawing.Image]::FromFile('${ultimaCaptura}'))"`);
        alert("📋 Copiada");
    }
};

// ========== EXPONER FUNCIONES ==========
window.detectarVentanaScrcpy = detectarVentanaScrcpy;
window.enfocarVentanaScrcpy = enfocarVentanaScrcpy;
window.iniciarGrabacionVentana = iniciarGrabacionVentana;
window.detenerGrabacionVentana = detenerGrabacionVentana;
window.capturarPantallaVentana = capturarPantallaVentana;
window.abrirCapturas = abrirCapturas;
window.minimizarVentana = minimizarVentana;
window.maximizarVentana = maximizarVentana;
window.restaurarVentana = restaurarVentana;
window.cerrarVentana = cerrarVentana;
window.iniciarAudioVentana = iniciarAudioVentana;
window.detenerAudioVentana = detenerAudioVentana;
window.cambiarVolumen = cambiarVolumen;
window.guardarCaptura = guardarCaptura;
window.copiarCaptura = copiarCaptura;
window.guardarRutas = guardarRutas;
window.seleccionarRuta = seleccionarRuta;
window.abrirCarpetaActual = abrirCarpetaActual;

// ========== INICIALIZACIÓN ==========
document.addEventListener("DOMContentLoaded", () => {
    cargarRutasGuardadas();
    agregarLogFunciones("✅ Módulo de video cargado");
    agregarLogFunciones(`📁 Capturas: ${rutaCapturas}`);
    agregarLogFunciones(`🎬 Grabaciones: ${rutaGrabaciones}`);
});