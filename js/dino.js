(() => {
  function markup(state = "idle") {
    const eyeLine = state === "blink"
      ? "          ██████████"
      : "          ██▄███████";

    if (state === "roar") {
      return [
        "          ▄████████▄",
        "          ██▄███████",
        "          █████▀   ▀ <span class='roar-txt'>ROAR!</span>",
        "        ▄█████████▄",
        " █▄    █████████▀▀▄",
        " ███▄▄██████████",
        "  ▀███████████▀",
        "    ▀███▀▀██▀",
        "     ██▄  ██▄"
      ].join("\n");
    }

    return [
      "          ▄████████▄",
      eyeLine,
      "          █████▀▀▀▀▀",
      "        ▄█████████▀",
      " █▄    █████████▀▀▄",
      " ███▄▄██████████",
      "  ▀███████████▀",
      "    ▀███▀▀██▀",
      "     ██▄  ██▄"
    ].join("\n");
  }

  function roar(el) {
    el.dataset.state = "roar";
    el.innerHTML = markup("roar");
    setTimeout(() => {
      el.dataset.state = "idle";
      el.innerHTML = markup("idle");
    }, 800);
  }

  function startBlinkLoop() {
    setInterval(() => {
      document.querySelectorAll('.dino[data-state="idle"]').forEach((el) => {
        el.innerHTML = markup("blink");
        setTimeout(() => {
          if (el.dataset.state === "idle") {
            el.innerHTML = markup("idle");
          }
        }, 140);
      });
    }, 5500);
  }

  window.DINO = { markup, roar, startBlinkLoop };
})();