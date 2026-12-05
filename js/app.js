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
        <button class="btn primary" id="btn-retake">重新测试</button>
        <button class="btn ghost" id="btn-copy">复制结果链接</button>
        <button class="btn ghost" id="btn-to-gallery">浏览全部 64 型</button>
      </div>
    `;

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
