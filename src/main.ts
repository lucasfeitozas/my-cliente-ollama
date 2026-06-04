import { app, BrowserWindow } from "electron";
import path from "node:path";
import started from "electron-squirrel-startup";

if (started) {
  app.quit();
}

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 750,
    // --- ESTILO GEMINI/MAC ---
    titleBarStyle: "hiddenInset", // Esconde a barra, mas mantém os botões nativos do Mac
    backgroundColor: "#131314", // Evita o flash branco ao abrir o app
    show: false, // Só mostra quando estiver pronto (opcional para elegância)
    // -------------------------
    webPreferences: {
      // O Vite define automaticamente constantes como MAIN_WINDOW_VITE_PRELOAD
      preload: path.join(__dirname, "preload.js"),
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Abre suavizado
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.webContents.openDevTools(); // Comente se não quiser o console abrindo sempre
};

app.on("ready", createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
