import { mountGame } from "./game.js";
import { createConstructAssetResolver } from "./construct-assets.js";

// Assets are resolved after Construct finishes loading the project.
// The game uses DOM and canvas; layout instances are not required.
runOnStartup(runtime => {
  runtime.addEventListener("beforeprojectstart", () => startGame(runtime));
});

async function startGame(runtime) {
    try {
      if (runtime.isInWorker) throw new Error("Use worker ayarını No yapın.");
      const resolveAsset = createConstructAssetResolver(runtime.assets);
      const cssUrl = await resolveAsset("masa.css");
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = cssUrl;
      await new Promise((resolve, reject) => {
        stylesheet.onload = resolve;
        stylesheet.onerror = () => reject(new Error("masa.css yüklenemedi."));
        document.head.append(stylesheet);
      });
      await mountGame({ resolveAsset });
      console.info("[Işık Atölyesi] Oyun hazır.");
    } catch (error) {
      console.error("Işık Atölyesi başlatılamadı", error);
      const message = document.createElement("p");
      message.textContent = "Oyun başlatılamadı. " + error.message;
      Object.assign(message.style, { position: "fixed", inset: "20px", color: "white", background: "#10283a", padding: "30px", zIndex: "99999" });
      document.body.append(message);
    }
}
