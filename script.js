const APP_STORAGE_KEY = "louvorScoreDraftV2";

const moments = [
  "Abertura / convocação ao culto",
  "Gratidão / celebração",
  "Adoração / exaltação",
  "Cruz / graça / salvação",
  "Confissão / arrependimento",
  "Entrega / consagração",
  "Confiança / descanso em Deus",
  "Encerramento / envio"
];


const musicalKeys = [
  { group: "Tons maiores", values: [
    "C / Dó", "C# / Dó sustenido", "Db / Ré bemol", "D / Ré", "D# / Ré sustenido", "Eb / Mi bemol",
    "E / Mi", "F / Fá", "F# / Fá sustenido", "Gb / Sol bemol", "G / Sol", "G# / Sol sustenido",
    "Ab / Lá bemol", "A / Lá", "A# / Lá sustenido", "Bb / Si bemol", "B / Si"
  ]},
  { group: "Tons menores", values: [
    "Cm / Dó menor", "C#m / Dó sustenido menor", "Dbm / Ré bemol menor", "Dm / Ré menor", "D#m / Ré sustenido menor", "Ebm / Mi bemol menor",
    "Em / Mi menor", "Fm / Fá menor", "F#m / Fá sustenido menor", "Gbm / Sol bemol menor", "Gm / Sol menor", "G#m / Sol sustenido menor",
    "Abm / Lá bemol menor", "Am / Lá menor", "A#m / Lá sustenido menor", "Bbm / Si bemol menor", "Bm / Si menor"
  ]}
];

const eliminatoryCriteria = [
  "Letra com erro doutrinário grave.",
  "Letra confusa sobre Deus, Cristo, salvação ou fé.",
  "Conteúdo excessivamente centrado no homem.",
  "Música difícil demais para a congregação cantar.",
  "Tom inviável mesmo após transposição.",
  "Necessidade de performance, solo ou improviso para funcionar.",
  "Letra incompatível com o momento do culto.",
  "Música que gera mais distração do que adoração."
];

const scoreCriteria = [
  { id: "biblicalClarity", label: "Clareza bíblica e doutrinária", weight: 2 },
  { id: "godFocus", label: "Foco em Deus e não apenas na experiência humana", weight: 2 },
  { id: "melodicEase", label: "Facilidade melódica para a congregação", weight: 2 },
  { id: "vocalRange", label: "Extensão vocal confortável", weight: 1 },
  { id: "simpleStructure", label: "Estrutura simples e previsível", weight: 1 },
  { id: "churchFamiliarity", label: "Familiaridade da igreja com a música", weight: 1 },
  { id: "realParticipation", label: "Participação congregacional real", weight: 2 },
  { id: "publicWorshipFit", label: "Adequação ao culto público", weight: 1 }
];

const scoreLabels = {
  0: "Não atende",
  1: "Muito pouco",
  2: "Parcial",
  3: "Razoável",
  4: "Bom",
  5: "Plenamente"
};

function scoreLabel(value) {
  return scoreLabels[value] || "Não pontuado";
}

const decisions = [
  "Aprovada para o repertório congregacional principal.",
  "Aprovada com ajustes de tom, arranjo ou condução.",
  "Usar apenas em momentos específicos.",
  "Não recomendada para canto congregacional."
];

let currentStep = 1;
let maxUnlockedStep = 1;

const qs = (selector) => document.querySelector(selector);
const qsa = (selector) => Array.from(document.querySelectorAll(selector));

document.addEventListener("DOMContentLoaded", () => {
  qs("#evaluationDate").valueAsDate = new Date();
  renderKeySelects();
  renderMoments();
  renderEliminatory();
  renderScoreCards();
  renderDecisions();
  bindEvents();
  restoreDraft();
  updateTotals();
  updateWizard();
});


function renderKeySelects() {
  ["originalKey", "suggestedKey"].forEach(id => {
    const select = qs(`#${id}`);
    if (!select) return;

    const placeholder = select.querySelector("option")?.outerHTML || `<option value="">Selecione</option>`;
    select.innerHTML = placeholder + musicalKeys.map(group => `
      <optgroup label="${group.group}">
        ${group.values.map(key => `<option value="${escapeHtml(key)}">${escapeHtml(key)}</option>`).join("")}
      </optgroup>
    `).join("");
  });
}

function renderMoments() {
  qs("#moments").innerHTML = moments.map((moment, index) => `
    <label class="check-item">
      <input type="checkbox" name="moments" value="${escapeHtml(moment)}" id="moment-${index}" />
      <span>${moment}</span>
    </label>
  `).join("");
}

function renderEliminatory() {
  qs("#eliminatoryList").innerHTML = eliminatoryCriteria.map((item, index) => `
    <label class="check-item">
      <input type="checkbox" name="eliminatory" value="${escapeHtml(item)}" id="elim-${index}" />
      <span>${item}</span>
    </label>
  `).join("");
}

function renderScoreCards() {
  qs("#scoreCards").innerHTML = scoreCriteria.map(c => `
    <article class="score-card">
      <div>
        <b>${c.label}</b>
      </div>
      <label>Avaliação
        <select class="score-input" data-id="${c.id}" aria-label="Avaliação para ${c.label}">
          <option value="">Selecione</option>
          ${[0,1,2,3,4,5].map(n => `<option value="${n}">${scoreLabel(n)}</option>`).join("")}
        </select>
      </label>
      <div class="score-result" id="result-${c.id}">0</div>
      <label>Comentário
        <input class="score-note" data-note="${c.id}" placeholder="Justificativa breve" />
      </label>
    </article>
  `).join("");
}

function renderDecisions() {
  qs("#decisionList").innerHTML = decisions.map((decision, index) => `
    <label class="radio-item">
      <input type="radio" name="finalDecision" value="${escapeHtml(decision)}" ${index === 0 ? "checked" : ""} />
      <span>${decision}</span>
    </label>
  `).join("");
}

function bindEvents() {
  qsa(".step button").forEach(btn => {
    btn.addEventListener("click", () => {
      const step = Number(btn.closest(".step").dataset.step);
      if (step <= maxUnlockedStep) goToStep(step, false);
      else showMessage("Conclua a etapa atual antes de acessar esta parte da avaliação.");
    });
  });

  qs("#nextBtn").addEventListener("click", nextStep);
  qs("#prevBtn").addEventListener("click", () => currentStep > 1 && goToStep(currentStep - 1, false));
  qs("#btnAnalyze").addEventListener("click", analyzeLyrics);
  qs("#btnPrint").addEventListener("click", () => { unlockAndGo(5); setTimeout(() => window.print(), 150); });
  qs("#btnResetTop").addEventListener("click", resetAll);
  qs("#btnCopy").addEventListener("click", copyReport);
  qs("#btnExport").addEventListener("click", exportJson);
  qs("#btnImport").addEventListener("click", () => qs("#importFile").click());
  qs("#importFile").addEventListener("change", importEvaluation);
  qs("#btnPdf").addEventListener("click", generatePdf);
  qs("#btnReset").addEventListener("click", resetAll);

  qs("#evaluationForm").addEventListener("input", () => { updateTotals(); saveDraft(); clearMessage(); });
  qs("#evaluationForm").addEventListener("change", () => { updateEliminatoryStatus(); updateTotals(); saveDraft(); clearMessage(); });
}

function nextStep() {
  if (!validateCurrentStep()) return;

  if (currentStep === 2 && hasEliminatory()) {
    maxUnlockedStep = 5;
    unlockAndGo(5);
    return;
  }

  if (currentStep === 4) {
    unlockAndGo(5);
    return;
  }

  unlockAndGo(currentStep + 1);
}

function unlockAndGo(step) {
  maxUnlockedStep = Math.max(maxUnlockedStep, step);
  goToStep(step, true);
}

function goToStep(step) {
  currentStep = step;
  qsa(".screen").forEach(s => s.classList.toggle("active", Number(s.dataset.screen) === currentStep));
  if (currentStep === 5) generateReport();
  updateEliminatoryStatus();
  updateWizard();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateWizard() {
  qsa(".step").forEach(item => {
    const step = Number(item.dataset.step);
    item.classList.toggle("active", step === currentStep);
    item.classList.toggle("done", step < currentStep || (step < maxUnlockedStep && step !== currentStep));
    item.classList.toggle("locked", step > maxUnlockedStep);
  });

  qs("#progressLabel").textContent = `Etapa ${currentStep} de 5`;
  qs("#progressBar").style.width = `${((currentStep - 1) / 4) * 100}%`;
  qs("#prevBtn").style.visibility = currentStep === 1 ? "hidden" : "visible";
  qs("#nextBtn").textContent = currentStep === 4 ? "Gerar laudo" : "Avançar";
  qs("#nextBtn").style.display = currentStep === 5 ? "none" : "inline-flex";
}

function validateCurrentStep() {
  if (currentStep === 1) {
    const missing = [];
    if (!valueOf("songName")) missing.push("nome da música");
    if (!valueOf("artist")) missing.push("artista/autor/versão");
    if (!valueOf("lyrics")) missing.push("letra da música");
    if (missing.length) {
      showMessage(`Preencha ${missing.join(", ")} para avançar.`);
      return false;
    }
  }

  if (currentStep === 3) {
    const pending = scoreCriteria.filter(c => !qs(`.score-input[data-id="${c.id}"]`).value);
    if (pending.length) {
      showMessage("Selecione uma nota para todos os critérios antes de avançar.");
      return false;
    }
  }

  if (currentStep === 4) {
    const decision = qs("input[name='finalDecision']:checked");
    if (!decision) {
      showMessage("Selecione a decisão final antes de gerar o laudo.");
      return false;
    }
  }

  clearMessage();
  return true;
}

function hasEliminatory() {
  return getCheckedValues("eliminatory").length > 0;
}

function updateEliminatoryStatus() {
  const checked = getCheckedValues("eliminatory");
  const message = qs("#blockedMessage");

  if (checked.length > 0) {
    message.classList.remove("hidden");
    message.innerHTML = `Avaliação interrompida caso avance. Foram marcados ${checked.length} critério(s) eliminatório(s):<ul>${checked.map(i => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
  } else {
    message.classList.add("hidden");
    message.innerHTML = "";
  }
}

function updateTotals() {
  let total = 0;
  scoreCriteria.forEach(c => {
    const input = qs(`.score-input[data-id="${c.id}"]`);
    const note = input?.value === "" ? 0 : Number(input.value);
    const result = note * c.weight;
    total += result;
    const cell = qs(`#result-${c.id}`);
    if (cell) cell.textContent = result;
  });

  const classInfo = classify(total);
  qs("#totalScore").textContent = total;
  qs("#classificationCell").textContent = `${classInfo.classification} — ${classInfo.recommendation}`;
  qs("#heroScore").textContent = `${total}/60`;
  qs("#heroClass").textContent = classInfo.classification;
  qs("#heroBar").style.width = `${Math.min(100, (total / 60) * 100)}%`;
}

function classify(score) {
  if (score >= 51) return { classification: "Altamente congregacional", recommendation: "Prioridade no repertório.", color: "green" };
  if (score >= 42) return { classification: "Congregacional", recommendation: "Pode ser usada normalmente no culto.", color: "green" };
  if (score >= 33) return { classification: "Parcialmente congregacional", recommendation: "Usar com cuidado ou em momentos específicos.", color: "yellow" };
  if (score >= 24) return { classification: "Pouco congregacional", recommendation: "Evitar como música principal.", color: "yellow" };
  return { classification: "Não congregacional", recommendation: "Não recomendada para o culto congregacional.", color: "red" };
}

function analyzeLyrics() {
  const originalLyrics = valueOf("lyrics");
  const lyrics = normalize(originalLyrics);
  const box = qs("#autoAnalysis");

  if (!lyrics.trim()) {
    box.className = "auto-analysis empty";
    box.textContent = "Cole a letra da música para realizar a análise.";
    return;
  }

  const analysisGroups = [
    {
      id: "divine",
      label: "Termos ligados a Deus/Cristo/fé",
      description: "Indicam foco vertical, adoração, cristologia, salvação ou atributos divinos.",
      words: ["deus", "senhor", "jesus", "cristo", "espirito", "pai", "cordeiro", "salvador", "rei", "santo", "graca", "cruz", "sangue", "ressurreicao", "salvacao"]
    },
    {
      id: "human",
      label: "Termos de foco humano/experiência pessoal",
      description: "Ajudam a perceber se a letra está excessivamente centrada no eu, nos sentimentos ou nas conquistas pessoais.",
      words: ["eu", "meu", "minha", "mim", "quero", "sinto", "sonho", "vitoria", "promessa", "conquista"]
    },
    {
      id: "biblical",
      label: "Termos bíblicos/doutrinários reconhecidos",
      description: "Sugerem densidade bíblica, doutrinária ou linguagem teológica explícita.",
      words: ["santo", "graca", "pecado", "perdao", "cruz", "salvacao", "redencao", "misericordia", "fe", "gloria", "adoracao", "louvor"]
    }
  ];

  const lineMatches = findTermsByLine(originalLyrics, analysisGroups);
  const divineTerms = lineMatches.totals.divine || 0;
  const humanTerms = lineMatches.totals.human || 0;
  const biblicalTerms = lineMatches.totals.biblical || 0;
  const lineCount = lyrics.split(/\n+/).filter(Boolean).length;
  const uniqueLines = new Set(lyrics.split(/\n+/).map(l => l.trim()).filter(Boolean)).size;
  const repetitionRate = lineCount ? Math.round((1 - uniqueLines / lineCount) * 100) : 0;

  const suggestions = [];
  suggestions.push(divineTerms >= humanTerms ? "A letra parece ter foco predominante em Deus/Cristo." : "A letra apresenta muitos termos em primeira pessoa; verifique se o foco não está excessivamente na experiência humana.");
  suggestions.push(biblicalTerms >= 4 ? "Há presença de vocabulário bíblico/teológico." : "Há pouca ocorrência de vocabulário bíblico/teológico explícito; avalie a clareza doutrinária.");
  suggestions.push(repetitionRate > 55 ? "A repetição é alta; pode favorecer memorização, mas também pode reduzir densidade de conteúdo." : "A repetição não parece excessiva.");
  suggestions.push(lineCount <= 40 ? "A estrutura parece curta o suficiente para uso congregacional." : "A letra é longa; avalie se a congregação conseguirá acompanhar.");

  box.className = "auto-analysis";
  box.innerHTML = `
    <strong>Resumo automático</strong>
    <ul>
      <li>Termos ligados a Deus/Cristo/fé: <b>${divineTerms}</b></li>
      <li>Termos de foco humano/experiência pessoal: <b>${humanTerms}</b></li>
      <li>Termos bíblicos/doutrinários reconhecidos: <b>${biblicalTerms}</b></li>
      <li>Linhas: <b>${lineCount}</b> | Repetição aproximada: <b>${repetitionRate}%</b></li>
    </ul>
    <strong>Sugestões para o avaliador</strong>
    <ul>${suggestions.map(s => `<li>${s}</li>`).join("")}</ul>
    <strong>Termos encontrados por linha</strong>
    ${renderTermOccurrences(lineMatches)}
  `;

  suggestScores({ divineTerms, humanTerms, biblicalTerms, repetitionRate, lineCount });
  updateTotals();
  saveDraft();
}

function suggestScores(metrics) {
  setScore("biblicalClarity", clamp(Math.round(metrics.biblicalTerms / 2), 1, 5));
  setScore("godFocus", metrics.divineTerms >= metrics.humanTerms ? 4 : 2);
  setScore("simpleStructure", metrics.lineCount <= 35 ? 4 : 3);
  setScore("publicWorshipFit", metrics.divineTerms > 0 ? 4 : 2);
}

function setScore(id, value) {
  const input = qs(`.score-input[data-id="${id}"]`);
  if (input) input.value = value;
}

function generateReport() {
  const data = collectData();
  const blocked = data.eliminatory.length > 0;
  const classInfo = blocked ? { classification: "Não recomendada", recommendation: "A avaliação foi interrompida por critério eliminatório.", color: "red" } : classify(data.totalScore);

  const scoreRows = scoreCriteria.map(c => {
    const item = data.scores[c.id];
    return `<tr><td>${c.label}</td><td>${escapeHtml(item.noteLabel)}</td><td>${item.result}</td><td>${escapeHtml(item.noteText || "-")}</td></tr>`;
  }).join("");

  qs("#report").innerHTML = `
    <div class="report-cover">
      <div class="report-brand">
        <span>LS</span>
        <div>
          <strong>LouvorScore</strong>
          <small>Laudo de Avaliação de Música Congregacional</small>
        </div>
      </div>
      <div class="report-date">${escapeHtml(data.evaluationDate || "Data não informada")}</div>
    </div>

    <div class="report-summary">
      <div>
        <span>Música avaliada</span>
        <strong>${escapeHtml(data.songName || "Não informada")}</strong>
        <small>${escapeHtml(data.artist || "Artista/autor não informado")}</small>
      </div>
      <div class="report-score-box">
        <span>Pontuação</span>
        <strong>${blocked ? "—" : `${data.totalScore}/60`}</strong>
        <small>${escapeHtml(classInfo.classification)}</small>
      </div>
    </div>

    <section class="report-section">
      <h3>Identificação</h3>
      <div class="report-grid">
        <p><b>Tom original</b><span>${escapeHtml(data.originalKey || "Não informado")}</span></p>
        <p><b>Tom sugerido</b><span>${escapeHtml(data.suggestedKey || "Não informado")}</span></p>
        <p><b>Responsável</b><span>${escapeHtml(data.evaluator || "Não informado")}</span></p>
        <p><b>Momento do culto</b><span>${data.moments.length ? data.moments.map(escapeHtml).join(", ") : "Não informado"}</span></p>
      </div>
    </section>

    <section class="report-section report-result">
      <h3>Resultado final</h3>
      <p><span class="badge ${classInfo.color}">${classInfo.classification}</span></p>
      <p><b>Uso recomendado:</b> ${escapeHtml(classInfo.recommendation)}</p>
    </section>

    <section class="report-section report-lyrics">
      <h3>Letra da música</h3>
      <p>${formatText(data.lyrics || "Letra não informada.")}</p>
    </section>

    ${blocked ? `
      <section class="report-section">
        <h3>Critérios eliminatórios marcados</h3>
        <ul>${data.eliminatory.map(i => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
        <p><b>Decisão final sugerida:</b> Não recomendada para canto congregacional.</p>
      </section>
    ` : `
      <section class="report-section">
        <h3>Pontuação por critério</h3>
        <table>
          <thead><tr><th>Critério</th><th>Avaliação</th><th>Resultado</th><th>Comentário</th></tr></thead>
          <tbody>${scoreRows}</tbody>
          <tfoot><tr><td colspan="2">Pontuação total</td><td>${data.totalScore}/60</td><td>${classInfo.classification}</td></tr></tfoot>
        </table>
        <p><b>Decisão final:</b> ${escapeHtml(data.finalDecision || "Não informada")}</p>
      </section>
    `}

    <section class="report-section">
      <h3>Observações da avaliação</h3>
      <p>${formatText(data.observations || "Sem observações registradas.")}</p>
    </section>

    <section class="report-section">
      <h3>Parecer resumido</h3>
      <p>${formatText(data.summaryOpinion || buildDefaultOpinion(data, blocked, classInfo))}</p>
    </section>

    <div class="report-signatures">
      <p><span></span><b>Responsável pela avaliação</b></p>
      <p><span></span><b>Coordenação do ministério</b></p>
    </div>
  `;
}

function buildDefaultOpinion(data, blocked, classInfo) {
  if (blocked) {
    return "A música não é recomendada para canto congregacional nesta avaliação, pois apresentou um ou mais critérios eliminatórios.";
  }
  return `A música recebeu ${data.totalScore} de 60 pontos, sendo classificada como ${classInfo.classification}. ${classInfo.recommendation}`;
}

function collectData() {
  const scores = {};
  let totalScore = 0;

  scoreCriteria.forEach(c => {
    const input = qs(`.score-input[data-id="${c.id}"]`);
    const raw = input?.value || "";
    const note = raw === "" ? 0 : Number(raw);
    const result = note * c.weight;
    const noteText = qs(`.score-note[data-note="${c.id}"]`)?.value || "";
    scores[c.id] = { note, noteLabel: raw === "" ? "Não pontuado" : scoreLabel(note), result, noteText };
    totalScore += result;
  });

  return {
    appName: "LouvorScore",
    songName: valueOf("songName"),
    artist: valueOf("artist"),
    originalKey: valueOf("originalKey"),
    suggestedKey: valueOf("suggestedKey"),
    evaluator: valueOf("evaluator"),
    evaluationDate: valueOf("evaluationDate"),
    lyrics: valueOf("lyrics"),
    moments: getCheckedValues("moments"),
    eliminatory: getCheckedValues("eliminatory"),
    scores,
    totalScore,
    observations: valueOf("observations"),
    summaryOpinion: valueOf("summaryOpinion"),
    finalDecision: qs("input[name='finalDecision']:checked")?.value || ""
  };
}

function valueOf(id) {
  return qs(`#${id}`)?.value.trim() || "";
}

function getCheckedValues(name) {
  return qsa(`input[name="${name}"]:checked`).map(i => i.value);
}

function copyReport() {
  generateReport();
  const text = qs("#report").innerText;
  navigator.clipboard.writeText(text).then(() => showMessage("Laudo copiado para a área de transferência.", "success"));
}

function generatePdf() {
  generateReport();
  document.body.classList.add("printing-report");
  const originalTitle = document.title;
  const data = collectData();
  document.title = `Laudo LouvorScore - ${data.songName || "Música"}`;
  setTimeout(() => {
    window.print();
    document.title = originalTitle;
    setTimeout(() => document.body.classList.remove("printing-report"), 500);
  }, 120);
}

function exportJson() {
  const data = collectData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `louvor-score-${slugify(data.songName || "musica")}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importEvaluation(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      validateImportedData(data);

      if (!confirm("Deseja importar esta avaliação? Os dados atuais serão substituídos.")) {
        event.target.value = "";
        return;
      }

      applyEvaluationData(data);
      localStorage.setItem(APP_STORAGE_KEY, JSON.stringify({ ...collectData(), currentStep, maxUnlockedStep }));
      generateReport();
      showMessage(`Avaliação importada com sucesso: ${data.songName || "música sem nome"}.`, "success");
    } catch (err) {
      console.error(err);
      showMessage("Não foi possível importar o arquivo. Verifique se é um JSON exportado pelo LouvorScore.");
    } finally {
      event.target.value = "";
    }
  };
  reader.onerror = () => {
    showMessage("Não foi possível ler o arquivo selecionado.");
    event.target.value = "";
  };
  reader.readAsText(file, "utf-8");
}

function validateImportedData(data) {
  if (!data || typeof data !== "object") throw new Error("Arquivo inválido.");
  const hasBasicFields = "songName" in data && "artist" in data && "lyrics" in data;
  const hasScores = data.scores && typeof data.scores === "object";
  if (!hasBasicFields || !hasScores) throw new Error("Formato incompatível com o LouvorScore.");
}

function applyEvaluationData(data) {
  qs("#evaluationForm").reset();

  ["songName","artist","originalKey","suggestedKey","evaluator","evaluationDate","lyrics","observations","summaryOpinion"].forEach(id => {
    const field = qs(`#${id}`);
    if (field) field.value = data[id] || "";
  });

  if (!valueOf("evaluationDate")) qs("#evaluationDate").valueAsDate = new Date();

  restoreChecks("moments", Array.isArray(data.moments) ? data.moments : []);
  restoreChecks("eliminatory", Array.isArray(data.eliminatory) ? data.eliminatory : []);

  scoreCriteria.forEach(c => {
    const item = data.scores?.[c.id] || {};
    const scoreSelect = qs(`.score-input[data-id="${c.id}"]`);
    const noteInput = qs(`.score-note[data-note="${c.id}"]`);
    if (scoreSelect) {
      const note = item.note ?? "";
      scoreSelect.value = [0,1,2,3,4,5].includes(Number(note)) ? String(note) : "";
    }
    if (noteInput) noteInput.value = item.noteText || "";
  });

  qsa("input[name='finalDecision']").forEach(input => { input.checked = input.value === data.finalDecision; });
  if (!qs("input[name='finalDecision']:checked")) {
    const defaultDecision = qs("input[name='finalDecision']");
    if (defaultDecision) defaultDecision.checked = true;
  }

  qs("#autoAnalysis").className = "auto-analysis empty";
  qs("#autoAnalysis").textContent = "Avaliação importada. Clique em “Analisar letra” caso deseje refazer a análise assistida.";

  maxUnlockedStep = 5;
  currentStep = 5;
  updateEliminatoryStatus();
  updateTotals();
  goToStep(5);
}

function resetAll() {
  if (!confirm("Deseja iniciar uma nova avaliação? Os dados atuais serão apagados.")) return;
  localStorage.removeItem(APP_STORAGE_KEY);
  qs("#evaluationForm").reset();
  qs("#evaluationDate").valueAsDate = new Date();
  qs("#autoAnalysis").className = "auto-analysis empty";
  qs("#autoAnalysis").textContent = "A análise aparecerá aqui após clicar em “Analisar letra”.";
  currentStep = 1;
  maxUnlockedStep = 1;
  updateTotals();
  goToStep(1);
}

function saveDraft() {
  localStorage.setItem(APP_STORAGE_KEY, JSON.stringify({ ...collectData(), currentStep, maxUnlockedStep }));
}

function restoreDraft() {
  const raw = localStorage.getItem(APP_STORAGE_KEY);
  if (!raw) return;

  try {
    const data = JSON.parse(raw);
    ["songName","artist","originalKey","suggestedKey","evaluator","evaluationDate","lyrics","observations","summaryOpinion"].forEach(id => {
      if (data[id]) qs(`#${id}`).value = data[id];
    });

    restoreChecks("moments", data.moments || []);
    restoreChecks("eliminatory", data.eliminatory || []);

    if (data.scores) {
      Object.entries(data.scores).forEach(([id, item]) => {
        if (item.noteLabel !== "Não pontuado") setScore(id, item.note);
        const noteInput = qs(`.score-note[data-note="${id}"]`);
        if (noteInput) noteInput.value = item.noteText || "";
      });
    }

    const decision = qsa("input[name='finalDecision']").find(i => i.value === data.finalDecision);
    if (decision) decision.checked = true;
    currentStep = Math.min(Number(data.currentStep || 1), 5);
    maxUnlockedStep = Math.max(Number(data.maxUnlockedStep || 1), currentStep);
    goToStep(currentStep);
  } catch (err) {
    console.warn("Não foi possível restaurar o rascunho.", err);
  }
}

function restoreChecks(name, values) {
  qsa(`input[name="${name}"]`).forEach(input => { input.checked = values.includes(input.value); });
}

function showMessage(text, type = "warning") {
  const box = qs("#formMessage");
  box.textContent = text;
  box.classList.remove("hidden");
  box.style.background = type === "success" ? "#ecfdf5" : "#fff7ed";
  box.style.borderColor = type === "success" ? "#bbf7d0" : "#fed7aa";
  box.style.color = type === "success" ? "#065f46" : "#7c2d12";
}

function clearMessage() { qs("#formMessage").classList.add("hidden"); }
function normalize(text) { return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function countMatches(text, words) { return words.reduce((total, word) => total + (text.match(new RegExp(`\\b${word}\\b`, "g")) || []).length, 0); }


function findTermsByLine(originalText, groups) {
  const lines = originalText.replace(/\r/g, "").split("\n");
  const totals = {};
  const terms = {};
  const rows = [];

  groups.forEach(group => {
    totals[group.id] = 0;
    terms[group.id] = {};
  });

  lines.forEach((rawLine, index) => {
    const cleanLine = rawLine.trim();
    if (!cleanLine) return;

    const normalizedLine = normalize(cleanLine);
    const foundGroups = [];

    groups.forEach(group => {
      const foundTerms = [];

      group.words.forEach(word => {
        const pattern = new RegExp(`\\b${escapeRegex(normalize(word))}\\b`, "g");
        const matches = normalizedLine.match(pattern) || [];

        if (matches.length) {
          totals[group.id] += matches.length;
          terms[group.id][word] = (terms[group.id][word] || 0) + matches.length;
          foundTerms.push({ term: word, count: matches.length });
        }
      });

      if (foundTerms.length) {
        foundGroups.push({
          id: group.id,
          label: group.label,
          description: group.description,
          terms: foundTerms
        });
      }
    });

    if (foundGroups.length) {
      rows.push({
        lineNumber: index + 1,
        text: cleanLine,
        groups: foundGroups
      });
    }
  });

  return { groups, totals, terms, rows };
}

function renderTermOccurrences(analysis) {
  const summary = analysis.groups.map(group => {
    const entries = Object.entries(analysis.terms[group.id] || {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return `
      <article class="term-group-card">
        <h4>${escapeHtml(group.label)} <span>${analysis.totals[group.id] || 0}</span></h4>
        <p>${escapeHtml(group.description)}</p>
        ${entries.length ? `<div class="term-chip-list">${entries.map(([term, count]) => `<span>${escapeHtml(term)} <b>${count}</b></span>`).join("")}</div>` : `<em>Nenhum termo encontrado nesta categoria.</em>`}
      </article>
    `;
  }).join("");

  if (!analysis.rows.length) {
    return `
      <div class="term-detail">
        <div class="term-summary-grid">${summary}</div>
        <p class="analysis-note">Nenhum dos termos cadastrados foi localizado linha a linha. Revise manualmente a letra e considere ampliar os termos de análise.</p>
      </div>
    `;
  }

  const rows = analysis.rows.map(row => `
    <tr>
      <td><b>${row.lineNumber}</b></td>
      <td>${escapeHtml(row.text)}</td>
      <td>
        ${row.groups.map(group => `
          <div class="line-term-group">
            <strong>${escapeHtml(group.label)}</strong>
            <div class="term-chip-list compact">${group.terms.map(item => `<span>${escapeHtml(item.term)} <b>${item.count}</b></span>`).join("")}</div>
          </div>
        `).join("")}
      </td>
    </tr>
  `).join("");

  return `
    <div class="term-detail">
      <div class="term-summary-grid">${summary}</div>
      <div class="analysis-table-wrap">
        <table class="term-lines-table">
          <thead>
            <tr>
              <th>Linha</th>
              <th>Trecho da letra</th>
              <th>Termos encontrados</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="analysis-note">Observação: a análise identifica apenas termos cadastrados no sistema. Ela apoia a avaliação, mas não substitui a leitura teológica e pastoral da letra.</p>
    </div>
  `;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function formatText(text) { return escapeHtml(text).replace(/\n/g, "<br>"); }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char])); }
function slugify(value) { return normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
