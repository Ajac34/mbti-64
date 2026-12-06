(() => {
  const STORAGE_KEY = "mbti64_progress";
  const RESULT_KEY = "mbti64_result";
  const SCALE = [-3, -2, -1, 0, 1, 2, 3];

  const $ = (id) => document.getElementById(id);
  const views = ["home", "quiz", "result", "gallery"];

  let answers = new Array(QUESTIONS.length).fill(null);
  let current = 0;

  // ---------- 视图切换 ----------
  function show(view) {
    views.forEach((v) => $(`view-${v}`).classList.toggle("active", v === view));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- 进度存储 ----------
  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, current }));
  }
  function loadProgress() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data && Array.isArray(data.answers) && data.answers.length === QUESTIONS.length) return data;
    } catch (e) {}
    return null;
  }
  function clearProgress() {
    localStorage.removeItem(STORAGE_KEY);
  }

  // ---------- 答题 ----------
  function buildScale() {
    const box = $("scale-options");
    box.innerHTML = "";
    SCALE.forEach((val, i) => {
      const btn = document.createElement("button");
      btn.className = `opt s${Math.abs(val)} ${val < 0 ? "neg" : val > 0 ? "pos" : "mid"}`;
      btn.dataset.value = val;
      btn.title = ["非常不同意", "不同意", "有点不同意", "中立", "有点同意", "同意", "非常同意"][i];
      btn.setAttribute("aria-label", btn.title);
      btn.addEventListener("click", () => choose(val));
      box.appendChild(btn);
    });
  }

  function renderQuestion() {
    const q = QUESTIONS[current];
    $("q-index").textContent = `Q${current + 1}`;
    $("q-text").textContent = q.text;
    $("progress-text").textContent = `${current + 1} / ${QUESTIONS.length}`;
    const answered = answers.filter((a) => a !== null).length;
    $("progress-bar").style.width = `${(answered / QUESTIONS.length) * 100}%`;
    document.querySelectorAll(".opt").forEach((b) => {
      b.classList.toggle("selected", Number(b.dataset.value) === answers[current]);
    });
    $("btn-prev").disabled = current === 0;
    $("btn-next").disabled = answers[current] === null;
    $("btn-next").textContent = current === QUESTIONS.length - 1 ? "查看结果" : "下一题";

    const wrap = document.querySelector(".question-wrap");
    wrap.classList.remove("enter");
    void wrap.offsetWidth;
    wrap.classList.add("enter");
  }

  let advanceTimer = null;
  function choose(val) {
    answers[current] = val;
    saveProgress();
    renderQuestion();
    clearTimeout(advanceTimer);
    advanceTimer = setTimeout(next, 280);
  }

  function next() {
    if (answers[current] === null) return;
    if (current < QUESTIONS.length - 1) {
      current++;
      saveProgress();
      renderQuestion();
    } else {
      const firstEmpty = answers.indexOf(null);
      if (firstEmpty !== -1) {
        current = firstEmpty;
        renderQuestion();
        return;
      }
      finish();
    }
  }

  function prev() {
    clearTimeout(advanceTimer);
    if (current > 0) {
      current--;
      saveProgress();
      renderQuestion();
    }
  }

  function startQuiz(resume) {
    const saved = resume ? loadProgress() : null;
    if (saved) {
      answers = saved.answers;
      current = Math.min(saved.current, QUESTIONS.length - 1);
    } else {
      answers = new Array(QUESTIONS.length).fill(null);
      current = 0;
      clearProgress();
    }
    location.hash = "#/quiz";
  }

  // ---------- 计分 ----------
  function score() {
    const result = {};
    Object.keys(DIMENSIONS).forEach((d) => (result[d] = { sum: 0, max: 0 }));
    QUESTIONS.forEach((q, i) => {
      const dim = DIMENSIONS[q.dim];
      const sign = q.pole === dim.left ? 1 : -1;
      result[q.dim].sum += (answers[i] || 0) * sign;
      result[q.dim].max += 3;
    });
    const letters = {};
    const percents = {};
    Object.entries(result).forEach(([d, { sum, max }]) => {
      const leftPct = Math.round(((sum + max) / (2 * max)) * 100);
      percents[d] = leftPct;
      letters[d] = sum >= 0 ? DIMENSIONS[d].left : DIMENSIONS[d].right;
    });
    const code = `${letters.EI}${letters.SN}${letters.TF}${letters.JP}-${letters.AT}-${letters.DM}`;
    return { code, percents };
  }

  function finish() {
    const r = score();
    localStorage.setItem(RESULT_KEY, JSON.stringify(r));
    clearProgress();
    location.hash = `#/result/${r.code}`;
  }

  // ---------- 结果渲染 ----------
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function dimBars(percents) {
    return Object.entries(DIMENSIONS)
      .map(([d, info]) => {
        const left = percents[d];
        const right = 100 - left;
        const leftWins = left >= 50;
        return `
        <div class="dim">
          <div class="dim-head">
            <span class="${leftWins ? "win" : ""}">${info.leftName} ${left}%</span>
            <span class="dim-title">${info.title}</span>
            <span class="${!leftWins ? "win" : ""}">${right}% ${info.rightName}</span>
          </div>
          <div class="dim-track">
            <div class="dim-fill ${leftWins ? "left" : "right"}" style="${
              leftWins ? `left:0;width:${left}%` : `right:0;width:${right}%`
            }"></div>
            <div class="dim-mid"></div>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderResult(code) {
    const p = buildProfile(code);
    if (!p) {
      location.hash = "";
      return;
    }
    let percents = null;
    try {
      const saved = JSON.parse(localStorage.getItem(RESULT_KEY));
      if (saved && saved.code === code) percents = saved.percents;
    } catch (e) {}

    const color = p.groupInfo.color;
    const subCareers = p.drive === DRIVE.D ? p.careersD : p.careersM;

    $("result-root").innerHTML = `
      <div class="card result-hero" style="--accent:${color}">
        <div class="result-emoji">${p.emoji}</div>
        <div class="group-tag">${esc(p.groupInfo.name)} · ${esc(p.identity.name)} · ${esc(p.drive.name)}</div>
        <div class="result-code">${esc(p.code)}</div>
        <h1 class="result-title">${esc(p.title)}</h1>
        <p class="result-tagline">${esc(p.tagline)}</p>
        <p class="result-summary">${esc(p.summary)}</p>
      </div>

      ${percents ? `<div class="card"><h2 class="sec-title">📊 维度分布</h2>${dimBars(percents)}</div>` : ""}

      <div class="card">
        <h2 class="sec-title">🧭 人格介绍</h2>
        <p class="para">${esc(p.intro)}</p>
        <div class="sub-grid">
          <div class="sub-box" style="--accent:${color}">
            <h3>${esc(p.identity.name)} ${p.identity.en} · ${p.code.split("-")[1]}</h3>
            <p>${esc(p.identity.desc)}</p>
          </div>
          <div class="sub-box" style="--accent:${color}">
            <h3>${esc(p.drive.name)} ${p.drive.en} · ${p.code.split("-")[2]}</h3>
            <p>${esc(p.drive.desc)}</p>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="sec-title">✨ 性格特点</h2>
        <div class="two-col">
          <div>
            <h3 class="mini-title good">闪光点</h3>
            <ul class="list good">${p.strengths.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          </div>
          <div>
            <h3 class="mini-title warn">成长空间</h3>
            <ul class="list warn">${p.blindspots.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="sec-title">🌿 情绪改善方法</h2>
        <div class="stress-box"><b>压力信号：</b>${esc(p.stress)}</div>
        <ol class="emotion-list">
          ${p.allEmotion.map((s) => `<li>${esc(s)}</li>`).join("")}
        </ol>
      </div>

      <div class="card">
        <h2 class="sec-title">💼 推荐职业</h2>
        <p class="para muted">结合你的 ${p.base} 性格特点，以及「${esc(p.drive.name)}」的动力倾向：</p>
        <div class="chips">
          ${subCareers.map((c) => `<span class="chip hot" style="--accent:${color}">★ ${esc(c)}</span>`).join("")}
          ${p.careers.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}
        </div>
        <p class="note">★ 为与你的 ${esc(p.drive.name)} 倾向特别契合的方向。职业选择还需结合兴趣、能力与现实条件综合考虑。</p>
      </div>

      <div class="btn-row center">
        <button class="btn primary" id="btn-poster">生成分享图片</button>
        <button class="btn ghost" id="btn-retake">重新测试</button>
        <button class="btn ghost" id="btn-copy">复制结果链接</button>
        <button class="btn ghost" id="btn-to-gallery">浏览全部 64 型</button>
      </div>
    `;

    $("btn-poster").onclick = () => openPoster(p, percents);
    $("btn-retake").onclick = () => startQuiz(false);
    $("btn-to-gallery").onclick = () => (location.hash = "#/gallery");
    $("btn-copy").onclick = async (e) => {
      const text = `我的 MBTI 64 型人格是 ${p.code}「${p.title}」—— ${p.tagline}\n${location.href}`;
      try {
        await navigator.clipboard.writeText(text);
        e.target.textContent = "已复制 ✓";
      } catch (err) {
        prompt("复制以下内容：", text);
      }
      setTimeout(() => (e.target.textContent = "复制结果链接"), 1500);
    };
  }

  // ---------- 分享图片 ----------
  const FONT = `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 按字符折行（适配中文），返回绘制后的 y
  function splitLines(ctx, text, maxW) {
    const lines = [];
    let line = "";
    for (const ch of text) {
      // 避免标点出现在行首
      if (ctx.measureText(line + ch).width > maxW && line && !"，。、；：！？）」』”".includes(ch)) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }

  function wrapText(ctx, text, x, y, maxW, lineH, align = "left") {
    const lines = splitLines(ctx, text, maxW);
    ctx.textAlign = align;
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
    ctx.textAlign = "left";
    return y + lines.length * lineH;
  }

  function drawPoster(p, percents) {
    const W = 750, PAD = 40, S = 2;
    const accent = p.groupInfo.color;
    const canvas = document.createElement("canvas");
    canvas.width = W * S;
    canvas.height = 2600 * S;
    const ctx = canvas.getContext("2d");
    ctx.scale(S, S);
    ctx.textBaseline = "alphabetic";

    const cx = W / 2;
    const inner = W - PAD * 2 - 60; // 卡片内容宽度
    const left = PAD + 30;
    const cardTop = PAD;
    let y = 0;

    y = cardTop + 50;
    ctx.fillStyle = "#6b6880";
    ctx.font = `600 22px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("我的 MBTI 64 型人格", cx, y);

    y += 92;
    ctx.font = `80px ${FONT}`;
    ctx.fillText(p.emoji, cx, y);

    // 分组标签
    y += 44;
    ctx.font = `600 20px ${FONT}`;
    const tag = `${p.groupInfo.name} · ${p.identity.name} · ${p.drive.name}`;
    const tw = ctx.measureText(tag).width + 36;
    ctx.fillStyle = accent + "22";
    roundRect(ctx, cx - tw / 2, y - 26, tw, 38, 19);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillText(tag, cx, y);

    y += 86;
    ctx.font = `800 76px ${FONT}`;
    ctx.fillText(p.code, cx, y);

    y += 58;
    ctx.fillStyle = "#1f1d2b";
    ctx.font = `700 38px ${FONT}`;
    ctx.fillText(p.title, cx, y);

    y += 44;
    ctx.fillStyle = "#6b6880";
    ctx.font = `24px ${FONT}`;
    y = wrapText(ctx, p.tagline, cx, y, inner, 34, "center");

    // 总结
    y += 16;
    ctx.font = `22px ${FONT}`;
    const tmpY = y;
    const boxH = splitLines(ctx, p.summary, inner - 40).length * 34 + 22;
    ctx.fillStyle = "#f7f6fd";
    roundRect(ctx, left, tmpY, inner, boxH, 16);
    ctx.fill();
    ctx.fillStyle = "#3a374d";
    wrapText(ctx, p.summary, left + 20, tmpY + 38, inner - 40, 34);
    y = tmpY + boxH + 64;

    const sectionTitle = (text) => {
      ctx.fillStyle = "#1f1d2b";
      ctx.font = `700 28px ${FONT}`;
      ctx.textAlign = "left";
      ctx.fillText(text, left, y);
      y += 30;
    };

    // 维度
    if (percents) {
      sectionTitle("📊 维度分布");
      Object.entries(DIMENSIONS).forEach(([d, info]) => {
        const lp = percents[d];
        const leftWins = lp >= 50;
        y += 22;
        ctx.font = `${leftWins ? "700" : "400"} 19px ${FONT}`;
        ctx.fillStyle = leftWins ? "#1f1d2b" : "#9a97ab";
        ctx.textAlign = "left";
        ctx.fillText(`${info.leftName} ${lp}%`, left, y);
        ctx.font = `${!leftWins ? "700" : "400"} 19px ${FONT}`;
        ctx.fillStyle = !leftWins ? "#1f1d2b" : "#9a97ab";
        ctx.textAlign = "right";
        ctx.fillText(`${100 - lp}% ${info.rightName}`, left + inner, y);
        ctx.textAlign = "left";
        y += 12;
        ctx.fillStyle = "#eeecf7";
        roundRect(ctx, left, y, inner, 12, 6);
        ctx.fill();
        const w = (inner * (leftWins ? lp : 100 - lp)) / 100;
        ctx.fillStyle = leftWins ? "#6d5dfc" : "#22b07d";
        roundRect(ctx, leftWins ? left : left + inner - w, y, Math.max(w, 12), 12, 6);
        ctx.fill();
        y += 22;
      });
      y += 30;
    }

    // 闪光点
    sectionTitle("✨ 性格闪光点");
    ctx.font = `22px ${FONT}`;
    p.strengths.forEach((s) => {
      y += 10;
      ctx.fillStyle = "#22b07d";
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText("✓", left, y + 18);
      ctx.fillStyle = "#3a374d";
      ctx.font = `22px ${FONT}`;
      y = wrapText(ctx, s, left + 32, y + 18, inner - 32, 32) - 14;
      y += 14;
    });
    y += 36;

    // 情绪小贴士
    sectionTitle("🌿 情绪小贴士");
    ctx.font = `22px ${FONT}`;
    p.allEmotion.slice(0, 2).forEach((s) => {
      y += 10;
      ctx.fillStyle = "#3a374d";
      y = wrapText(ctx, "· " + s, left, y + 18, inner, 32);
    });
    y += 36;

    // 职业
    sectionTitle("💼 推荐职业");
    y += 14;
    ctx.font = `600 20px ${FONT}`;
    let x = left;
    const chipH = 42;
    p.allCareers.slice(0, 8).forEach((c, i) => {
      const w = ctx.measureText(c).width + 32;
      if (x + w > left + inner) {
        x = left;
        y += chipH + 12;
      }
      const hot = i < 3;
      ctx.fillStyle = hot ? accent + "22" : "#f2f1f8";
      roundRect(ctx, x, y, w, chipH, chipH / 2);
      ctx.fill();
      ctx.fillStyle = hot ? accent : "#3a374d";
      ctx.fillText(c, x + 16, y + 28);
      x += w + 10;
    });
    y += chipH + 46;

    // 底部
    ctx.strokeStyle = "#e9e7f2";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + inner, y);
    ctx.stroke();
    ctx.setLineDash([]);
    y += 46;
    ctx.textAlign = "center";
    ctx.fillStyle = "#1f1d2b";
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText("你是 64 型中的哪一型？来测测看 →", cx, y);
    y += 36;
    ctx.fillStyle = accent;
    ctx.font = `20px ${FONT}`;
    const url = location.href.split("#")[0].replace(/index\.html$/, "");
    wrapText(ctx, url.startsWith("file:") ? "MBTI 64 型人格测试" : url, cx, y, inner, 28, "center");
    y += 30;

    const cardBottom = y + 20;
    const H = cardBottom + PAD;

    // 输出画布：按实际高度绘制背景与卡片，再叠加内容
    const out = document.createElement("canvas");
    out.width = W * S;
    out.height = H * S;
    const o = out.getContext("2d");
    o.scale(S, S);
    const bg = o.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#efeaff");
    bg.addColorStop(0.5, "#f6f5fb");
    bg.addColorStop(1, "#e3f7ef");
    o.fillStyle = bg;
    o.fillRect(0, 0, W, H);
    o.save();
    o.shadowColor = "rgba(60,50,140,0.10)";
    o.shadowBlur = 30;
    o.fillStyle = "#fff";
    roundRect(o, PAD, cardTop, W - PAD * 2, cardBottom - cardTop, 28);
    o.fill();
    o.restore();
    const head = o.createLinearGradient(0, cardTop, 0, cardTop + 340);
    head.addColorStop(0, accent + "33");
    head.addColorStop(1, accent + "00");
    o.fillStyle = head;
    roundRect(o, PAD, cardTop, W - PAD * 2, 340, 28);
    o.fill();
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.drawImage(canvas, 0, 0, W * S, H * S, 0, 0, W * S, H * S);
    return out;
  }

  function openPoster(p, percents) {
    const canvas = drawPoster(p, percents);
    const url = canvas.toDataURL("image/png");
    const fileName = `MBTI-${p.code}.png`;
    let modal = $("poster-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "poster-modal";
      modal.className = "modal";
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="modal-box">
        <img src="${url}" alt="分享图片" class="poster-img" />
        <p class="tip">手机上可长按图片保存或发送给好友</p>
        <div class="btn-row">
          <a class="btn primary small" href="${url}" download="${fileName}">下载图片</a>
          <button class="btn ghost small" id="poster-share" hidden>分享</button>
          <button class="btn ghost small" id="poster-close">关闭</button>
        </div>
      </div>`;
    modal.classList.add("open");
    const close = () => modal.classList.remove("open");
    $("poster-close").onclick = close;
    modal.onclick = (e) => e.target === modal && close();

    canvas.toBlob((blob) => {
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        const btn = $("poster-share");
        btn.hidden = false;
        btn.onclick = () => navigator.share({ files: [file], title: `我的 MBTI 64 型人格：${p.code}` }).catch(() => {});
      }
    });
  }

  // ---------- 图鉴 ----------
  function renderGallery() {
    const groups = ["NT", "NF", "SJ", "SP"];
    $("gallery-root").innerHTML = groups
      .map((g) => {
        const bases = Object.keys(BASE_TYPES).filter((b) => BASE_TYPES[b].group === g);
        return `
        <h2 class="gallery-group" style="color:${GROUPS[g].color}">${GROUPS[g].name} ${g}</h2>
        <div class="gallery-grid">
          ${bases
            .map((b) => {
              const t = BASE_TYPES[b];
              return `
              <div class="g-card" style="--accent:${GROUPS[g].color}">
                <div class="g-head"><span class="g-emoji">${t.emoji}</span><b>${b}</b> ${esc(t.name)}</div>
                <div class="g-subs">
                  ${["A-D", "A-M", "T-D", "T-M"]
                    .map(
                      (s) =>
                        `<a href="#/result/${b}-${s}" class="g-sub"><span>${b}-${s}</span><small>${SUBTYPE_TITLES[s]}</small></a>`
                    )
                    .join("")}
                </div>
              </div>`;
            })
            .join("")}
        </div>`;
      })
      .join("");
  }

  // ---------- 路由 ----------
  function route() {
    const hash = location.hash;
    if (hash.startsWith("#/result/")) {
      renderResult(decodeURIComponent(hash.slice(9)));
      show("result");
    } else if (hash === "#/quiz") {
      renderQuestion();
      show("quiz");
    } else if (hash === "#/gallery") {
      renderGallery();
      show("gallery");
    } else {
      $("btn-resume").hidden = !loadProgress()?.answers.some((a) => a !== null);
      show("home");
    }
  }

  // ---------- 事件 ----------
  buildScale();
  $("btn-start").onclick = () => startQuiz(false);
  $("btn-resume").onclick = () => startQuiz(true);
  $("btn-gallery").onclick = () => (location.hash = "#/gallery");
  $("btn-gallery-back").onclick = () => (location.hash = "");
  $("btn-quit").onclick = () => (location.hash = "");
  $("btn-prev").onclick = prev;
  $("btn-next").onclick = next;

  document.addEventListener("keydown", (e) => {
    if (!$("view-quiz").classList.contains("active")) return;
    if (e.key >= "1" && e.key <= "7") choose(SCALE[Number(e.key) - 1]);
    else if (e.key === "ArrowLeft") prev();
    else if (e.key === "ArrowRight" || e.key === "Enter") next();
  });

  window.addEventListener("hashchange", route);
  route();
})();
