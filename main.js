const { app, BrowserWindow, ipcMain } = require('electron');
const { exec } = require('child_process');
const os = require('os');
const path = require('path');

let ventana;

// 🔥 DETECTAR ENTORNO (CLAVE)
const isDev = !app.isPackaged;

// 🔥 RUTA REAL FUNCIONAL (DEV + APP)
const BASE_PATH = isDev
    ? __dirname
    : path.join(process.resourcesPath);

// 👉 carpeta scrcpy SIEMPRE aquí
const SCRCPY_DIR = path.join(BASE_PATH, 'scrcpy-win64-v3.3.4');

function crearVentana() {
    ventana = new BrowserWindow({
        width: 1080,
        height: 1920,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    ventana.loadFile('public/index.html');
}

app.whenReady().then(crearVentana);


// 🚀 EJECUTAR SCRCPY DESDE BAT (MEJORADO)
ipcMain.on('abrir-scrcpy', () => {

    const rutaBat = path.join(SCRCPY_DIR, 'scrcpywifi.bat');

    ventana.webContents.send('log', '🚀 Iniciando conexión automática...');
    ventana.webContents.send('log', `📁 Ruta usada: ${rutaBat}`);

    const proceso = exec(`cmd /c "${rutaBat}"`);

    proceso.stdout.on('data', (data) => {
        ventana.webContents.send('log', data.toString());
    });

    proceso.stderr.on('data', (data) => {
        ventana.webContents.send('log', '❌ ' + data.toString());
    });

    proceso.on('close', () => {
        ventana.webContents.send('log', '✅ Proceso finalizado');
    });

});


// 🔌 RECONEXIÓN ADB (PRO REAL)
ipcMain.on('conectar-adb-pro', () => {

    const fs = require('fs');

    const rutaIP = path.join(SCRCPY_DIR, 'ip.txt');

    const proceso = exec(`cmd /c "cd /d ${SCRCPY_DIR} && adb.exe shell ip route"`);

    let output = "";

    proceso.stdout.on('data', (data) => {
        output += data.toString();
        ventana.webContents.send('log', data.toString());
    });

    proceso.on('close', () => {

        const match = output.match(/wlan0.*src\s+(\d+\.\d+\.\d+\.\d+)/);

        if (!match) {
            ventana.webContents.send('log', '❌ No se encontró IP WiFi (wlan0)');
            ventana.webContents.send('log', '👉 Desactiva datos móviles y usa WiFi');
            return;
        }

        const ip = match[1];

        fs.writeFileSync(rutaIP, ip);

        ventana.webContents.send('log', `💾 IP WiFi guardada: ${ip}`);
        ventana.webContents.send('log', '🚀 Ahora sí inicia conexión');

    });

});


// 🛑 DETENER SCRCPY + ADB
ipcMain.on('detener-scrcpy', () => {

    exec('taskkill /IM scrcpy.exe /F >nul 2>&1');
    exec('taskkill /IM adb.exe /F >nul 2>&1');

    ventana.webContents.send('log', '🛑 scrcpy y ADB cerrados completamente 🔥');

});


// 🌐 ESCANEAR RED (IGUAL)
ipcMain.on('escanear-red', async () => {

    const interfaces = os.networkInterfaces();
    let ipLocal = null;

    for (let nombre in interfaces) {
        for (let net of interfaces[nombre]) {

            if (
                net.family === 'IPv4' &&
                !net.internal &&
                !net.address.startsWith('169.') &&
                !net.address.startsWith('192.168.56')
            ) {
                ipLocal = net.address;
                break;
            }

        }
        if (ipLocal) break;
    }

    if (!ipLocal) {
        ventana.webContents.send('log', '❌ No se pudo detectar red real');
        return;
    }

    ventana.webContents.send('log', `🌐 Tu IP real: ${ipLocal}`);

    const partes = ipLocal.split('.');
    const baseIP = `${partes[0]}.${partes[1]}.${partes[2]}.`;

    ventana.webContents.send('log', `🔎 Escaneando red: ${baseIP}0/24`);

    let i = 1;

    const intervalo = setInterval(() => {

        if (i > 254) {
            clearInterval(intervalo);
            ventana.webContents.send('log', '✅ Escaneo finalizado');
            return;
        }

        const ip = baseIP + i;

        exec(`ping -n 1 -w 80 ${ip}`, (error) => {
            if (!error) {
                ventana.webContents.send('ip-encontrada', ip);
            }
        });

        i++;

    }, 30);

});


// 💻 COMANDOS GENERALES
ipcMain.on('ejecutar-comando', (event, comando) => {

    const proceso = exec(`cmd /c ${comando}`, {
        cwd: SCRCPY_DIR
    });

    proceso.stdout.on('data', (data) => {
        ventana.webContents.send('log', data.toString());
    });

    proceso.stderr.on('data', (data) => {
        ventana.webContents.send('log', data.toString());
    });

});


// 🔄 REINICIAR ADB PRO
ipcMain.on('reiniciar-adb', () => {

    ventana.webContents.send('log', '🔄 Reiniciando ADB (modo PRO)...');

    exec('taskkill /IM adb.exe /F >nul 2>&1', () => {

        exec(`cmd /c "cd /d ${SCRCPY_DIR} && adb.exe start-server"`, (err, stdout, stderr) => {

            if (stdout) ventana.webContents.send('log', stdout);
            if (stderr) ventana.webContents.send('log', stderr);

            exec(`cmd /c "cd /d ${SCRCPY_DIR} && adb.exe devices"`, (err2, out2) => {

                ventana.webContents.send('log', out2);

                if (out2.includes('device')) {
                    ventana.webContents.send('log', '✅ ADB reiniciado correctamente');
                } else {
                    ventana.webContents.send('log', '⚠️ ADB activo pero sin dispositivos');
                }

            });

        });

    });

});