const shell = document.querySelector(".shell");
const canvas = document.querySelector("#starfield");
const ctx = canvas.getContext("2d");
const email = document.querySelector("#email");
const password = document.querySelector("#password");
const displayName = document.querySelector("#displayName");
const avatarInput = document.querySelector("#avatarInput");
const avatarPreview = document.querySelector("#avatarPreview");
const form = document.querySelector("#loginForm");
const statusText = document.querySelector("#status");
const syncValue = document.querySelector("#syncValue");
const syncBar = document.querySelector("#syncBar");
const themeToggle = document.querySelector("#themeToggle");
const modeButtons = Array.from(document.querySelectorAll(".mode"));
const nodes = Array.from(document.querySelectorAll(".node"));

let width = 0;
let height = 0;
let particles = [];
let pointer = { x: 0, y: 0, active: false };
let energy = 37;
let mode = "creator";

const palettes = {
  aurora: ["#7cf4bd", "#ffcd6b", "#f777a5"],
  solar: ["#ffd166", "#45d7c5", "#ff8a5b"],
  forge: ["#8eebff", "#e6ff6f", "#c38bff"],
  lumen: ["#ffb766", "#96f7d2", "#ff7fb7"],
};

function resize() {
  const ratio = window.devicePixelRatio || 1;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  particles = Array.from({ length: Math.max(70, Math.floor(width * height / 9000)) }, createParticle);
}

function createParticle() {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 2.2 + 0.6,
    speed: Math.random() * 0.42 + 0.12,
    drift: Math.random() * 0.35 - 0.175,
    phase: Math.random() * Math.PI * 2,
  };
}

function draw() {
  const theme = shell.dataset.theme;
  const colors = palettes[theme];
  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "rgba(6, 13, 11, 0.76)");
  gradient.addColorStop(0.55, "rgba(15, 15, 11, 0.58)");
  gradient.addColorStop(1, "rgba(23, 9, 15, 0.72)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  particles.forEach((particle, index) => {
    const pull = pointer.active ? 0.012 : 0.004;
    particle.x += particle.drift + (pointer.x - particle.x) * pull * (energy / 100);
    particle.y += particle.speed + Math.sin(particle.phase) * 0.08;
    particle.phase += 0.018;

    if (particle.y > height + 12) particle.y = -12;
    if (particle.x < -12) particle.x = width + 12;
    if (particle.x > width + 12) particle.x = -12;

    ctx.beginPath();
    ctx.fillStyle = colors[index % colors.length];
    ctx.globalAlpha = 0.35 + energy / 220;
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = colors[energy % colors.length];
  ctx.lineWidth = 1;
  for (let i = 0; i < particles.length; i += 3) {
    const a = particles[i];
    const b = particles[(i + 9) % particles.length];
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (distance < 150) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  requestAnimationFrame(draw);
}

function calculateEnergy() {
  const nameScore = displayName ? Math.min(displayName.value.length * 4, 22) : 0;
  const avatarScore = avatarInput && avatarInput.files.length > 0 ? 12 : 0;
  const emailScore = Math.min(email.value.length * 4, 32);
  const passwordScore = Math.min(password.value.length * 5, 34);
  const modeScore = mode === "creator" ? 9 : mode === "researcher" ? 14 : 18;
  energy = Math.min(100, 21 + nameScore + avatarScore + emailScore + passwordScore + modeScore);
  syncValue.textContent = `${energy}%`;
  syncBar.style.width = `${energy}%`;
}

function setStatus(message) {
  statusText.textContent = message;
  shell.classList.remove("pulse");
  window.requestAnimationFrame(() => shell.classList.add("pulse"));
}

function moveNode(node, event) {
  const rect = node.parentElement.getBoundingClientRect();
  const x = Math.max(20, Math.min(event.clientX - rect.left, rect.width - 20));
  const y = Math.max(20, Math.min(event.clientY - rect.top, rect.height - 20));
  node.style.left = `${(x / rect.width) * 100}%`;
  node.style.top = `${(y / rect.height) * 100}%`;
  pointer = { x, y, active: true };
}

window.addEventListener("resize", resize);

canvas.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  pointer = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    active: true,
  };
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});

[email, password, displayName].filter(Boolean).forEach((input) => {
  input.addEventListener("input", () => {
    calculateEnergy();
    if (input === displayName) {
      setStatus("创作者名称已写入星图核心。");
      return;
    }
    setStatus(input === email ? "账号频率已捕获，星图开始重排。" : "密钥强度正在转化为登录能量。");
  });
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    modeButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    mode = button.dataset.mode;
    calculateEnergy();
    setStatus(`已切换到${button.textContent}模式。`);
  });
});

nodes.forEach((node) => {
  node.addEventListener("pointerdown", (event) => {
    node.setPointerCapture(event.pointerId);
    moveNode(node, event);
    calculateEnergy();
    setStatus("星图节点已解锁，继续拖动可以改变粒子流向。");
  });

  node.addEventListener("pointermove", (event) => {
    if (node.hasPointerCapture(event.pointerId)) {
      moveNode(node, event);
    }
  });

  node.addEventListener("pointerup", (event) => {
    node.releasePointerCapture(event.pointerId);
    pointer.active = false;
  });
});

themeToggle.addEventListener("click", () => {
  if (form.dataset.flow === "signup") {
    shell.dataset.theme = shell.dataset.theme === "forge" ? "lumen" : "forge";
  } else {
    shell.dataset.theme = shell.dataset.theme === "aurora" ? "solar" : "aurora";
  }
  setStatus("视觉主题已切换，登录空间重新着色。");
});

if (avatarInput && avatarPreview) {
  avatarInput.addEventListener("change", () => {
    const file = avatarInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.addEventListener("load", () => {
      avatarPreview.innerHTML = `<img src="${reader.result}" alt="" />`;
      calculateEnergy();
      setStatus("头像已上传，账户星核正在生成。");
    });
    reader.readAsDataURL(file);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculateEnergy();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const isSignup = form.dataset.flow === "signup";
  setStatus(isSignup ? `创建完成：${mode}身份已加入 Orbit。` : `同步完成：${mode}身份已进入 Orbit 工作台。`);
});

resize();
calculateEnergy();
draw();
