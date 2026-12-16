(() => {
  const THEME_KEY = "nso_catalog_theme";
  const btn = document.getElementById("themeToggle");

  function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    if (btn) btn.textContent = dark ? "Light" : "Dark";
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (_) {}
  }

  if (btn) {
    btn.addEventListener("click", () => applyTheme(!document.body.classList.contains("dark")));
  }
  try {
    if (localStorage.getItem(THEME_KEY) === "dark") applyTheme(true);
  } catch (_) {}

  // Persistent checklists
  document.querySelectorAll("input[type='checkbox'][data-check-key]").forEach((cb) => {
    const key = "bhs2027_chk_" + cb.dataset.checkKey;
    try {
      if (localStorage.getItem(key) === "1") {
        cb.checked = true;
        cb.closest("label")?.classList.add("done");
      }
    } catch (_) {}
    cb.addEventListener("change", () => {
      cb.closest("label")?.classList.toggle("done", cb.checked);
      try { localStorage.setItem(key, cb.checked ? "1" : "0"); } catch (_) {}
    });
  });

  // Live Classroom QR Code Modal (for projecting current page URL)
  const qrBtn = document.getElementById("qrBtn");
  if (qrBtn) {
    const modal = document.createElement("div");
    modal.className = "qr-backdrop";
    modal.innerHTML = `
      <div class="qr-dialog" role="dialog" aria-modal="true" aria-label="Classroom QR Code">
        <div style="font-size:0.72rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--accent);">Classroom Quick Access</div>
        <h3 style="font-family:var(--font-serif);font-size:1.2rem;margin-top:0.25rem;" id="qrTitle"></h3>
        <img id="qrImg" alt="QR Code for current page">
        <div id="qrUrl" style="font-family:var(--font-mono);font-size:0.74rem;color:var(--ink-muted);word-break:break-all;margin-bottom:0.9rem;"></div>
        <div style="display:flex;justify-content:center;gap:0.5rem;">
          <button class="btn" id="qrCopy" type="button">Copy URL</button>
          <button class="btn primary" id="qrClose" type="button">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const openQr = () => {
      const url = window.location.href;
      document.getElementById("qrTitle").textContent = document.title;
      document.getElementById("qrUrl").textContent = url;
      document.getElementById("qrImg").src =
        "https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=" + encodeURIComponent(url);
      modal.classList.add("open");
    };

    qrBtn.addEventListener("click", openQr);
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });
    modal.querySelector("#qrClose").addEventListener("click", () => modal.classList.remove("open"));
    modal.querySelector("#qrCopy").addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        e.target.textContent = "Copied!";
        setTimeout(() => { e.target.textContent = "Copy URL"; }, 1200);
      } catch (_) {}
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") modal.classList.remove("open");
    });
  }
})();
