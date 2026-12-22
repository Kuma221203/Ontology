// Markup: <div class="quiz"> <div class="q"> <p>...</p> <div class="opts"><button>..</button>..</div> <div class="why">..</div> </div> ... </div>
// The correct option index (0-based) per question is given in the quiz's data-key, e.g. data-key="2,0,3".
(function () {
  const css = `
  .quiz .q { margin: 1.6rem 0; }
  .quiz .opts { display: grid; gap: .45rem; margin: .6rem 0; }
  .quiz .opts button {
    font: inherit; font-size: .95rem; text-align: left; cursor: pointer;
    background: #fff; color: inherit; border: 1px solid var(--rule, #ddd);
    border-radius: 4px; padding: .5rem .8rem;
  }
  .quiz .opts button:hover:not(:disabled) { border-color: var(--accent, #8a3b12); }
  .quiz .opts button:disabled { cursor: default; }
  .quiz .opts button.ok { border-color: var(--ok, green); background: #eef6ef; }
  .quiz .opts button.bad { border-color: var(--bad, red); background: #fbeeed; }
  .quiz .why { display: none; font-size: .9rem; border-left: 2px solid var(--rule, #ddd); padding-left: .8rem; }
  .quiz .why.show { display: block; }
  .quiz .verdict { font-family: system-ui, sans-serif; font-weight: 600; font-size: .8rem; margin-bottom: .2rem; }
  .quiz .score { font-family: system-ui, sans-serif; font-size: .9rem; color: var(--muted, #666); margin-top: 1rem; }
  .quiz .retry { font: inherit; font-size: .85rem; cursor: pointer; margin-left: .6rem; }`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  document.querySelectorAll(".quiz").forEach((quiz) => {
    const key = quiz.dataset.key.split(",").map(Number);
    const qs = [...quiz.querySelectorAll(".q")];
    const score = document.createElement("div");
    score.className = "score";
    quiz.appendChild(score);
    let answered = 0, correct = 0;

    const render = () => {
      score.textContent = `Đã trả lời ${answered}/${qs.length} · đúng ${correct}`;
      if (answered === qs.length) {
        const btn = document.createElement("button");
        btn.className = "retry";
        btn.textContent = "Làm lại";
        btn.onclick = reset;
        score.appendChild(btn);
      }
    };

    const reset = () => {
      answered = 0; correct = 0;
      qs.forEach((q) => {
        q.querySelectorAll(".opts button").forEach((b) => { b.disabled = false; b.className = ""; });
        const why = q.querySelector(".why");
        why.classList.remove("show");
        why.querySelector(".verdict")?.remove();
      });
      render();
    };

    qs.forEach((q, i) => {
      const buttons = [...q.querySelectorAll(".opts button")];
      buttons.forEach((b, j) => {
        b.addEventListener("click", () => {
          const ok = j === key[i];
          buttons.forEach((x) => (x.disabled = true));
          b.classList.add(ok ? "ok" : "bad");
          if (!ok) buttons[key[i]].classList.add("ok");
          const why = q.querySelector(".why");
          const v = document.createElement("div");
          v.className = "verdict";
          v.style.color = ok ? "var(--ok, green)" : "var(--bad, red)";
          v.textContent = ok ? "Đúng" : "Chưa đúng";
          why.prepend(v);
          why.classList.add("show");
          answered++; if (ok) correct++;
          render();
        });
      });
    });
    render();
  });
})();
