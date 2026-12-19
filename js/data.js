window.PORTFOLIO_DATA = {
  user: "Ace",
  host: "acelosa.dev",
  name: "Luigi Ace A. Losa",
  shortName: "Ace Losa",
  role: "3rd-year Computer Science student",
  school: "Ateneo de Naga University",
  location: "Naga City, Philippines",
  timezone: "Asia/Manila",
  tech: "Python, C, C++, SQL",
  uptime: "3rd year CS student",
  shell: "bash + neovim",
  status: "Open to internship opportunities",
  email: "luigiaceazul.losa@gmail.com",
  github: "https://github.com/AceeeLoL",
  linkedin: "https://www.linkedin.com/in/luigi-ace-losa/",
  bio: "I'm a 3rd-year Computer Science student at Ateneo de Naga University, focused on data engineering and software development.",
  skills: [
    ["Languages", "C++, JavaScript, C, Python, SQL"],
    ["Frontend", "React, Next.js, HTML5, CSS"],
    ["Backend", "Node.js, PostgreSQL, Redis, gRPC"],
    ["Tooling", "Linux, Docker, Git, Neovim, CI/CD"]
  ],
  // Sample interactive pipeline stages with one mutating record (inspired by Spoti-Scrape)
  pipelineStages: [
    {
      id: "ingest",
      code: "STAGE 01",
      label: "Ingest",
      route: "source -> raw buffer",
      summary: "Pull raw listening events from an API or scraper as they arrive.",
      tools: ["Python", "JavaScript", "gRPC"],
      sampleLabel: "Raw JSON payload",
      sampleCode: `{\n  "track": "  Midnight City  ",\n  "duration_ms": "243000",\n  "dup": true,\n  "ts": "2026-12-19T01:02Z"\n}`
    },
    {
      id: "transform",
      code: "STAGE 02",
      label: "Transform",
      route: "raw buffer -> clean row",
      summary: "Trim strings, cast types, drop duplicates, and validate required fields.",
      tools: ["Python", "C++", "SQL"],
      sampleLabel: "Normalized record",
      sampleCode: `track:        "Midnight City"\nduration_sec: 243\ndeduplicated: true\nstatus:       "valid"`
    },
    {
      id: "load",
      code: "STAGE 03",
      label: "Load",
      route: "clean row -> store",
      summary: "Insert structured rows into PostgreSQL and cache hot keys in Redis.",
      tools: ["PostgreSQL", "Redis", "SQL"],
      sampleLabel: "SQL write",
      sampleCode: `INSERT INTO plays (track, duration_sec, played_at)\nVALUES ('Midnight City', 243, '2026-12-19 09:02')\nON CONFLICT DO NOTHING;`
    },
    {
      id: "serve",
      code: "STAGE 04",
      label: "Serve",
      route: "store -> endpoint",
      summary: "Containerize with Docker and return crisp results in milliseconds.",
      tools: ["Docker", "Node.js", "React"],
      sampleLabel: "API response",
      sampleCode: `HTTP/1.1 200 OK\ncache: HIT (redis)\n{\n  "top_track": "Midnight City",\n  "plays_today": 14\n}`
    }
  ],
  projects: [
    {
      id: "spoti-scrape",
      name: "Spoti-Scrape",
      stack: "JavaScript · Scraping",
      tag: "Data",
      desc: "Personal Spotify data scraper that pulls listening data for local analysis and collection.",
      url: "https://github.com/AceeeLoL/Spoti-Scrape",
      nodes: ["Spotify API", "Scraper", "JSON"]
    },
    {
      id: "image-composite",
      name: "Image-Composite-OpenCV",
      stack: "Python · OpenCV · Jupyter",
      tag: "Pipeline",
      desc: "Minimal image compositing tool built with OpenCV and Jupyter Notebook.",
      url: "https://github.com/AceeeLoL/Image-Composite-OpenCV",
      nodes: ["Inputs", "OpenCV Blend", "Composite"]
    },
    {
      id: "gridlock",
      name: "Gridlock",
      stack: "C · TCP Sockets · CLI",
      tag: "Systems",
      desc: "A C CLI game inspired by Tron, communicating player state live over TCP sockets.",
      url: "https://github.com/AceeeLoL/Gridlock",
      nodes: ["Client A", "TCP Server", "Client B"]
    }
  ]
};
