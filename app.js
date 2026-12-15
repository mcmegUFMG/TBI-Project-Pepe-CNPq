/**
 * Main application logic:
 * - Multi-view navigation (Início | Instituições | Coleta de Dados)
 * - Dark Navy / Light theme toggle with automatic logo switching
 * - PT / ES / EN localization
 * - Institutions directory with country filter & search
 * - Collapsible 4-step example form inside the reserved Data Collection page
 */
(function () {
  "use strict";

  const COUNTRY_META = {
    AR: { name: "Argentina", flag: "imagens/Bandeiras-site/Flag_of_Argentina.svg.webp" },
    BO: { name: "Bolívia", flag: "imagens/Bandeiras-site/Flag_of_Bolivia_(state).svg.webp" },
    BR: { name: "Brasil", flag: "imagens/Bandeiras-site/Flag_of_Brazil.svg" },
    CL: { name: "Chile", flag: "imagens/Bandeiras-site/Flag_of_Chile.svg.webp" },
    MX: { name: "México", flag: "imagens/Bandeiras-site/Flag_of_Mexico.svg.webp" },
    PE: { name: "Peru", flag: "imagens/Bandeiras-site/Flag_of_Peru_(1884–1950).svg.webp" }
  };

  /**
   * Editable list of participating institutions.
   * Replace or add entries here as each country's centers are confirmed.
   */
  const INSTITUTIONS = [
    {
      id: "br-ufmg",
      country: "BR",
      name: "Universidade Federal de Minas Gerais (UFMG) — MCMEG",
      city: "Belo Horizonte, MG",
      lead: "MCMEG / Dept. de Engenharia Nuclear",
      role: {
        pt: "Coordenação Geral",
        es: "Coordinación General",
        en: "Lead Coordinator"
      },
      isCoordinator: true,
      focus: {
        pt: "Modelagem Monte Carlo, fantomas antropomórficos e dosimetria em TBI",
        es: "Modelado Monte Carlo, fantomas antropomórficos y dosimetría en TBI",
        en: "Monte Carlo modeling, anthropomorphic phantoms, and TBI dosimetry"
      },
      equipment: "Simulação Monte Carlo (PHITS / MCNP / Geant4) · Fantomas",
      url: "https://mcmegufmg.github.io/website/project-tbi.html"
    },
    {
      id: "br-mater-dei",
      country: "BR",
      name: "Hospital Mater Dei — Rede Mater Dei de Saúde (Exemplo)",
      city: "Belo Horizonte, MG",
      lead: "Físico Médico Responsável (a preencher)",
      role: {
        pt: "Hospital Participante",
        es: "Hospital Participante",
        en: "Partner Hospital"
      },
      isCoordinator: false,
      focus: {
        pt: "Radioterapia clínica, dosimetria experimental e protocolos de TBI",
        es: "Radioterapia clínica, dosimetría experimental y protocolos de TBI",
        en: "Clinical radiotherapy, experimental dosimetry, and TBI protocols"
      },
      equipment: "LINAC (6 MV, 10 MV) · Exemplo integrado da Aba 1",
      url: ""
    },
    {
      id: "ar-inst-1",
      country: "AR",
      name: "Instituição Participante — Argentina (Exemplo)",
      city: "Buenos Aires / Bariloche (a definir)",
      lead: "Pesquisador(a) Responsável (a preencher)",
      role: {
        pt: "Centro Participante",
        es: "Centro Participante",
        en: "Partner Center"
      },
      isCoordinator: false,
      focus: {
        pt: "Medições dosimétricas e protocolos clínicos de TBI",
        es: "Mediciones dosimétricas y protocolos clínicos de TBI",
        en: "Dosimetric measurements and clinical TBI protocols"
      },
      equipment: "A definir (via cadastro base)",
      url: ""
    },
    {
      id: "bo-inst-1",
      country: "BO",
      name: "Instituição Participante — Bolívia (Exemplo)",
      city: "La Paz (a definir)",
      lead: "Pesquisador(a) Responsável (a preencher)",
      role: {
        pt: "Centro Participante",
        es: "Centro Participante",
        en: "Partner Center"
      },
      isCoordinator: false,
      focus: {
        pt: "Física médica hospitalar, dosimetria clínica e protocolos de TBI",
        es: "Física médica hospitalaria, dosimetría clínica y protocolos de TBI",
        en: "Clinical medical physics, clinical dosimetry, and TBI protocols"
      },
      equipment: "A definir (via cadastro base)",
      url: ""
    },
    {
      id: "cl-inst-1",
      country: "CL",
      name: "Instituição Participante — Chile (Exemplo)",
      city: "Santiago (a definir)",
      lead: "Pesquisador(a) Responsável (a preencher)",
      role: {
        pt: "Centro Participante",
        es: "Centro Participante",
        en: "Partner Center"
      },
      isCoordinator: false,
      focus: {
        pt: "Intercomparação de feixes e física médica hospitalar",
        es: "Intercomparación de haces y física médica hospitalaria",
        en: "Beam intercomparison and clinical medical physics"
      },
      equipment: "A definir (via cadastro base)",
      url: ""
    },
    {
      id: "mx-inst-1",
      country: "MX",
      name: "Instituição Participante — México (Exemplo)",
      city: "Ciudad de México (a definir)",
      lead: "Pesquisador(a) Responsável (a preencher)",
      role: {
        pt: "Centro Participante",
        es: "Centro Participante",
        en: "Partner Center"
      },
      isCoordinator: false,
      focus: {
        pt: "Simulação de transporte de radiação e dosimetria",
        es: "Simulación de transporte de radiación y dosimetría",
        en: "Radiation transport simulation and dosimetry"
      },
      equipment: "A definir (via cadastro base)",
      url: ""
    },
    {
      id: "pe-inst-1",
      country: "PE",
      name: "Instituição Participante — Peru (Exemplo)",
      city: "Lima (a definir)",
      lead: "Pesquisador(a) Responsável (a preencher)",
      role: {
        pt: "Centro Participante",
        es: "Centro Participante",
        en: "Partner Center"
      },
      isCoordinator: false,
      focus: {
        pt: "Avaliação experimental e garantia da qualidade em TBI",
        es: "Evaluación experimental y garantía de calidad en TBI",
        en: "Experimental evaluation and quality assurance in TBI"
      },
      equipment: "A definir (via cadastro base)",
      url: ""
    }
  ];

  const state = {
    lang: "pt",
    theme: "dark",
    route: "inicio",
    countryFilter: "ALL",
    searchQuery: "",
    formStep: 1,
    fontScale: 100,
    highContrast: false
  };

  // DOM References
  const navLinksContainer = document.getElementById("nav-links");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const a11yControl = document.getElementById("a11y-control");
  const a11yToggleBtn = document.getElementById("a11y-toggle");
  const a11yPopover = document.getElementById("a11y-popover");
  const a11yResetBtn = document.getElementById("a11y-reset");
  const a11ySizeValue = document.getElementById("a11y-size-value");
  const a11ySizeButtons = document.querySelectorAll(".a11y-size-btn");
  const a11yContrastToggle = document.getElementById("a11y-contrast-toggle");
  const langButtons = document.querySelectorAll(".lang-btn");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const instSearchInput = document.getElementById("inst-search");
  const institutionsGrid = document.getElementById("institutions-grid");
  const visitorsToggleBtn = document.getElementById("visitors-toggle-btn");
  const visitorsMinBtn = document.getElementById("visitors-minimize-btn");
  const visitorsPopover = document.getElementById("visitors-popover");
  const visitorsWidget = document.getElementById("visitors-widget");

  // Example Form DOM
  const exampleForm = document.getElementById("example-experiment-form");
  const prevStepBtn = document.getElementById("prev-step");
  const nextStepBtn = document.getElementById("next-step");
  const stepStatusEl = document.getElementById("step-status");

  function hasTranslation(key) {
    const dict = window.I18N_DICTIONARY?.[state.lang] || {};
    return dict[key] !== undefined || window.I18N_DICTIONARY?.pt?.[key] !== undefined;
  }

  function t(key) {
    const dict = window.I18N_DICTIONARY?.[state.lang] || {};
    return dict[key] ?? window.I18N_DICTIONARY?.pt?.[key] ?? key;
  }

  // ------------------------------------------------------------------------
  // Theme Toggle (Dark Navy <-> Light) + Logo Swap
  // ------------------------------------------------------------------------
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);

    document.querySelectorAll("img[data-dark-src][data-light-src]").forEach((img) => {
      img.src = theme === "light" ? img.dataset.lightSrc : img.dataset.darkSrc;
    });
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });
  }

  // ------------------------------------------------------------------------
  // Navigation / Views
  // ------------------------------------------------------------------------
  function navigateTo(route) {
    state.route = route;

    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${route}`);
    });

    document.querySelectorAll(".nav-link[data-route]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.route === route);
    });

    if (navLinksContainer) navLinksContainer.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-route]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(el.dataset.route);
    });
  });

  if (mobileMenuBtn && navLinksContainer) {
    mobileMenuBtn.addEventListener("click", () => {
      navLinksContainer.classList.toggle("open");
    });

    navLinksContainer.querySelectorAll(".nav-link-external").forEach((link) => {
      link.addEventListener("click", () => navLinksContainer.classList.remove("open"));
    });
  }

  // Flag chips on Hero jump straight to Institutions filtered by that country
  document.querySelectorAll("[data-jump-country]").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.countryFilter = chip.dataset.jumpCountry || "ALL";
      syncFilterButtons();
      renderInstitutions();
      navigateTo("instituicoes");
    });
  });

  // ------------------------------------------------------------------------
  // Multi-language (PT | ES | EN)
  // ------------------------------------------------------------------------
  function applyTranslations() {
    document.documentElement.lang = state.lang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!hasTranslation(key)) return;
      const val = t(key);
      if (key === "hero.title" || key === "footer.call") {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (hasTranslation(key)) el.placeholder = t(key);
    });

    if (a11yToggleBtn && hasTranslation("a11y.buttonLabel")) {
      const label = t("a11y.buttonLabel");
      a11yToggleBtn.setAttribute("aria-label", label);
      a11yToggleBtn.setAttribute("title", label);
    }

    if (visitorsPopover && hasTranslation("footer.visitorsDialog")) {
      visitorsPopover.setAttribute("aria-label", t("footer.visitorsDialog"));
    }

    if (visitorsMinBtn && hasTranslation("footer.visitorsMinimize")) {
      const minLabel = t("footer.visitorsMinimize");
      visitorsMinBtn.setAttribute("title", minLabel);
      visitorsMinBtn.setAttribute("aria-label", minLabel);
    }

    renderInstitutions();
    updateStepperUI();
  }

  langButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.lang;
      langButtons.forEach((b) => b.classList.toggle("active", b === btn));
      applyTranslations();
    });
  });

  // ------------------------------------------------------------------------
  // Institutions Directory & Country Filter
  // ------------------------------------------------------------------------
  function getCountryLabel(code) {
    const key = `countries.${code}`;
    return hasTranslation(key) ? t(key) : (COUNTRY_META[code]?.name || code);
  }

  function updateCountryCounts() {
    const counts = { ALL: INSTITUTIONS.length, AR: 0, BO: 0, BR: 0, CL: 0, MX: 0, PE: 0 };
    INSTITUTIONS.forEach((item) => {
      if (counts[item.country] !== undefined) counts[item.country] += 1;
    });

    Object.entries(counts).forEach(([code, count]) => {
      const el = document.getElementById(`count-${code}`);
      if (el) el.textContent = String(count);
    });
  }

  function syncFilterButtons() {
    filterButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.country === state.countryFilter);
    });
  }

  function renderInstitutions() {
    if (!institutionsGrid) return;

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = INSTITUTIONS.filter((inst) => {
      const matchesCountry = state.countryFilter === "ALL" || inst.country === state.countryFilter;
      if (!matchesCountry) return false;
      if (!q) return true;

      const focusText = inst.focus[state.lang] || inst.focus.pt;
      const haystack = `${inst.name} ${inst.city} ${inst.lead} ${focusText}`.toLowerCase();
      return haystack.includes(q);
    });

    if (filtered.length === 0) {
      institutionsGrid.innerHTML = `<div class="empty-state">${t("inst.empty")}</div>`;
      return;
    }

    institutionsGrid.innerHTML = filtered
      .map((inst) => {
        const meta = COUNTRY_META[inst.country];
        const countryLabel = getCountryLabel(inst.country);
        const roleText = inst.role[state.lang] || inst.role.pt;
        const focusText = inst.focus[state.lang] || inst.focus.pt;
        const linkHtml = inst.url
          ? `<a href="${inst.url}" target="_blank" rel="noopener noreferrer" class="inst-link">${t("inst.visitSite")}</a>`
          : `<span class="template-note">${inst.country}</span>`;

        return `
          <article class="inst-card">
            <div class="inst-card-top">
              <span class="inst-country-pill">
                <img src="${meta.flag}" alt="${countryLabel}" />
                <span>${countryLabel}</span>
              </span>
              <span class="inst-role-tag ${inst.isCoordinator ? "coord" : ""}">${roleText}</span>
            </div>
            <h3>${inst.name}</h3>
            <div class="inst-meta">
              <div><strong>${t("inst.cityLabel")}</strong> ${inst.city}</div>
              <div><strong>${t("inst.leadLabel")}</strong> ${inst.lead}</div>
              <div><strong>${t("inst.equipLabel")}</strong> ${inst.equipment || "—"}</div>
              <div><strong>${t("inst.focusLabel")}</strong> ${focusText}</div>
            </div>
            <div class="inst-card-footer">
              ${linkHtml}
            </div>
          </article>
        `;
      })
      .join("");
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.countryFilter = btn.dataset.country || "ALL";
      syncFilterButtons();
      renderInstitutions();
    });
  });

  if (instSearchInput) {
    instSearchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderInstitutions();
    });
  }

  // ------------------------------------------------------------------------
  // Top-level Form Tabs: Center & Equipment Setup + TBI Experiment Log
  // ------------------------------------------------------------------------

  // Sync country -> DDI calling code in Base form
  const baseCountrySelect = document.getElementById("base-country");
  const basePhoneCodeSelect = document.getElementById("base-phone-code");
  const DDI_MAP = { AR: "+54", BO: "+591", BR: "+55", CL: "+56", MX: "+52", PE: "+51" };
  if (baseCountrySelect && basePhoneCodeSelect) {
    baseCountrySelect.addEventListener("change", () => {
      const ddi = DDI_MAP[baseCountrySelect.value];
      if (ddi) basePhoneCodeSelect.value = ddi;
    });
  }

  // Dynamic equipment list (+ Add / Remove)
  const addEquipBtn = document.getElementById("add-equipment-btn");
  const equipmentList = document.getElementById("equipment-list");
  function refreshEquipmentLabels() {
    if (!equipmentList) return;
    const items = equipmentList.querySelectorAll(".equipment-item");
    items.forEach((item, idx) => {
      item.dataset.equipIndex = String(idx + 1);
      const tag = item.querySelector(".equipment-tag");
      if (tag) tag.textContent = `#${idx + 1}`;
      const rmBtn = item.querySelector(".remove-equip-btn");
      if (rmBtn) rmBtn.classList.toggle("hidden", items.length <= 1);
    });
  }

  if (addEquipBtn && equipmentList) {
    addEquipBtn.addEventListener("click", () => {
      const template = equipmentList.querySelector(".equipment-item");
      if (!template) return;
      const clone = template.cloneNode(true);
      clone.querySelectorAll("input[type='text']").forEach((inp) => { inp.value = ""; });
      clone.querySelectorAll("input[type='checkbox']").forEach((cb) => { cb.checked = false; });
      const rmBtn = clone.querySelector(".remove-equip-btn");
      if (rmBtn) {
        rmBtn.addEventListener("click", () => {
          clone.remove();
          refreshEquipmentLabels();
        });
      }
      equipmentList.appendChild(clone);
      refreshEquipmentLabels();
    });

    const firstRm = equipmentList.querySelector(".remove-equip-btn");
    if (firstRm) {
      firstRm.addEventListener("click", () => {
        if (equipmentList.querySelectorAll(".equipment-item").length > 1) {
          firstRm.closest(".equipment-item")?.remove();
          refreshEquipmentLabels();
        }
      });
    }
  }

  const baseForm = document.getElementById("example-base-form");
  if (baseForm) {
    baseForm.addEventListener("submit", (e) => e.preventDefault());
  }

  function updateStepperUI() {
    const total = 3;
    const step = state.formStep;

    document.querySelectorAll(".step-item").forEach((item) => {
      const s = Number(item.dataset.step);
      item.classList.toggle("active", s === step);
      item.classList.toggle("done", s < step);
    });

    document.querySelectorAll(".form-step").forEach((pane) => {
      const s = Number(pane.dataset.step);
      pane.classList.toggle("active", s === step);
    });

    if (prevStepBtn) prevStepBtn.disabled = step === 1;
    if (nextStepBtn) nextStepBtn.classList.toggle("hidden", step === total);

    if (stepStatusEl) {
      stepStatusEl.textContent = t("form.stepStatus")
        .replace("{current}", String(step))
        .replace("{total}", String(total));
    }
  }

  if (prevStepBtn) {
    prevStepBtn.addEventListener("click", () => {
      if (state.formStep > 1) {
        state.formStep -= 1;
        updateStepperUI();
      }
    });
  }

  if (nextStepBtn) {
    nextStepBtn.addEventListener("click", () => {
      if (state.formStep < 3) {
        state.formStep += 1;
        updateStepperUI();
      }
    });
  }

  if (exampleForm) {
    exampleForm.addEventListener("submit", (e) => e.preventDefault());
  }

  // ------------------------------------------------------------------------
  // Accessibility Menu (Text Size & High Contrast)
  // ------------------------------------------------------------------------
  const A11Y_STORAGE_KEY = "tbi-cnpq-a11y";

  function saveAccessibilityPrefs() {
    try {
      localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify({
        fontScale: state.fontScale,
        highContrast: state.highContrast
      }));
    } catch (_) {
      // Ignore storage failures in restricted contexts
    }
  }

  function loadAccessibilityPrefs() {
    try {
      const raw = localStorage.getItem(A11Y_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if ([90, 100, 115, 130].includes(parsed?.fontScale)) {
        state.fontScale = parsed.fontScale;
      }
      state.highContrast = Boolean(parsed?.highContrast);
    } catch (_) {
      // Ignore malformed storage data
    }
  }

  function applyAccessibility() {
    document.documentElement.style.fontSize = `${state.fontScale}%`;
    document.documentElement.setAttribute("data-contrast", state.highContrast ? "high" : "normal");

    if (a11ySizeValue) a11ySizeValue.textContent = `${state.fontScale}%`;
    a11ySizeButtons.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.fontScale) === state.fontScale);
    });
    if (a11yContrastToggle) a11yContrastToggle.checked = state.highContrast;
  }

  function setA11yOpen(open) {
    if (!a11yPopover || !a11yToggleBtn) return;
    a11yPopover.classList.toggle("hidden", !open);
    a11yToggleBtn.setAttribute("aria-expanded", String(open));
  }

  if (a11yToggleBtn && a11yPopover) {
    a11yToggleBtn.addEventListener("click", () => {
      setA11yOpen(a11yPopover.classList.contains("hidden"));
    });
  }

  a11ySizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const scale = Number(btn.dataset.fontScale);
      if (!Number.isFinite(scale)) return;
      state.fontScale = scale;
      applyAccessibility();
      saveAccessibilityPrefs();
    });
  });

  if (a11yContrastToggle) {
    a11yContrastToggle.addEventListener("change", () => {
      state.highContrast = a11yContrastToggle.checked;
      applyAccessibility();
      saveAccessibilityPrefs();
    });
  }

  if (a11yResetBtn) {
    a11yResetBtn.addEventListener("click", () => {
      state.fontScale = 100;
      state.highContrast = false;
      applyAccessibility();
      saveAccessibilityPrefs();
    });
  }

  // ------------------------------------------------------------------------
  // Footer Visitors Widget (Flag Counter)
  // ------------------------------------------------------------------------
  function setVisitorsOpen(open) {
    if (!visitorsPopover || !visitorsToggleBtn) return;
    visitorsPopover.classList.toggle("is-open", open);
    visitorsPopover.setAttribute("aria-hidden", String(!open));
    visitorsToggleBtn.setAttribute("aria-expanded", String(open));
  }

  if (visitorsToggleBtn && visitorsPopover) {
    visitorsToggleBtn.addEventListener("click", () => {
      const next = !visitorsPopover.classList.contains("is-open");
      setVisitorsOpen(next);
    });
  }

  if (visitorsMinBtn) {
    visitorsMinBtn.addEventListener("click", () => setVisitorsOpen(false));
  }

  document.addEventListener("click", (e) => {
    if (visitorsWidget && visitorsPopover?.classList.contains("is-open") && !visitorsWidget.contains(e.target)) {
      setVisitorsOpen(false);
    }
    if (a11yControl && a11yPopover && !a11yPopover.classList.contains("hidden") && !a11yControl.contains(e.target)) {
      setA11yOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (visitorsPopover?.classList.contains("is-open")) setVisitorsOpen(false);
    if (a11yPopover && !a11yPopover.classList.contains("hidden")) setA11yOpen(false);
  });

  // Initialize
  loadAccessibilityPrefs();
  applyAccessibility();
  updateCountryCounts();
  applyTheme("dark");
  applyTranslations();
})();
