import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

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
