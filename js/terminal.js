(() => {
  const DATA = window.PORTFOLIO_DATA;
  const DINO = window.DINO;

  const historyEl = document.getElementById("history");
  const inputEl = document.getElementById("cmd-input");
  const ghostEl = document.getElementById("ghost-hint");
  document.getElementById("prompt-host").textContent = DATA.host;

  const cmdLog = [];
  let logIdx = -1;

  const AUTOCOMPLETE_LIST = [
    "about",
    "projects",
    "skills",
    "contact",
    "neofetch",
    "dino",
    "help",
    "clear",
    "ls",
    "whoami",
    "cat about.txt",
    "cat skills.txt",
    "cat contact.txt",
    "cat resume.pdf",
    "cd projects",
    "open github",
    "open linkedin",
    "open resume",
    "open email"
  ];

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function addPrompt(cmd, user = "visitor") {
    const div = document.createElement("div");
    div.className = "prompt-line";
    div.innerHTML = `<span class="p-user">${user}</span><span class="p-sep">@</span><span class="p-path">${DATA.host}</span><span class="p-sep">:~$</span><span class="p-cmd">${escapeHtml(cmd)}</span>`;
    historyEl.appendChild(div);
  }

  function addOutput(html) {
    const div = document.createElement("div");
    div.className = "out";
    div.innerHTML = html;
    historyEl.appendChild(div);
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  function renderNeofetch() {
    const colors = ["#21262d","#f85149","#3fb950","#d29922","#58a6ff","#bc8cff","#39c5cf","#e6edf3"];
    const swatches = colors.map(c => `<span class="swatch" style="background:${c}"></span>`).join("");

    return `
      <div class="neofetch">
        <pre class="dino" data-state="idle" title="click me">${DINO.markup("idle")}</pre>
        <div>
          <div class="sys-title">${DATA.user}<span class="host">@${DATA.host}</span></div>
          <div class="sys-div">------------</div>
          <div class="kv">
            <span class="k">Name</span>     <span class="v">${DATA.name}</span>
            <span class="k">Role</span>     <span class="v">${DATA.role}</span>
            <span class="k">Host</span>     <span class="v">${DATA.location}</span>
            <span class="k">Tech</span>     <span class="v">${DATA.tech}</span>
            <span class="k">Uptime</span>   <span class="v">${DATA.uptime}</span>
            <span class="k">Shell</span>    <span class="v">${DATA.shell}</span>
            <span class="k">Status</span>   <span class="v">${DATA.status}</span>
          </div>
          <div class="palette" aria-hidden="true">${swatches}</div>
        </div>
      </div>
    `;
  }

  const COMMANDS = {
    neofetch: () => renderNeofetch(),

    about: () => `<p class="bio">${DATA.bio}</p>`,

    projects: () => `
      <div class="project-list">
        ${DATA.projects.map(p => `
          <div class="project">
            <div class="project-head">
              <a class="link" href="${p.url}" target="_blank" rel="noreferrer"><strong>${p.name}</strong></a>
              <span class="project-stack">${p.stack}</span>
            </div>
            <p class="project-desc">${p.desc}</p>
          </div>
        `).join("")}
      </div>
    `,

    skills: () => `
      <div class="skills-grid">
        ${DATA.skills.map(([cat, list]) => `<span class="k">${cat}</span><span>${list}</span>`).join("")}
      </div>
    `,

    contact: () => `
      <div class="kv">
        <span class="k">Email</span>    <span class="v"><a class="link" href="mailto:${DATA.email}">${DATA.email}</a></span>
        <span class="k">GitHub</span>   <span class="v"><a class="link" href="${DATA.github}" target="_blank" rel="noreferrer">${DATA.github.replace("https://","")}</a></span>
        <span class="k">LinkedIn</span> <span class="v"><a class="link" href="${DATA.linkedin}" target="_blank" rel="noreferrer">${DATA.linkedin.replace("https://","")}</a></span>
      </div>
    `,

    dino: () => `<pre class="dino" data-state="roar">${DINO.markup("roar")}</pre>`,

    ls: () => `<span class="muted">about.txt &nbsp; projects/ &nbsp; skills.txt &nbsp; contact.txt &nbsp; resume.pdf &nbsp; neofetch*</span>`,

    whoami: () => `visitor`,

    help: () => `
      <div class="help-grid">
        <span class="cmd-link" data-run="neofetch">neofetch</span>        <span class="muted">Show dino &amp; system info</span>
        <span class="cmd-link" data-run="about">about</span>              <span class="muted">Short bio (or: cat about.txt)</span>
        <span class="cmd-link" data-run="projects">projects</span>        <span class="muted">Featured work (or: cd projects)</span>
        <span class="cmd-link" data-run="skills">skills</span>            <span class="muted">Languages &amp; stack</span>
        <span class="cmd-link" data-run="contact">contact</span>          <span class="muted">Email, socials &amp; resume</span>
        <span class="cmd-link" data-run="dino">dino</span>                <span class="muted">Summon pixel T-Rex</span>
        <span class="cmd-link" data-run="open github">open &lt;target&gt;</span>  <span class="muted">github | linkedin | resume | email</span>
        <span class="cmd-link" data-run="clear">clear</span>              <span class="muted">Clear terminal (or Ctrl+L)</span>
      </div>
    `
  };

  function exec(raw) {
    const cmd = raw.trim();
    if (!cmd) return;

    cmdLog.unshift(cmd);
    logIdx = -1;

    const parts = cmd.toLowerCase().split(/\s+/);
    const bin = parts[0];
    const arg = parts[1];

    if (bin === "clear") {
      historyEl.innerHTML = "";
      return;
    }

    addPrompt(cmd);

    if (bin === "cat") {
      if (!arg) {
        addOutput(`<span class="muted">usage: cat &lt;about.txt|skills.txt|contact.txt|resume.pdf&gt;</span>`);
      } else if (arg === "about.txt" || arg === "about") {
        addOutput(COMMANDS.about());
      } else if (arg === "skills.txt" || arg === "skills") {
        addOutput(COMMANDS.skills());
      } else if (arg === "contact.txt" || arg === "contact") {
        addOutput(COMMANDS.contact());
      } else if (arg === "resume.pdf" || arg === "resume") {
        window.open(DATA.resume, "_blank", "noopener");
        addOutput(`<span class="muted">Opening resume.pdf...</span>`);
      } else {
        addOutput(`<span class="danger">cat: ${escapeHtml(arg)}: No such file or directory</span>`);
      }
      return;
    }

    if (bin === "cd") {
      if (arg === "projects" || arg === "projects/") {
        addOutput(COMMANDS.projects());
      } else if (!arg || arg === "~" || arg === "..") {
        addOutput(`<span class="muted">~/</span>`);
      } else {
        addOutput(`<span class="danger">cd: no such directory: ${escapeHtml(arg)}</span>`);
      }
      return;
    }

    if (bin === "open") {
      const targets = {
        github: DATA.github,
        linkedin: DATA.linkedin,
        resume: DATA.resume,
        email: `mailto:${DATA.email}`
      };
      if (arg && targets[arg]) {
        window.open(targets[arg], "_blank", "noopener");
        addOutput(`<span class="muted">Opening ${escapeHtml(arg)}...</span>`);
      } else {
        addOutput(`<span class="muted">usage: open &lt;github|linkedin|resume|email&gt;</span>`);
      }
      return;
    }

    if (COMMANDS[bin]) {
      addOutput(COMMANDS[bin]());
    } else {
      addOutput(`<span class="danger">command not found: ${escapeHtml(bin)}</span> <span class="muted">— type 'help'</span>`);
    }
  }

  function updateGhost() {
    const val = inputEl.value;
    if (!val || val.startsWith(" ")) {
      ghostEl.textContent = "";
      return;
    }
    const lower = val.toLowerCase();
    const match = AUTOCOMPLETE_LIST.find(c => c.startsWith(lower) && c !== lower);
    ghostEl.textContent = match ? val + match.slice(val.length) : "";
  }

  // Event delegation for clickable commands, dino roar, and auto-focus
  document.addEventListener("click", (e) => {
    const dinoEl = e.target.closest("pre.dino");
    if (dinoEl) {
      DINO.roar(dinoEl);
      return;
    }

    const cmdEl = e.target.closest("[data-run]");
    if (cmdEl) {
      exec(cmdEl.dataset.run);
      inputEl.focus();
      return;
    }

    if (window.getSelection().toString() === "" && !e.target.closest("a")) {
      inputEl.focus();
    }
  });

  // Ctrl+L / Cmd+L to clear terminal
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      historyEl.innerHTML = "";
      inputEl.focus();
    }
  });

  inputEl.addEventListener("input", updateGhost);

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      exec(inputEl.value);
      inputEl.value = "";
      updateGhost();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (logIdx < cmdLog.length - 1) {
        inputEl.value = cmdLog[++logIdx];
        updateGhost();
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (logIdx > 0) {
        inputEl.value = cmdLog[--logIdx];
      } else {
        logIdx = -1;
        inputEl.value = "";
      }
      updateGhost();
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (ghostEl.textContent) {
        inputEl.value = ghostEl.textContent;
        updateGhost();
      }
    }
  });

  // Boot sequence
  addPrompt("neofetch", DATA.user);
  addOutput(
    renderNeofetch() +
    `<p class="hint">Type a command (` +
    `<span class="cmd-link" data-run="about">about</span>, ` +
    `<span class="cmd-link" data-run="projects">projects</span>, ` +
    `<span class="cmd-link" data-run="skills">skills</span>, ` +
    `<span class="cmd-link" data-run="contact">contact</span>, ` +
    `<span class="cmd-link" data-run="help">help</span>` +
    `) to explore.</p>`
  );

  DINO.startBlinkLoop();
})();