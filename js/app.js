(() => {
  const data = window.PORTFOLIO_DATA;
  if (!data) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 1. (Chapter 03 is now the calm Dotted Waves + principle pause — zero auto-cycling timers)

  // 2. Interactive Curved Arc List (Chapter 04 — lights up matching 3D orbital ring!)
  const projectsGrid = $("#projects-grid");
  if (projectsGrid && data.projects) {
    data.projects.forEach((proj, idx) => {
      const a = document.createElement("a");
      a.className = "pl-arc-item";
      a.href = proj.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const route = Array.isArray(proj.nodes) ? proj.nodes.join(" → ") : proj.stack;
      a.innerHTML = `
        <div class="pl-arc-top">
          <h3 class="pl-arc-title">${esc(proj.name)}</h3>
          <span class="pl-arc-arrow" aria-hidden="true">↗</span>
        </div>
        <p class="pl-arc-desc">${esc(proj.desc)}</p>
        <div class="pl-arc-route">${esc(route)}</div>
      `;
      a.addEventListener("pointerenter", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveRing(idx % 3);
      });
      a.addEventListener("focus", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveRing(idx % 3);
      });
      a.addEventListener("pointerleave", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveRing(-1);
      });
      a.addEventListener("blur", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveRing(-1);
      });
      projectsGrid.appendChild(a);
    });
  }

  // 3. Database Layer Cutaway (Chapter 05 — highlights & slows matching DB cylinder tier!)
  const stackGrid = $("#stack-grid");
  if (stackGrid && data.skills) {
    data.skills.forEach(([key, val], idx) => {
      const row = document.createElement("div");
      row.className = "pl-layer-row";
      row.tabIndex = 0;
      row.innerHTML = `
        <div class="pl-stack-key">${esc(key)}</div>
        <div class="pl-stack-val">${esc(val)}</div>
      `;
      row.addEventListener("pointerenter", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveDbTier(idx);
      });
      row.addEventListener("focus", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveDbTier(idx);
      });
      row.addEventListener("pointerleave", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveDbTier(-1);
      });
      row.addEventListener("blur", () => {
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setActiveDbTier(-1);
      });
      stackGrid.appendChild(row);
    });
  }

  // 4. Live Route Captions on Signal Map (Chapter 06)
  const routeFeed = $("#route-feed");
  const routeCaption = $("#route-caption");
  window.addEventListener("pl:route", (e) => {
    const label = e.detail && e.detail.label;
    if (!label || !routeCaption || !routeFeed) return;
    routeFeed.classList.add("is-fading");
    setTimeout(() => {
      routeCaption.textContent = label;
      routeFeed.classList.remove("is-fading");
    }, 180);
  });

  // 5. Chapter tracking -> subtle background tint shifts + live chapter pill + active nav
  const chapterEls = $$("[data-chapter]");
  const chapterIndicator = $("#chapter-indicator");
  const pillNav = $(".pl-pill-nav");
  const navTraceFill = $("#nav-trace-fill");
  const navTraceNode = $("#nav-trace-node");
  const navLinks = $$(".pl-pill-nav .pl-nav-link");
  let lastActiveNavLink = null;

  function updateChapterUI() {
    const mid = window.innerHeight * 0.45;
    let activeEl = chapterEls[0];
    chapterEls.forEach((el) => {
      if (el.getBoundingClientRect().top <= mid) activeEl = el;
    });
    if (activeEl) {
      const ch = activeEl.dataset.chapter || "hero";
      const label = activeEl.dataset.label || "Builder";
      if (document.documentElement.dataset.activeChapter !== ch) {
        document.documentElement.dataset.activeChapter = ch;
      }
      if (chapterIndicator && chapterIndicator.textContent !== label) {
        chapterIndicator.textContent = label;
      }
      const activeId = activeEl.id || "";
      let activeNavLink = null;
      navLinks.forEach((a) => {
        const isActive = (a.getAttribute("href") || "").replace("#", "") === activeId;
        a.classList.toggle("is-active", isActive);
        if (isActive) activeNavLink = a;
      });
      if (pillNav && activeNavLink) {
        if (activeNavLink !== lastActiveNavLink && window.innerWidth <= 820) {
          const navRect = pillNav.getBoundingClientRect();
          const linkRect = activeNavLink.getBoundingClientRect();
          const visibleLeft = navRect.left + pillNav.clientLeft;
          const visibleRight = visibleLeft + pillNav.clientWidth;
          if (linkRect.left < visibleLeft) pillNav.scrollLeft += linkRect.left - visibleLeft;
          else if (linkRect.right > visibleRight) pillNav.scrollLeft += linkRect.right - visibleRight;
        }
        lastActiveNavLink = activeNavLink;
        const navRect = pillNav.getBoundingClientRect();
        const linkRect = activeNavLink.getBoundingClientRect();
        const trackStart = 14;
        const trackEnd = Math.max(trackStart, pillNav.clientWidth - 14);
        const markerX = Math.min(trackEnd, Math.max(trackStart, linkRect.left - navRect.left + linkRect.width * 0.5));
        if (navTraceFill) navTraceFill.style.width = `${markerX - trackStart}px`;
        if (navTraceNode) navTraceNode.style.left = `${markerX}px`;
      }
    }
  }
  window.addEventListener("scroll", updateChapterUI, { passive: true });
  window.addEventListener("resize", updateChapterUI);
  updateChapterUI();

  // 6. Theme toggle
  const themeBtn = $("#theme-toggle");
  function applyTheme(dark) {
    document.documentElement.classList.toggle("dark", dark);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0a0b0a" : "#f0f2ed");
    try { localStorage.setItem("ace-theme", dark ? "dark" : "light"); } catch (e) {}
    if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.refreshTheme();
  }
  if (themeBtn) themeBtn.addEventListener("click", () => applyTheme(!document.documentElement.classList.contains("dark")));

  // 7. Pause toggle
  const pauseBtn = $("#pause-toggle");
  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      const next = pauseBtn.getAttribute("aria-pressed") !== "true";
      pauseBtn.setAttribute("aria-pressed", String(next));
      pauseBtn.setAttribute("aria-label", next ? "Resume animations" : "Pause animations");
      pauseBtn.title = next ? "Resume animations" : "Pause animations";
      if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.setPaused(next);
      const mapStatus = $("#map-status");
      if (mapStatus) mapStatus.textContent = next ? "Paused · simulated routes" : "Hover any city · simulated routes";
    });
  }

  // 8. Clock, year, back to top
  const yearEl = $("#year-now");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  const clockEl = $("#naga-clock");
  function updateClock() {
    if (!clockEl) return;
    try {
      const fmt = new Intl.DateTimeFormat("en-US", {
        timeZone: data.timezone || "Asia/Manila",
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      }).format(new Date());
      clockEl.textContent = `Naga City, PH · ${fmt.toLowerCase()} (PHT)`;
    } catch (e) {
      clockEl.textContent = "Naga City, Philippines (UTC+8)";
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  const backTop = $("#back-to-top");
  if (backTop) backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // 9. Minimal CLI Modal (~ shortcut)
  const cliToggle = $("#cli-toggle");
  const cliBackdrop = $("#cli-backdrop");
  const cliClose = $("#cli-close");
  const cliOutput = $("#cli-output");
  const cliForm = $("#cli-form");
  const cliInput = $("#cli-input");
  let cliBooted = false;

  function appendCli(html, cls = "") {
    if (!cliOutput) return;
    const div = document.createElement("div");
    div.className = `pl-cli-line ${cls}`.trim();
    div.innerHTML = html;
    cliOutput.appendChild(div);
    cliOutput.scrollTop = cliOutput.scrollHeight;
  }

  function openCli() {
    if (!cliBackdrop) return;
    cliBackdrop.hidden = false;
    if (!cliBooted) {
      cliBooted = true;
      appendCli(`ace@acelosa.dev — pipeline shell. Type <span class="pl-cli-cmd">help</span> for commands.`, "pl-cli-muted");
    }
    setTimeout(() => cliInput && cliInput.focus(), 20);
  }

  function closeCli() { if (cliBackdrop) cliBackdrop.hidden = true; }

  function runCli(raw) {
    const cmd = raw.trim().toLowerCase();
    appendCli(`<span class="pl-cli-cmd">visitor@acelosa:~$</span> ${esc(raw)}`);
    if (!cmd) return;
    switch (cmd) {
      case "help":
        appendCli("Commands: whoami · projects · skills · dino · burst · contact · theme · clear · exit", "pl-cli-muted");
        break;
      case "whoami":
        appendCli(`${esc(data.name)} — ${esc(data.role)} at ${esc(data.school)}.\n${esc(data.status)}.`);
        break;
      case "projects":
        data.projects.forEach((p) => appendCli(`- ${esc(p.name)} (${esc(p.stack)})\n  ${esc(p.url)}`));
        break;
      case "skills":
        data.skills.forEach(([k, v]) => appendCli(`${esc(k.padEnd(10, " "))} ${esc(v)}`));
        break;
      case "dino":
        if (window.DINO && window.DINO.markup) appendCli(`<pre class="pl-cli-dino">${window.DINO.markup("roar")}</pre>`);
        break;
      case "burst":
        if (window.PIPELINE_CANVAS) window.PIPELINE_CANVAS.burst("naga");
        appendCli("Launched signal burst from Naga City, PH.", "pl-cli-muted");
        break;
      case "contact":
        appendCli(`Email:    ${esc(data.email)}\nGitHub:   ${esc(data.github)}\nLinkedIn: ${esc(data.linkedin)}`);
        break;
      case "theme":
        applyTheme(!document.documentElement.classList.contains("dark"));
        appendCli(`Switched to ${document.documentElement.classList.contains("dark") ? "dark" : "light"} mode.`, "pl-cli-muted");
        break;
      case "clear":
        if (cliOutput) cliOutput.innerHTML = "";
        break;
      case "exit":
      case "quit":
        closeCli();
        break;
      default:
        appendCli(`Unknown command: ${esc(cmd)}. Try <span class="pl-cli-cmd">help</span>.`, "pl-cli-muted");
    }
  }

  if (cliToggle) cliToggle.addEventListener("click", openCli);
  if (cliClose) cliClose.addEventListener("click", closeCli);
  if (cliBackdrop) cliBackdrop.addEventListener("click", (e) => { if (e.target === cliBackdrop) closeCli(); });
  if (cliForm && cliInput) {
    cliForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runCli(cliInput.value);
      cliInput.value = "";
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cliBackdrop && !cliBackdrop.hidden) { closeCli(); return; }
    if ((e.key === "`" || e.key === "~") && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName || "")) {
      e.preventDefault();
      if (cliBackdrop && cliBackdrop.hidden) openCli();
      else closeCli();
    }
  });
})();
