const { ipcRenderer } = require('electron');
const path = require('path');

// 🔥 RUTA ABSOLUTA DE SCRCPY (ARREGLADO)
const SCRCPY_PATH = `"${path.join(__dirname, 'scrcpy-win64-v3.3.4', 'scrcpy.exe')}"`;

document.addEventListener("DOMContentLoaded", () => {

    const logContainer = document.getElementById("logComandos");
    const estadoTexto = document.getElementById("estadoTexto");

    function agregarLog(texto) {
        const linea = document.createElement("div");
        linea.classList.add("log-line");
        linea.textContent = texto;

        logContainer.appendChild(linea);
        logContainer.scrollTop = logContainer.scrollHeight;
    }

    ipcRenderer.on('log', (event, data) => {
        agregarLog(data);
    });

    window.buscarDispositivosRed = () => {
        agregarLog("🌐 Escaneando red...");
        ipcRenderer.send('escanear-red');

        ipcRenderer.on('ip-encontrada', (event, ip) => {
            agregarLog("📡 IP encontrada: " + ip);
        });
    };

    window.iniciarConexionCompleta = () => {
        estadoTexto.innerText = "🚀 Iniciando conexión completa...";
        agregarLog("🔥 Ejecutando scrcpywifi.bat...");
        ipcRenderer.send('abrir-scrcpy');
    };

    window.matarScrcpy = () => {
        agregarLog("🛑 Cerrando scrcpy...");
        ipcRenderer.send('detener-scrcpy');
    };

    window.reiniciarServicioADB = () => {
        agregarLog("🔄 Reiniciando servidor ADB...");
        ipcRenderer.send('reiniciar-adb');
    };

    window.conectarADB = () => {
        agregarLog("🔌 Detectando dispositivo por USB...");
        agregarLog("📱 Asegúrate de aceptar la depuración en tu celular");
        ipcRenderer.send('conectar-adb-pro');
    };

    window.prepararConexionWifi = () => {
        agregarLog("🔌 Verificando conexión USB...");
        ipcRenderer.send('preparar-wifi');

        agregarLog("📡 Activando modo inalámbrico...");
        agregarLog("📱 Revisa tu celular y acepta la depuración USB si aparece");
    };

    window.conectarPorIP = () => {
        const ip = document.getElementById("ipDispositivo").value;

        if (!ip) {
            agregarLog("❌ Ingresa una IP válida");
            return;
        }

        agregarLog("🌐 Intentando conectar a: " + ip);
        ipcRenderer.send('conectar-ip', ip);
    };

    window.ejecutarComandoPersonalizado = () => {
        const cmd = document.getElementById("cmdPersonalizado").value;

        if (!cmd) {
            agregarLog("❌ Escribe un comando primero");
            return;
        }

        agregarLog("💻 Ejecutando: " + cmd);
        ipcRenderer.send('ejecutar-comando', cmd);
    };

    // 🔥 SCRCPY OPCIONES (ARREGLADO)
    window.ejecutarScrcpyOpciones = (opciones) => {

        agregarLog("⚙️ Cambiando calidad...");
        ipcRenderer.send('detener-scrcpy');

        setTimeout(() => {
            ipcRenderer.send('ejecutar-comando', `${SCRCPY_PATH} ${opciones}`);
            agregarLog("🚀 scrcpy iniciado con nueva config");
        }, 1200);
    };

    window.verificarInstalacion = () => {
        agregarLog("🔍 Verificando herramientas...");
        ipcRenderer.send('ejecutar-comando', `adb version && ${SCRCPY_PATH} --version`);
    };



});


// SECCIONES


// CAMBIO DE SECCIONES
// 🔄 CAMBIO DE SECCIONES PRO
function cargarSeccion(id) {

    // ocultar todas
    const secciones = document.querySelectorAll(".seccion");
    secciones.forEach(sec => sec.classList.remove("activa"));

    // activar la seleccionada
    const activa = document.getElementById(id);
    if (activa) activa.classList.add("activa");

    // 🔥 actualizar menú activo
    const links = document.querySelectorAll(".menu a");
    links.forEach(link => link.classList.remove("active"));

    // activar el link clickeado
    event.target.closest("a").classList.add("active");

}
window.onload = () => {
    cargarSeccion('inicio');
};


// INFO EXTRA
window.verMasInfo = () => {

    agregarLog("📘 ¿Por qué es necesario?");
    agregarLog("👉 Android requiere autorización inicial por USB por seguridad.");
    agregarLog("👉 Luego permite conexión inalámbrica (ADB WiFi).");
    agregarLog("👉 Esto evita accesos no autorizados a tu dispositivo.");
};




function guardarConfig() {
    const config = {
        bitrate: document.getElementById("bitrate").value,
        resolucion: document.getElementById("resolucion").value,
        fps: document.getElementById("fps").value,
        ancho: document.getElementById("anchoVentana").value,
        alto: document.getElementById("altoVentana").value,
        bajaLatencia: document.getElementById("bajaLatencia").checked,
        pantallaApagada: document.getElementById("pantallaApagada").checked,
        soloVer: document.getElementById("soloVer").checked,
        mantenerActivo: document.getElementById("mantenerActivo").checked
    };

    localStorage.setItem("scrcpyConfig", JSON.stringify(config));
    agregarLog("💾 Configuración guardada");
}

function cargarConfig() {
    const config = JSON.parse(localStorage.getItem("scrcpyConfig"));

    if (!config) {
        agregarLog("❌ No hay configuración guardada");
        return;
    }

    document.getElementById("bitrate").value = config.bitrate;
    document.getElementById("resolucion").value = config.resolucion;
    document.getElementById("fps").value = config.fps;
    document.getElementById("anchoVentana").value = config.ancho;
    document.getElementById("altoVentana").value = config.alto;

    document.getElementById("bajaLatencia").checked = config.bajaLatencia;
    document.getElementById("pantallaApagada").checked = config.pantallaApagada;
    document.getElementById("soloVer").checked = config.soloVer;
    document.getElementById("mantenerActivo").checked = config.mantenerActivo;

    agregarLog("🔄 Configuración cargada");
}

function iniciarConConfig() {
    const config = JSON.parse(localStorage.getItem("scrcpyConfig"));

    if (!config) {
        agregarLog("❌ Primero guarda una configuración");
        return;
    }

    let opciones = `--bit-rate ${config.bitrate}M --max-size ${config.resolucion} --max-fps ${config.fps}`;

    if (config.bajaLatencia) opciones += " --display-buffer=0";
    if (config.pantallaApagada) opciones += " --turn-screen-off";
    if (config.soloVer) opciones += " --no-control";
    if (config.mantenerActivo) opciones += " --stay-awake";

    agregarLog("🚀 Iniciando scrcpy con config guardada");

    ipcRenderer.send('ejecutar-comando', `${SCRCPY_PATH} ${opciones}`);
}

// 🔥 TAMBIÉN ARREGLADO AQUÍ
window.aplicarConfiguracion = () => {

    let comando = `${SCRCPY_PATH} --bit-rate ${configActual.bitrate}M --max-fps ${configActual.fps} --max-size ${configActual.resolution}`;

    if (configActual.stayAwake) comando += " --stay-awake";
    if (configActual.screenOff) comando += " --turn-screen-off";
    if (configActual.showTouches) comando += " --show-touches";
    if (configActual.fullscreen) comando += " --fullscreen";
    if (configActual.alwaysOnTop) comando += " --always-on-top";

    comando += ` --window-width ${configActual.width} --window-height ${configActual.height}`;

    agregarLog("🚀 Ejecutando scrcpy con configuración personalizada...");
    ipcRenderer.send('ejecutar-comando', comando);
};



window.cerrarModal = () => {
    const modal = document.getElementById('modalInicial');

    if (!modal) return;

    modal.classList.add('closing');

    setTimeout(() => {
        modal.style.display = 'none';
        modal.classList.remove('closing');
    }, 300);
};
window.onload = function () {
    document.getElementById('modalInicial').style.display = 'flex';

    const esBeta = document.body.classList.contains('beta-user');

    if (esBeta) {
        // MODO BETA
        agregarLog("🐉 MODO BETA ACTIVADO");

        const bannerBeta = document.createElement('div');
        bannerBeta.id = 'betaFloatingMessage';
        bannerBeta.style.position = 'fixed';
        bannerBeta.style.bottom = '20px';
        bannerBeta.style.right = '20px';
        bannerBeta.style.backgroundColor = '#ff8800';
        bannerBeta.style.color = '#000';
        bannerBeta.style.padding = '12px 18px';
        bannerBeta.style.borderRadius = '30px';
        bannerBeta.style.fontWeight = 'bold';
        bannerBeta.style.boxShadow = '0 4px 12px black';
        bannerBeta.style.zIndex = '9999';
        bannerBeta.style.fontFamily = 'monospace';
        bannerBeta.innerHTML = '<i class="fa-solid fa-flask"></i> MODO BETA 2026';
        document.body.appendChild(bannerBeta);

        const bannerAcerca = document.getElementById('betaBannerAcerca');
        if (bannerAcerca) bannerAcerca.style.display = 'inline-flex';

        desbloquearTodoPremium();
    } else {
        // MODO PREMIUM (con clave)
        agregarLog("🔒 Modo Premium - requiere clave");
        const bannerAcerca = document.getElementById('betaBannerAcerca');
        if (bannerAcerca) bannerAcerca.style.display = 'none';
        mostrarBloqueosPremium();
        verificarDesbloqueosPrevios();
    }

    setTimeout(() => {
        agregarLog("✅ Sistema listo. Usa los botones para conectar.");
    }, 500);
};






        // ========== FUNCIONES ORIGINALES ==========
        function cargarSeccion(seccionId) {
            document.querySelectorAll('.seccion').forEach(sec => sec.classList.remove('activa'));
            const seccionActiva = document.getElementById(seccionId);
            if (seccionActiva) seccionActiva.classList.add('activa');
            agregarLog(`Sección cambiada a: ${seccionId}`);
        }

        function agregarLog(mensaje) {
            const logDiv = document.getElementById('logComandos');
            if (logDiv) {
                const nuevaLinea = document.createElement('div');
                nuevaLinea.className = 'log-line';
                nuevaLinea.innerHTML = `> ${new Date().toLocaleTimeString()} - ${mensaje}`;
                logDiv.appendChild(nuevaLinea);
                logDiv.scrollTop = logDiv.scrollHeight;
            }
        }

      

        // ========== FUNCIONES PARA MODO BETA Y PREMIUM ==========
        
        function mostrarBloqueosPremium() {
            const seccionesPremium = ['video', 'pantalla', 'conexion', 'terminal'];
            seccionesPremium.forEach(sec => {
                const blocker = document.getElementById(`${sec}-blocker`);
                const content = document.getElementById(`${sec}-content`);
                if (blocker && content) {
                    blocker.style.display = 'flex';
                    content.style.display = 'none';
                }
            });
        }
        
        function ponerBadgesSegunModo() {
            const esBeta = document.body.classList.contains('beta-user');
            const seccionesPremium = ['video', 'pantalla', 'conexion', 'terminal'];
            
            seccionesPremium.forEach(sec => {
                const badgeDiv = document.getElementById(`badge${sec.charAt(0).toUpperCase() + sec.slice(1)}`);
                if (badgeDiv) {
                    if (esBeta) {
                        badgeDiv.innerHTML = '<div class="premium-badge-beta"><i class="fa-solid fa-flask"></i> MODO BETA 2026 - Acceso total</div>';
                        badgeDiv.style.display = 'block';
                    } else {
                        badgeDiv.innerHTML = '<div class="premium-badge-premium"><i class="fa-solid fa-crown"></i> ★ ERES PREMIUM ★</div>';
                        badgeDiv.style.display = 'block';
                    }
                }
            });
        }
        
        function desbloquearTodoPremium() {
            const seccionesPremium = ['video', 'pantalla', 'conexion', 'terminal'];
            seccionesPremium.forEach(sec => {
                const blocker = document.getElementById(`${sec}-blocker`);
                const content = document.getElementById(`${sec}-content`);
                if (blocker && content) {
                    blocker.style.display = 'none';
                    content.style.display = 'block';
                }
            });
            ponerBadgesSegunModo();
            agregarLog("🔓 Todas las secciones premium desbloqueadas");
        }
        
        function validarClaveYMostrar(seccion) {
            let inputId = '';
            if (seccion === 'video') inputId = 'claveVideoInput';
            else if (seccion === 'pantalla') inputId = 'clavePantallaInput';
            else if (seccion === 'conexion') inputId = 'claveConexionInput';
            else if (seccion === 'terminal') inputId = 'claveTerminalInput';
            
            const inputElement = document.getElementById(inputId);
            if (!inputElement) return;
            const claveIngresada = inputElement.value;
            const claveCorrecta = "DARYFF-X9@vL#72-Qp!zR4mK$-8aT%fZ";
            
            if (claveIngresada === claveCorrecta) {
                const blocker = document.getElementById(`${seccion}-blocker`);
                const content = document.getElementById(`${seccion}-content`);
                if (blocker && content) {
                    blocker.style.display = 'none';
                    content.style.display = 'block';
                    agregarLog(`🔓 Sección ${seccion} desbloqueada con clave correcta.`);
                }
                localStorage.setItem(`unlocked_${seccion}`, 'true');
                ponerBadgesSegunModo();
            } else {
                alert(`❌ Clave incorrecta. Acceso denegado a ${seccion}.`);
                agregarLog(`❌ Intento fallido de acceso a ${seccion}`);
                inputElement.value = '';
            }
        }
        
        function simularFuncionPremium(accion) {
            agregarLog(`[Premium] ${accion}`);
            alert(`⚡ Acción premium: ${accion}\n\n(Simulación - Requiere integración real)`);
        }
        
        function verificarDesbloqueosPrevios() {
            const seccionesPremium = ['video', 'pantalla', 'conexion', 'terminal'];
            seccionesPremium.forEach(sec => {
                if (localStorage.getItem(`unlocked_${sec}`) === 'true') {
                    const blocker = document.getElementById(`${sec}-blocker`);
                    const content = document.getElementById(`${sec}-content`);
                    if (blocker && content) {
                        blocker.style.display = 'none';
                        content.style.display = 'block';
                    }
                }
            });
            ponerBadgesSegunModo();
        }
        
        // ========== INICIALIZACIÓN ==========
        window.onload = function() {
            document.getElementById('modalInicial').style.display = 'flex';
            
            const esBeta = document.body.classList.contains('beta-user');
            
            if (esBeta) {
                // MODO BETA
                agregarLog("🐉 MODO BETA ACTIVADO");
                
                const bannerBeta = document.createElement('div');
                bannerBeta.id = 'betaFloatingMessage';
                bannerBeta.style.position = 'fixed';
                bannerBeta.style.bottom = '20px';
                bannerBeta.style.right = '20px';
                bannerBeta.style.backgroundColor = '#ff8800';
                bannerBeta.style.color = '#000';
                bannerBeta.style.padding = '12px 18px';
                bannerBeta.style.borderRadius = '30px';
                bannerBeta.style.fontWeight = 'bold';
                bannerBeta.style.boxShadow = '0 4px 12px black';
                bannerBeta.style.zIndex = '9999';
                bannerBeta.style.fontFamily = 'monospace';
                bannerBeta.innerHTML = '<i class="fa-solid fa-flask"></i> MODO BETA 2026';
                document.body.appendChild(bannerBeta);
                
                const bannerAcerca = document.getElementById('betaBannerAcerca');
                if (bannerAcerca) bannerAcerca.style.display = 'inline-flex';
                
                desbloquearTodoPremium();
            } else {
                // MODO PREMIUM (con clave)
                agregarLog("🔒 Modo Premium - requiere clave");
                const bannerAcerca = document.getElementById('betaBannerAcerca');
                if (bannerAcerca) bannerAcerca.style.display = 'none';
                mostrarBloqueosPremium();
                verificarDesbloqueosPrevios();
            }
            
            setTimeout(() => {
                agregarLog("✅ Sistema listo. Usa los botones para conectar.");
            }, 500);
        };
        
        window.cargarSeccion = cargarSeccion;
        window.buscarDispositivosRed = buscarDispositivosRed;
        window.conectarADB = conectarADB;
        window.iniciarConexionCompleta = iniciarConexionCompleta;
        window.matarScrcpy = matarScrcpy;
        window.reiniciarServicioADB = reiniciarServicioADB;
        window.cerrarModal = cerrarModal;
        window.validarClaveYMostrar = validarClaveYMostrar;
        window.simularFuncionPremium = simularFuncionPremium;


// =====================================================================================