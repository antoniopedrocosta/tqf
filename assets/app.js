(function () {
  "use strict";

  var CHAPTERS = window.QF_CHAPTERS || [];
  var STORAGE_PREFIX = "qf:";

  function storageKey(parts) {
    return STORAGE_PREFIX + parts.join(":");
  }

  function getItem(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function setItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* storage unavailable (private mode, quota) — fail silently */
    }
  }

  function removeKeysWithPrefix(prefix) {
    try {
      var toRemove = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0) toRemove.push(k);
      }
      toRemove.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* ignore */ }
  }

  function slugify(title) {
    return title
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function nl2br(s) {
    return escapeHtml(s).replace(/\n/g, "<br>");
  }

  function truncate(s, n) {
    s = String(s);
    if (s.length <= n) return s;
    return s.slice(0, n - 1).replace(/\s+$/, "") + "…";
  }

  // ---------- i18n ----------
  // Only interface chrome is translated here (buttons, headers, notices).
  // Book content (chapters, exercises, checklists, references, the two
  // assistants) lives only in data.js in Portuguese until a translated
  // manuscript exists. When it does: generate window.QF_CHAPTERS_EN /
  // window.QF_CHAPTERS_ES with the same extraction script, and the site
  // will pick them up automatically (see chaptersForLang below).

  var UI_STRINGS = {
    pt: {
      appSubtitle: "Caderno de campo interativo",
      progressLabel: "{pct}% da checklist concluída ({done}/{total} itens)",
      navMapLabel: "O meu desenho de investigação",
      exportMdBtn: "Exportar as minhas respostas (texto)",
      exportJsonBtn: "Guardar progresso (ficheiro)",
      importJsonBtn: "Carregar progresso",
      resetBtn: "Limpar tudo",
      resetConfirm: "Isto apaga todas as respostas e checklists guardadas neste navegador. Continuar?",
      importConfirm: "Isto substitui o progresso atual guardado neste navegador pelo ficheiro carregado. Continuar?",
      importSuccess: "Progresso carregado com sucesso.",
      importError: "Não foi possível ler este ficheiro. Verifica se é um ficheiro exportado por este site.",
      sectionExercises: "Exercícios práticos",
      sectionChecklist: "Checklist rápido",
      sectionReferences: "Referências",
      exercisePlaceholder: "Escreve aqui a tua resposta...",
      savedHint: "Guardado neste navegador.",
      footerText: "Baseado no livro The Qualitative Farmer, de António Pedro Costa. As respostas ficam guardadas apenas neste navegador — nada é enviado para qualquer servidor.",
      translationNotice: "A tradução deste conteúdo ainda não está disponível — a mostrar em português.",
      sidebarChaptersNotice: "",
      mapKicker: "Síntese final",
      mapIntro: "Este mapa reúne, num único esquema, as escolhas e respostas que foste registando ao longo do livro — o paradigma, a questão, a abordagem, as fontes, o critério de saturação e o plano de disseminação. Falta alguma coisa? Completa o exercício correspondente e volta aqui.",
      mapNodeParadigmTitle: "Paradigma",
      mapNodeQuestionTitle: "Questão de investigação",
      mapNodeApproachTitle: "Abordagem metodológica",
      mapNodeSourcesTitle: "Fontes e métodos (consórcio)",
      mapNodeSaturationTitle: "Critério de saturação",
      mapNodeDisseminationTitle: "Plano de disseminação",
      mapEmptyNode: "Ainda não preenchido.",
      mapGoFillBtn: "Preencher agora →",
      mapEditBtn: "Editar esta resposta →",
      mapPrintBtn: "Imprimir / guardar como PDF",
      mapParadigmResultPositivist: "Positivista",
      mapParadigmResultInterpretive: "Interpretativista / construtivista",
      mapParadigmResultMixed: "Ainda por clarificar",
      exportMdHeader: "# The Qualitative Farmer — as minhas respostas",
      exportMdExportedAt: "Exportado em",
      exportMdNoAnswer: "_(sem resposta)_",
      exportMdChecklist: "Checklist:",
      navHomeLabel: "Capa",
      homeKicker: "Investigação qualitativa",
      homeTagline: "Metáforas da agricultura biológica para compreender a investigação qualitativa",
      homeAuthor: "António Pedro Costa",
      homeIntro: "The Qualitative Farmer usa a agricultura biológica como metáfora para pensar a investigação qualitativa do início ao fim — da escolha do paradigma e da pergunta de investigação, até à recolha, à análise e à partilha dos resultados. Cada capítulo é o seu próprio terreno: paradigmas, abordagens metodológicas, triangulação de fontes, trabalho de campo, saturação de dados, inteligência artificial na análise, e disseminação.",
      homeIntro2: "Este Caderno de Campo Digital acompanha o livro capítulo a capítulo, com exercícios práticos, checklists e dois assistentes interativos para apoiar as tuas próprias decisões metodológicas — e termina com um esquema que junta, num só lugar, o desenho de investigação que foste construindo ao longo da leitura.",
      homeCtaStart: "Começar a leitura →",
      homeCtaMap: "Ver o meu esquema de investigação",
      locale: "pt-PT"
    },
    en: {
      appSubtitle: "Interactive field notebook",
      progressLabel: "{pct}% of checklist complete ({done}/{total} items)",
      navMapLabel: "My research design",
      exportMdBtn: "Export my answers (text)",
      exportJsonBtn: "Save progress (file)",
      importJsonBtn: "Load progress",
      resetBtn: "Clear everything",
      resetConfirm: "This deletes all answers and checklists saved in this browser. Continue?",
      importConfirm: "This replaces the progress currently saved in this browser with the loaded file. Continue?",
      importSuccess: "Progress loaded successfully.",
      importError: "Couldn't read this file. Check that it was exported from this site.",
      sectionExercises: "Practical exercises",
      sectionChecklist: "Quick checklist",
      sectionReferences: "References",
      exercisePlaceholder: "Write your answer here...",
      savedHint: "Saved in this browser.",
      footerText: "Based on the book The Qualitative Farmer, by António Pedro Costa. Answers are saved only in this browser — nothing is sent to any server.",
      translationNotice: "The translation of this content isn't available yet — showing it in Portuguese.",
      sidebarChaptersNotice: "Chapters are only available in Portuguese for now.",
      mapKicker: "Final synthesis",
      mapIntro: "This map brings together, in a single diagram, the choices and answers you've recorded throughout the book — the paradigm, the question, the approach, the sources, the saturation criterion, and the dissemination plan. Missing something? Complete the matching exercise and come back here.",
      mapNodeParadigmTitle: "Paradigm",
      mapNodeQuestionTitle: "Research question",
      mapNodeApproachTitle: "Methodological approach",
      mapNodeSourcesTitle: "Data sources and methods",
      mapNodeSaturationTitle: "Saturation criterion",
      mapNodeDisseminationTitle: "Dissemination plan",
      mapEmptyNode: "Not filled in yet.",
      mapGoFillBtn: "Fill in now →",
      mapEditBtn: "Edit this answer →",
      mapPrintBtn: "Print / save as PDF",
      mapParadigmResultPositivist: "Positivist",
      mapParadigmResultInterpretive: "Interpretivist / constructivist",
      mapParadigmResultMixed: "Still to be clarified",
      exportMdHeader: "# The Qualitative Farmer — my answers",
      exportMdExportedAt: "Exported on",
      exportMdNoAnswer: "_(no answer)_",
      exportMdChecklist: "Checklist:",
      navHomeLabel: "Cover",
      homeKicker: "Qualitative research",
      homeTagline: "Organic farming metaphors for understanding qualitative research",
      homeAuthor: "António Pedro Costa",
      homeIntro: "The Qualitative Farmer uses organic farming as a metaphor for thinking through qualitative research from start to finish — from choosing a paradigm and a research question, to data collection, analysis, and sharing results. Each chapter is its own plot of land: paradigms, methodological approaches, triangulating sources, fieldwork, data saturation, AI-assisted analysis, and dissemination.",
      homeIntro2: "This Digital Field Notebook follows the book chapter by chapter, with practical exercises, checklists, and two interactive assistants to support your own methodological decisions — and ends with a diagram that brings together, in one place, the research design you've built along the way.",
      homeCtaStart: "Start reading →",
      homeCtaMap: "See my research design",
      locale: "en-GB"
    },
    es: {
      appSubtitle: "Cuaderno de campo interactivo",
      progressLabel: "{pct}% de la checklist completada ({done}/{total} ítems)",
      navMapLabel: "Mi diseño de investigación",
      exportMdBtn: "Exportar mis respuestas (texto)",
      exportJsonBtn: "Guardar progreso (archivo)",
      importJsonBtn: "Cargar progreso",
      resetBtn: "Borrar todo",
      resetConfirm: "Esto borra todas las respuestas y checklists guardadas en este navegador. ¿Continuar?",
      importConfirm: "Esto sustituye el progreso actualmente guardado en este navegador por el archivo cargado. ¿Continuar?",
      importSuccess: "Progreso cargado con éxito.",
      importError: "No se pudo leer este archivo. Comprueba que fue exportado por este sitio.",
      sectionExercises: "Ejercicios prácticos",
      sectionChecklist: "Checklist rápido",
      sectionReferences: "Referencias",
      exercisePlaceholder: "Escribe aquí tu respuesta...",
      savedHint: "Guardado en este navegador.",
      footerText: "Basado en el libro The Qualitative Farmer, de António Pedro Costa. Las respuestas se guardan solo en este navegador — nada se envía a ningún servidor.",
      translationNotice: "La traducción de este contenido todavía no está disponible — se muestra en portugués.",
      sidebarChaptersNotice: "Por ahora, los capítulos solo están disponibles en portugués.",
      mapKicker: "Síntesis final",
      mapIntro: "Este mapa reúne, en un único esquema, las decisiones y respuestas que has ido registrando a lo largo del libro — el paradigma, la pregunta, el enfoque, las fuentes, el criterio de saturación y el plan de difusión. ¿Falta algo? Completa el ejercicio correspondiente y vuelve aquí.",
      mapNodeParadigmTitle: "Paradigma",
      mapNodeQuestionTitle: "Pregunta de investigación",
      mapNodeApproachTitle: "Enfoque metodológico",
      mapNodeSourcesTitle: "Fuentes y métodos",
      mapNodeSaturationTitle: "Criterio de saturación",
      mapNodeDisseminationTitle: "Plan de difusión",
      mapEmptyNode: "Todavía sin completar.",
      mapGoFillBtn: "Completar ahora →",
      mapEditBtn: "Editar esta respuesta →",
      mapPrintBtn: "Imprimir / guardar como PDF",
      mapParadigmResultPositivist: "Positivista",
      mapParadigmResultInterpretive: "Interpretativista / construccionista",
      mapParadigmResultMixed: "Todavía por aclarar",
      exportMdHeader: "# The Qualitative Farmer — mis respuestas",
      exportMdExportedAt: "Exportado el",
      exportMdNoAnswer: "_(sin respuesta)_",
      exportMdChecklist: "Checklist:",
      navHomeLabel: "Portada",
      homeKicker: "Investigación cualitativa",
      homeTagline: "Metáforas de la agricultura biológica para comprender la investigación cualitativa",
      homeAuthor: "António Pedro Costa",
      homeIntro: "The Qualitative Farmer usa la agricultura biológica como metáfora para pensar la investigación cualitativa de principio a fin — desde elegir un paradigma y una pregunta de investigación, hasta la recolección, el análisis y la difusión de resultados. Cada capítulo es su propio terreno: paradigmas, enfoques metodológicos, triangulación de fuentes, trabajo de campo, saturación de datos, IA en el análisis y difusión.",
      homeIntro2: "Este Cuaderno de Campo Digital acompaña el libro capítulo a capítulo, con ejercicios prácticos, checklists y dos asistentes interactivos para apoyar tus propias decisiones metodológicas — y termina con un esquema que reúne, en un solo lugar, el diseño de investigación que has ido construyendo a lo largo de la lectura.",
      homeCtaStart: "Empezar a leer →",
      homeCtaMap: "Ver mi diseño de investigación",
      locale: "es-ES"
    }
  };

  function getLang() {
    var l = getItem(storageKey(["lang"]), "pt");
    return UI_STRINGS[l] ? l : "pt";
  }

  function setLang(lang) {
    if (!UI_STRINGS[lang]) return;
    setItem(storageKey(["lang"]), lang);
  }

  function t(key, vars) {
    var lang = getLang();
    var dict = UI_STRINGS[lang] || UI_STRINGS.pt;
    var str = dict[key] !== undefined ? dict[key] : UI_STRINGS.pt[key];
    if (str === undefined) return "";
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace("{" + k + "}", vars[k]);
      });
    }
    return str;
  }

  function chaptersForLang(lang) {
    var key = "QF_CHAPTERS_" + lang.toUpperCase();
    return (window[key] && window[key].length) ? window[key] : CHAPTERS;
  }

  function hasChapterTranslation(lang) {
    var key = "QF_CHAPTERS_" + lang.toUpperCase();
    return !!(window[key] && window[key].length);
  }

  function applyStaticChrome() {
    var lang = getLang();
    document.documentElement.lang = lang;

    var subtitle = document.querySelector(".qf-subtitle");
    if (subtitle) subtitle.textContent = t("appSubtitle");

    var exportBtn = document.getElementById("qf-export-btn");
    if (exportBtn) exportBtn.textContent = t("exportMdBtn");

    var exportJsonBtn = document.getElementById("qf-export-json-btn");
    if (exportJsonBtn) exportJsonBtn.textContent = t("exportJsonBtn");

    var importJsonBtn = document.getElementById("qf-import-json-btn");
    if (importJsonBtn) importJsonBtn.textContent = t("importJsonBtn");

    var resetBtn = document.getElementById("qf-reset-btn");
    if (resetBtn) resetBtn.textContent = t("resetBtn");

    var footerP = document.querySelector(".qf-footer p");
    if (footerP) footerP.textContent = t("footerText");

    var note = document.getElementById("qf-sidebar-note");
    if (note) {
      // only show the "not translated yet" notice when this language truly
      // has no chapter content yet; once QF_CHAPTERS_<LANG> exists the menu
      // labels alone staying in Portuguese isn't worth a standing warning
      var noticeText = hasChapterTranslation(lang) ? "" : t("sidebarChaptersNotice");
      note.textContent = noticeText;
      note.hidden = !noticeText;
    }

    document.querySelectorAll(".qf-lang-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.lang === lang);
      b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false");
    });
  }

  // ---------- Progress ----------

  function chapterChecklistProgress(ci) {
    var ch = CHAPTERS[ci];
    var total = ch.checklist.length;
    var done = 0;
    for (var j = 0; j < total; j++) {
      if (getItem(storageKey(["check", ci, j]), "0") === "1") done++;
    }
    return { done: done, total: total };
  }

  function updateGlobalProgress() {
    var done = 0, total = 0;
    CHAPTERS.forEach(function (ch, ci) {
      var p = chapterChecklistProgress(ci);
      done += p.done;
      total += p.total;
    });
    var pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById("qf-progress-fill").style.width = pct + "%";
    document.getElementById("qf-progress-label").textContent =
      t("progressLabel", { pct: pct, done: done, total: total });
  }

  // ---------- Nav ----------

  function renderNav() {
    var list = document.getElementById("qf-nav-list");
    list.innerHTML = "";
    var lang = getLang();
    var langChapters = chaptersForLang(lang);

    var homeLi = document.createElement("li");
    homeLi.className = "qf-nav-home-item";
    var homeBtn = document.createElement("button");
    homeBtn.type = "button";
    homeBtn.id = "qf-nav-home-btn";
    var homeIcon = document.createElement("span");
    homeIcon.setAttribute("aria-hidden", "true");
    homeIcon.textContent = "📖 ";
    var homeLabel = document.createElement("span");
    homeLabel.id = "qf-nav-home-label";
    homeLabel.textContent = t("navHomeLabel");
    homeBtn.appendChild(homeIcon);
    homeBtn.appendChild(homeLabel);
    homeBtn.addEventListener("click", function () {
      location.hash = "#capa";
    });
    homeLi.appendChild(homeBtn);
    list.appendChild(homeLi);

    CHAPTERS.forEach(function (ch, ci) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.index = ci;
      btn.id = "qf-nav-btn-" + ci;

      // display label follows the selected language when a translation
      // exists; the click handler below still routes by the canonical
      // (pt) title, so hashes/bookmarks stay stable across languages
      var chLang = (langChapters && langChapters[ci]) ? langChapters[ci] : ch;

      var label = document.createElement("span");
      label.textContent = chLang.title
        .replace(/^Cap[ií]tulo\s+\d+\s*(?:---|—)\s*/, "")
        .replace(/^Ep[íi]logo\s*(?:---|—)\s*/, "")
        .replace(/^Chapter\s+\d+\s*(?:---|—)\s*/, "")
        .replace(/^Epilogue\s*(?:---|—)\s*/, "");

      var kicker = chLang.title.match(/^(Cap[ií]tulo\s+\d+|Ep[íi]logo|Chapter\s+\d+|Epilogue)/);
      var prefix = kicker ? kicker[1] : "";
      label.textContent = (prefix ? prefix + " — " : "") + label.textContent;

      var badge = document.createElement("span");
      badge.className = "qf-nav-badge";
      var p = chapterChecklistProgress(ci);
      badge.textContent = p.total ? (p.done + "/" + p.total) : "";
      badge.id = "qf-nav-badge-" + ci;

      btn.appendChild(label);
      btn.appendChild(badge);
      btn.addEventListener("click", function () {
        location.hash = "#" + slugify(ch.title);
      });
      li.appendChild(btn);
      list.appendChild(li);
    });

    var mapLi = document.createElement("li");
    mapLi.className = "qf-nav-map-item";
    var mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.id = "qf-nav-map-btn";
    var mapIcon = document.createElement("span");
    mapIcon.setAttribute("aria-hidden", "true");
    mapIcon.textContent = "🧭 ";
    var mapLabel = document.createElement("span");
    mapLabel.id = "qf-nav-map-label";
    mapLabel.textContent = t("navMapLabel");
    mapBtn.appendChild(mapIcon);
    mapBtn.appendChild(mapLabel);
    mapBtn.addEventListener("click", function () {
      location.hash = "#mapa";
    });
    mapLi.appendChild(mapBtn);
    list.appendChild(mapLi);
  }

  function setActiveNav(ci) {
    CHAPTERS.forEach(function (_, i) {
      var btn = document.getElementById("qf-nav-btn-" + i);
      if (btn) btn.classList.toggle("active", i === ci);
    });
    var mapBtn = document.getElementById("qf-nav-map-btn");
    if (mapBtn) mapBtn.classList.toggle("active", ci === -1);
    var homeBtn = document.getElementById("qf-nav-home-btn");
    if (homeBtn) homeBtn.classList.toggle("active", ci === -2);
  }

  // ---------- Assistants ----------
  // Note: the assistants' own questions/options are part of the book's
  // pedagogical content and stay in Portuguese until the manuscript is
  // translated — only the site chrome around them is multilingual.

  var PARADIGM_QUESTIONS = [
    {
      q: "Como vês a realidade que queres estudar?",
      options: [
        { v: "A", t: "Existe de forma objetiva, exterior a quem a observa, e pode ser medida com instrumentos suficientemente rigorosos." },
        { v: "B", t: "É construída e reconstruída através dos significados, interpretações e interações entre as pessoas." }
      ]
    },
    {
      q: "O que valorizas mais quando dizes que um estudo é rigoroso?",
      options: [
        { v: "A", t: "A possibilidade de generalizar os resultados estatisticamente a outros contextos." },
        { v: "B", t: "A capacidade de compreender em profundidade a complexidade e as particularidades de um contexto específico." }
      ]
    },
    {
      q: "Recorrendo à metáfora agrícola: que terreno escolherias para o teu projeto?",
      options: [
        { v: "A", t: "Uma monocultura cuidadosamente planeada e otimizada, orientada para a uniformidade e a previsibilidade." },
        { v: "B", t: "Um terreno diversificado, aberto à coexistência de diferentes elementos e à emergência do inesperado." }
      ]
    }
  ];

  function getParadigmAnswers() {
    var answers = {};
    PARADIGM_QUESTIONS.forEach(function (_, qi) {
      var v = getItem(storageKey(["paradigm", qi]), null);
      if (v) answers[qi] = v;
    });
    return answers;
  }

  function computeParadigmResult(answers) {
    var keys = Object.keys(answers);
    if (keys.length < PARADIGM_QUESTIONS.length) return null;
    var a = 0, b = 0;
    keys.forEach(function (k) { if (answers[k] === "A") a++; else b++; });
    if (a > b) return "Positivist";
    if (b > a) return "Interpretive";
    return "Mixed";
  }

  function renderParadigmAssistant(container) {
    var wrap = document.createElement("div");
    wrap.className = "qf-assistant";
    var h = document.createElement("h2");
    h.textContent = "Assistente: que paradigma está a orientar o meu projeto?";
    wrap.appendChild(h);

    var answers = getParadigmAnswers();

    PARADIGM_QUESTIONS.forEach(function (item, qi) {
      var qDiv = document.createElement("div");
      qDiv.className = "qf-assistant-q";
      var qText = document.createElement("p");
      qText.className = "q-text";
      qText.textContent = (qi + 1) + ". " + item.q;
      qDiv.appendChild(qText);

      var optsDiv = document.createElement("div");
      optsDiv.className = "qf-assistant-options";
      item.options.forEach(function (opt, oi) {
        var label = document.createElement("label");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = "qf-paradigm-q" + qi;
        input.value = opt.v;
        if (answers[qi] === opt.v) input.checked = true;
        input.addEventListener("change", function () {
          answers[qi] = opt.v;
          setItem(storageKey(["paradigm", qi]), opt.v);
          maybeShowResult();
        });
        label.appendChild(input);
        var span = document.createElement("span");
        span.textContent = opt.t;
        label.appendChild(span);
        optsDiv.appendChild(label);
      });
      qDiv.appendChild(optsDiv);
      wrap.appendChild(qDiv);
    });

    var result = document.createElement("div");
    result.className = "qf-assistant-result";
    wrap.appendChild(result);

    function maybeShowResult() {
      var res = computeParadigmResult(answers);
      if (!res) return;
      var html;
      if (res === "Positivist") {
        html = "<strong>As tuas respostas apontam para o paradigma positivista.</strong> " +
          "Estás a tratar a realidade social como algo objetivo e exterior, e a medir o rigor pela capacidade de generalizar. " +
          "É o equivalente a escolher a agricultura intensiva do conhecimento: uniformizar condições, controlar variáveis, maximizar a replicabilidade. " +
          "Nada de errado nisso — só vale a pena confirmares que a tua questão de investigação e os teus métodos de recolha de dados são coerentes com esta escolha.";
      } else if (res === "Interpretive") {
        html = "<strong>As tuas respostas apontam para o paradigma interpretativista / construtivista.</strong> " +
          "Estás a tratar a realidade social como algo construído na interação entre pessoas, e o rigor como compreensão em profundidade de um contexto. " +
          "É o terreno onde a investigação qualitativa se move com maior naturalidade — o que te leva diretamente ao Capítulo 4, para escolheres a abordagem (estudo de caso, etnografia, grounded theory, fenomenologia ou narrativa) mais ajustada à tua pergunta.";
      } else {
        html = "<strong>As tuas respostas estão divididas entre os dois paradigmas.</strong> " +
          "Isso normalmente significa que a pergunta ontológica de fundo ainda não está clarificada. Vale a pena voltar ao início do Capítulo 1 e perguntar, sem pressa: a realidade que quero estudar existe independentemente de quem a observa, ou é construída na interação entre pessoas? A resposta a essa pergunta, e só ela, deve orientar o resto.";
      }
      result.innerHTML = html;
      result.classList.add("show");
    }

    container.appendChild(wrap);
    maybeShowResult();
  }

  var METHOD_OPTIONS = [
    {
      v: "caso",
      t: "Um fenómeno delimitado — uma organização, uma comunidade, um evento — estudado em profundidade, no seu contexto real.",
      name: "Estudo de caso",
      explain: "É a cultura certa quando o interesse está centrado num caso delimitado, combinando frequentemente várias fontes de dados sobre esse mesmo caso (Yin, 2018)."
    },
    {
      v: "etnografia",
      t: "O significado partilhado de uma cultura ou prática social, observada por dentro, ao longo do tempo — não apenas um retrato pontual.",
      name: "Etnografia",
      explain: "Exige presença prolongada no terreno e observação participante, para compreender uma cultura ou prática social a partir de dentro (Hammersley & Atkinson, 2019)."
    },
    {
      v: "gt",
      t: "Como as pessoas lidam com uma experiência ou problema, construindo uma explicação processual a partir dos próprios dados — ainda não existe uma teoria satisfatória sobre isto.",
      name: "Grounded theory (teoria fundamentada)",
      explain: "Ajusta-se a perguntas que procuram construir, a partir dos dados e não de uma teoria prévia, uma explicação de como as pessoas lidam com uma experiência (Charmaz, 2014)."
    },
    {
      v: "feno",
      t: "Como é, subjetivamente, viver uma experiência específica em primeira pessoa — mais do que o contexto social à sua volta.",
      name: "Fenomenologia",
      explain: "Escolhe-se quando o que interessa é a estrutura da experiência vivida em primeira pessoa de um fenómeno específico (Smith et al., 2009)."
    },
    {
      v: "narrativa",
      t: "Como uma pessoa organiza e dá sentido à sua própria vida ao contar a sua história — a forma do relato importa tanto como o conteúdo.",
      name: "Investigação narrativa",
      explain: "Escolhe-se quando o que importa é a forma como as pessoas organizam e dão sentido às suas vidas através da narrativa (Clandinin & Connelly, 2000)."
    }
  ];

  function renderMethodAssistant(container) {
    var wrap = document.createElement("div");
    wrap.className = "qf-assistant";
    var h = document.createElement("h2");
    h.textContent = "Assistente: qual das cinco culturas se ajusta ao meu terreno?";
    wrap.appendChild(h);

    var qDiv = document.createElement("div");
    qDiv.className = "qf-assistant-q";
    var qText = document.createElement("p");
    qText.className = "q-text";
    qText.textContent = "O que queres compreender melhor com o teu projeto?";
    qDiv.appendChild(qText);

    var optsDiv = document.createElement("div");
    optsDiv.className = "qf-assistant-options";
    var result = document.createElement("div");
    result.className = "qf-assistant-result";

    var storedMethod = getItem(storageKey(["method"]), null);

    function showMethodResult(opt) {
      result.innerHTML = "<strong>" + opt.name + "</strong> parece a cultura mais ajustada ao teu terreno. " + opt.explain +
        " Mesmo assim, lê a secção “Cinco culturas, cinco terrenos” deste capítulo antes de decidires de vez — a escolha deve vir sempre da tua pergunta, não da familiaridade prévia com um método.";
      result.classList.add("show");
    }

    METHOD_OPTIONS.forEach(function (opt) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "qf-method-q";
      input.value = opt.v;
      if (storedMethod === opt.v) input.checked = true;
      input.addEventListener("change", function () {
        setItem(storageKey(["method"]), opt.v);
        showMethodResult(opt);
      });
      label.appendChild(input);
      var span = document.createElement("span");
      span.textContent = opt.t;
      label.appendChild(span);
      optsDiv.appendChild(label);
    });

    qDiv.appendChild(optsDiv);
    wrap.appendChild(qDiv);
    wrap.appendChild(result);
    container.appendChild(wrap);

    if (storedMethod) {
      var found = METHOD_OPTIONS.filter(function (o) { return o.v === storedMethod; })[0];
      if (found) showMethodResult(found);
    }
  }

  // ---------- Chapter rendering ----------

  function renderChapter(ci) {
    var ch = CHAPTERS[ci];
    var lang = getLang();
    // Prefer the translated chapter's own content (body, exercises,
    // checklist, references, appendix, title) when one exists for this
    // language and this chapter index; CHAPTERS (pt) stays the canonical
    // structure used for navigation, slugs and progress-storage keys.
    var langChapters = chaptersForLang(lang);
    var chLang = (langChapters && langChapters[ci]) ? langChapters[ci] : ch;
    var main = document.getElementById("qf-main");
    main.innerHTML = "";

    if (lang !== "pt" && !hasChapterTranslation(lang)) {
      var notice = document.createElement("div");
      notice.className = "qf-translation-notice";
      notice.textContent = t("translationNotice");
      main.appendChild(notice);
    }

    var kickerMatch = chLang.title.match(/^(Cap[ií]tulo\s+\d+|Ep[íi]logo|Chapter\s+\d+|Epilogue)\s*(?:---|—)\s*(.*)$/);
    var kicker = document.createElement("p");
    kicker.className = "qf-chapter-kicker";
    kicker.textContent = kickerMatch ? kickerMatch[1] : "";
    main.appendChild(kicker);

    var h1 = document.createElement("h1");
    h1.className = "qf-chapter-title";
    h1.textContent = kickerMatch ? kickerMatch[2] : chLang.title;
    main.appendChild(h1);

    var bodyWrap = document.createElement("div");
    bodyWrap.className = "qf-body";
    (chLang.full_text || []).forEach(function (block) {
      if (block.type === "h") {
        var hh = document.createElement("h2");
        hh.className = "qf-body-heading";
        hh.textContent = block.text;
        bodyWrap.appendChild(hh);
      } else {
        var pp = document.createElement("p");
        pp.className = "qf-body-p";
        pp.textContent = block.text;
        bodyWrap.appendChild(pp);
      }
    });
    main.appendChild(bodyWrap);

    // Paradigm assistant goes right after the full text of Chapter 1
    // (ci is the canonical pt-indexed chapter position, language-independent)
    if (ci === 0) {
      renderParadigmAssistant(main);
    }
    // Method assistant goes right after the full text of Chapter 4
    if (ci === 3) {
      renderMethodAssistant(main);
    }

    if (chLang.exercises && chLang.exercises.length) {
      var exSection = document.createElement("div");
      exSection.className = "qf-section";
      var exH2 = document.createElement("h2");
      exH2.textContent = t("sectionExercises");
      exSection.appendChild(exH2);

      chLang.exercises.forEach(function (ex, ei) {
        var card = document.createElement("div");
        card.className = "qf-exercise";
        var h3 = document.createElement("h3");
        h3.textContent = (ei + 1) + ". " + ex.label;
        card.appendChild(h3);
        var p = document.createElement("p");
        p.innerHTML = nl2br(ex.body);
        card.appendChild(p);

        var ta = document.createElement("textarea");
        ta.placeholder = t("exercisePlaceholder");
        var key = storageKey(["ex", ci, ei]);
        ta.value = getItem(key, "");
        var hint = document.createElement("div");
        hint.className = "qf-save-hint";
        hint.textContent = t("savedHint");
        var saveTimer;
        ta.addEventListener("input", function () {
          setItem(key, ta.value);
          hint.classList.add("show");
          clearTimeout(saveTimer);
          saveTimer = setTimeout(function () { hint.classList.remove("show"); }, 1500);
        });
        card.appendChild(ta);
        card.appendChild(hint);
        exSection.appendChild(card);
      });
      main.appendChild(exSection);
    }

    if (chLang.checklist && chLang.checklist.length) {
      var clSection = document.createElement("div");
      clSection.className = "qf-section";
      var clH2 = document.createElement("h2");
      clH2.textContent = t("sectionChecklist");
      clSection.appendChild(clH2);

      var ul = document.createElement("ul");
      ul.className = "qf-checklist";
      chLang.checklist.forEach(function (item, ii) {
        var li = document.createElement("li");
        var key = storageKey(["check", ci, ii]);
        var checked = getItem(key, "0") === "1";
        if (checked) li.classList.add("checked");

        var input = document.createElement("input");
        input.type = "checkbox";
        var id = "qf-check-" + ci + "-" + ii;
        input.id = id;
        input.checked = checked;
        input.addEventListener("change", function () {
          setItem(key, input.checked ? "1" : "0");
          li.classList.toggle("checked", input.checked);
          updateGlobalProgress();
          var badge = document.getElementById("qf-nav-badge-" + ci);
          var p = chapterChecklistProgress(ci);
          if (badge) badge.textContent = p.total ? (p.done + "/" + p.total) : "";
        });

        var label = document.createElement("label");
        label.setAttribute("for", id);
        label.textContent = item;

        li.appendChild(input);
        li.appendChild(label);
        ul.appendChild(li);
      });
      clSection.appendChild(ul);
      main.appendChild(clSection);
    }

    if (chLang.references && chLang.references.length) {
      var refSection = document.createElement("div");
      refSection.className = "qf-section qf-references";
      var refH2 = document.createElement("h2");
      refH2.textContent = t("sectionReferences");
      refSection.appendChild(refH2);
      var refList = document.createElement("ul");
      refList.className = "qf-ref-list";
      chLang.references.forEach(function (r) {
        var li = document.createElement("li");
        li.textContent = r;
        refList.appendChild(li);
      });
      refSection.appendChild(refList);
      main.appendChild(refSection);
    }

    if (chLang.appendix && chLang.appendix.length) {
      var appWrap = document.createElement("div");
      appWrap.className = "qf-body qf-appendix";
      chLang.appendix.forEach(function (block) {
        if (block.type === "h") {
          var ahh = document.createElement("h2");
          ahh.className = "qf-body-heading";
          ahh.textContent = block.text;
          appWrap.appendChild(ahh);
        } else {
          var app2 = document.createElement("p");
          app2.className = "qf-body-p";
          app2.textContent = block.text;
          appWrap.appendChild(app2);
        }
      });
      main.appendChild(appWrap);
    }

    main.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- Home / cover ----------

  function renderHome() {
    var main = document.getElementById("qf-main");
    main.innerHTML = "";

    var wrap = document.createElement("div");
    wrap.className = "qf-home";

    var kicker = document.createElement("p");
    kicker.className = "qf-home-kicker";
    kicker.textContent = t("homeKicker");
    wrap.appendChild(kicker);

    var h1 = document.createElement("h1");
    h1.className = "qf-home-title";
    h1.textContent = "The Qualitative Farmer";
    wrap.appendChild(h1);

    var tagline = document.createElement("p");
    tagline.className = "qf-home-tagline";
    tagline.textContent = t("homeTagline");
    wrap.appendChild(tagline);

    var img = document.createElement("img");
    img.className = "qf-home-cover";
    img.src = "assets/cover.jpg";
    img.alt = "Capa do livro The Qualitative Farmer, de António Pedro Costa";
    wrap.appendChild(img);

    var author = document.createElement("p");
    author.className = "qf-home-author";
    author.textContent = t("homeAuthor");
    wrap.appendChild(author);

    var intro1 = document.createElement("p");
    intro1.className = "qf-body-p qf-home-intro";
    intro1.textContent = t("homeIntro");
    wrap.appendChild(intro1);

    var intro2 = document.createElement("p");
    intro2.className = "qf-body-p qf-home-intro";
    intro2.textContent = t("homeIntro2");
    wrap.appendChild(intro2);

    var ctas = document.createElement("div");
    ctas.className = "qf-home-ctas";

    var startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.className = "qf-btn qf-btn-primary";
    startBtn.textContent = t("homeCtaStart");
    startBtn.addEventListener("click", function () {
      location.hash = "#" + slugify(CHAPTERS[0].title);
    });
    ctas.appendChild(startBtn);

    var mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.className = "qf-btn qf-btn-secondary";
    mapBtn.textContent = t("homeCtaMap");
    mapBtn.addEventListener("click", function () {
      location.hash = "#mapa";
    });
    ctas.appendChild(mapBtn);

    wrap.appendChild(ctas);
    main.appendChild(wrap);

    main.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- Design map (research-design synthesis page) ----------

  function designMapNodes() {
    var paradigmResult = computeParadigmResult(getParadigmAnswers());
    var methodVal = getItem(storageKey(["method"]), null);
    var methodName = null;
    if (methodVal) {
      var found = METHOD_OPTIONS.filter(function (o) { return o.v === methodVal; })[0];
      methodName = found ? found.name : null;
    }

    return [
      {
        title: t("mapNodeParadigmTitle"),
        value: paradigmResult ? t("mapParadigmResult" + paradigmResult) : null,
        chapterIndex: 0
      },
      {
        title: t("mapNodeQuestionTitle"),
        value: getItem(storageKey(["ex", 2, 0]), ""),
        chapterIndex: 2
      },
      {
        title: t("mapNodeApproachTitle"),
        value: methodName,
        chapterIndex: 3
      },
      {
        title: t("mapNodeSourcesTitle"),
        value: getItem(storageKey(["ex", 4, 0]), ""),
        chapterIndex: 4
      },
      {
        title: t("mapNodeSaturationTitle"),
        value: getItem(storageKey(["ex", 10, 2]), ""),
        chapterIndex: 10
      },
      {
        title: t("mapNodeDisseminationTitle"),
        value: getItem(storageKey(["ex", 14, 0]), ""),
        chapterIndex: 14
      }
    ];
  }

  function renderDesignMap() {
    var main = document.getElementById("qf-main");
    main.innerHTML = "";

    var kicker = document.createElement("p");
    kicker.className = "qf-chapter-kicker";
    kicker.textContent = t("mapKicker");
    main.appendChild(kicker);

    var h1 = document.createElement("h1");
    h1.className = "qf-chapter-title";
    h1.textContent = t("navMapLabel");
    main.appendChild(h1);

    var intro = document.createElement("p");
    intro.className = "qf-body-p";
    intro.textContent = t("mapIntro");
    main.appendChild(intro);

    var mapWrap = document.createElement("div");
    mapWrap.className = "qf-design-map";

    var nodes = designMapNodes();
    nodes.forEach(function (node, ni) {
      var card = document.createElement("div");
      card.className = "qf-map-node";
      var filled = node.value && String(node.value).trim();
      if (!filled) card.classList.add("empty");

      var h3 = document.createElement("h3");
      h3.textContent = node.title;
      card.appendChild(h3);

      var p = document.createElement("p");
      p.textContent = filled ? truncate(String(node.value).trim(), 220) : t("mapEmptyNode");
      card.appendChild(p);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "qf-map-link";
      btn.textContent = filled ? t("mapEditBtn") : t("mapGoFillBtn");
      btn.addEventListener("click", function () {
        location.hash = "#" + slugify(CHAPTERS[node.chapterIndex].title);
      });
      card.appendChild(btn);

      mapWrap.appendChild(card);
      if (ni < nodes.length - 1) {
        var conn = document.createElement("div");
        conn.className = "qf-map-connector";
        conn.setAttribute("aria-hidden", "true");
        mapWrap.appendChild(conn);
      }
    });

    main.appendChild(mapWrap);

    var printBtn = document.createElement("button");
    printBtn.type = "button";
    printBtn.className = "qf-btn qf-btn-secondary qf-map-print";
    printBtn.textContent = t("mapPrintBtn");
    printBtn.addEventListener("click", function () { window.print(); });
    main.appendChild(printBtn);

    main.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- Routing ----------

  function chapterIndexFromHash(hash) {
    if (!hash) return 0;
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (slugify(CHAPTERS[i].title) === hash) return i;
    }
    return 0;
  }

  function route() {
    var hash = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!hash || hash === "capa") {
      setActiveNav(-2);
      renderHome();
      document.getElementById("qf-sidebar").classList.remove("open");
      return;
    }
    if (hash === "mapa") {
      setActiveNav(-1);
      renderDesignMap();
      document.getElementById("qf-sidebar").classList.remove("open");
      return;
    }
    var ci = chapterIndexFromHash(hash);
    setActiveNav(ci);
    renderChapter(ci);
    document.getElementById("qf-sidebar").classList.remove("open");
  }

  // ---------- Export / import ----------

  function exportAnswersMarkdown() {
    var lines = [];
    lines.push(t("exportMdHeader"));
    lines.push("");
    lines.push(t("exportMdExportedAt") + " " + new Date().toLocaleString(t("locale")));
    lines.push("");
    CHAPTERS.forEach(function (ch, ci) {
      lines.push("## " + ch.title.replace(/\s*---\s*/, " — "));
      lines.push("");
      if (ch.exercises && ch.exercises.length) {
        ch.exercises.forEach(function (ex, ei) {
          var val = getItem(storageKey(["ex", ci, ei]), "");
          lines.push("**" + (ei + 1) + ". " + ex.label + "**");
          lines.push("");
          lines.push(val.trim() ? val.trim() : t("exportMdNoAnswer"));
          lines.push("");
        });
      }
      if (ch.checklist && ch.checklist.length) {
        lines.push(t("exportMdChecklist"));
        ch.checklist.forEach(function (item, ii) {
          var done = getItem(storageKey(["check", ci, ii]), "0") === "1";
          lines.push((done ? "- [x] " : "- [ ] ") + item);
        });
        lines.push("");
      }
    });
    var blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "the-qualitative-farmer-respostas.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function exportProgressJSON() {
    var data = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(STORAGE_PREFIX) === 0) {
          data[k] = localStorage.getItem(k);
        }
      }
    } catch (e) { /* ignore */ }
    var payload = {
      app: "the-qualitative-farmer-caderno-de-campo",
      exportedAt: new Date().toISOString(),
      data: data
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "the-qualitative-farmer-progresso.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function importProgressJSON(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var payload = JSON.parse(String(reader.result));
        if (!payload || typeof payload.data !== "object") throw new Error("invalid format");
        if (!confirm(t("importConfirm"))) return;
        removeKeysWithPrefix(STORAGE_PREFIX);
        Object.keys(payload.data).forEach(function (k) {
          if (k.indexOf(STORAGE_PREFIX) === 0) setItem(k, payload.data[k]);
        });
        applyStaticChrome();
        renderNav();
        updateGlobalProgress();
        route();
        alert(t("importSuccess"));
      } catch (e) {
        alert(t("importError"));
      }
    };
    reader.readAsText(file);
  }

  // ---------- Init ----------

  document.addEventListener("DOMContentLoaded", function () {
    applyStaticChrome();
    renderNav();
    updateGlobalProgress();
    route();

    window.addEventListener("hashchange", route);

    document.getElementById("qf-nav-toggle").addEventListener("click", function () {
      var sb = document.getElementById("qf-sidebar");
      var open = sb.classList.toggle("open");
      this.setAttribute("aria-expanded", open ? "true" : "false");
    });

    document.querySelectorAll(".qf-lang-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLang(btn.dataset.lang);
        applyStaticChrome();
        renderNav();
        updateGlobalProgress();
        route();
      });
    });

    document.getElementById("qf-export-btn").addEventListener("click", exportAnswersMarkdown);
    document.getElementById("qf-export-json-btn").addEventListener("click", exportProgressJSON);

    document.getElementById("qf-import-json-btn").addEventListener("click", function () {
      document.getElementById("qf-import-json-input").click();
    });
    document.getElementById("qf-import-json-input").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) importProgressJSON(file);
      e.target.value = "";
    });

    document.getElementById("qf-reset-btn").addEventListener("click", function () {
      if (confirm(t("resetConfirm"))) {
        removeKeysWithPrefix(STORAGE_PREFIX);
        route();
        renderNav();
        updateGlobalProgress();
      }
    });
  });
})();
