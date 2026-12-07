import { createRoot } from "react-dom/client";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/sora/600.css";
import "@fontsource/sora/700.css";
import App from "./App.tsx";
import "./index.css";
import { installNumberWheelGuard } from "./lib/numberWheelGuard";

installNumberWheelGuard();

// One-time cleanup: older builds registered a service worker that can keep
// serving a stale bundle (e.g. the outdated API Settings table layout).
// Unregister any leftover worker and drop its caches so the latest UI loads.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations?.().then((regs) => {
    if (!regs.length) return;
    Promise.all(regs.map((r) => r.unregister()))
      .then(() => (typeof caches !== "undefined" ? caches.keys() : Promise.resolve([] as string[])))
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .catch(() => undefined);
  }).catch(() => undefined);
}

createRoot(document.getElementById("root")!).render(<App />);
