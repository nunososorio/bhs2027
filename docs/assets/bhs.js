(() => {
  const THEME_KEY = "nso_catalog_theme";
  const TRACK_KEY = "bhs2027_pathway";

  window.BHS_PATHWAYS = {
    oncology: {
      id: "oncology",
      label: "Cancer Genomics & Oncology",
      short: "Oncology",
      question: "Which transcriptional programs drive drug resistance in glioblastoma organoids (RNA-seq)?",
      pubmed_query: "spatial transcriptomics",
      recommended_nbs: ["01", "03", "06"],
      linux_example: "awk -F',' 'NR==1 || ($6 < 0.05 && ($2 > 1.5 || $2 < -1.5))' tcga_brca_deseq2.csv | head -n 15",
      fastq_sample: "@TCGA_BRCA_TUMOR_R1 length=46\nATGGATTTATCTGCTCTTCGCGTTGAAGAAGTACAAAATGTCATTA\n+\nIIIIIIIIIIHHHHHGGGGGFFFFEEEDDDCCBB@@;;885522!!",
      roleplay: {
        client_name: "Dra. Sofia Mendes (Oncology Wet-Lab)",
        client_brief: "12 bulk RNA-seq samples (6 drug-resistant vs. 6 sensitive glioblastoma organoids, PE 150 bp). Needs DEGs, pathways, and a volcano plot for a grant in 2 weeks.",
        hidden_pitfalls: [
          "Batch confounding: Batch_A has 4 Sensitive + 2 Resistant; Batch_B has 2 Sensitive + 4 Resistant.",
          "Sample R04 thawed during transport: RIN = 4.1 and 28.4% rRNA contamination.",
          "patient_code column still contains hospital/DOB codes (GDPR/pseudonymization issue)."
        ],
        bioinf_brief: "Interview Sofia without AI first to uncover batch design, RIN/QC flags, and privacy rules before building a STAR/Salmon -> DESeq2 pilot.",
        folder_tree: "project_gbm_rnaseq/\n├── S01_pilot_reads.fastq         # 40 reads (3' tail decay + Q31 '@' trap)\n├── sample_sheet.csv              # 12 samples (batch, RIN, clinical IDs)\n├── pilot_counts_matrix.csv       # 30 GBM + batch artifact genes\n└── wetlab_extraction_protocol.txt",
        bundle_zip: "data/roleplay/oncology/oncology_roleplay_data.zip",
        data_files: [
          { name: "sample_sheet.csv", path: "data/roleplay/oncology/sample_sheet.csv", note: "12 samples (batch, RIN, clinical IDs)" },
          { name: "pilot_counts_matrix.csv", path: "data/roleplay/oncology/pilot_counts_matrix.csv", note: "30 genes × 12 samples" },
          { name: "S01_pilot_reads.fastq", path: "data/roleplay/oncology/S01_pilot_reads.fastq", note: "40 pilot reads" },
          { name: "wetlab_extraction_protocol.txt", path: "data/roleplay/oncology/wetlab_extraction_protocol.txt", note: "Lab notes" }
        ],
        gold_standards: "FastQC + fastp -> Salmon/STAR -> DESeq2 (~ batch + condition) -> fgsea",
        pilot_task: "Write a pilot script checking sample_sheet.csv (RIN < 6, batch imbalance, clinical IDs) and inspecting S01_pilot_reads.fastq."
      }
    },
    infectious: {
      id: "infectious",
      label: "Infectious Diseases & AMR",
      short: "Infectious",
      question: "How do we detect AMR mutations and transmission clusters from M. tuberculosis WGS?",
      pubmed_query: "metagenomics",
      recommended_nbs: ["01", "02", "03"],
      linux_example: "grep -v '^#' MTB01_pilot_variants.vcf | awk '$6 >= 30 {print $1, $2, $4, $5, $6}'",
      fastq_sample: "@MTB_H37RV_RPOB_READ1 length=46\nGCGAGCTGATCCAAAACCAGATCCGGGTCGGCATGTCGCGGATGGA\n+\nIIIIIIIIIIIIHHHHGGGGFFFFEEEEDDDCCCBB@@==6633!!",
      roleplay: {
        client_name: "Dr. Miguel Ferreira (Clinical Microbiology)",
        client_brief: "16 M. tuberculosis MiSeq WGS isolates from Northern Portugal. Wants RIF/INH resistance calls (rpoB, katG, inhA) and transmission clustering.",
        hidden_pitfalls: [
          "Heteroresistance: rpoB H445Y is present at minor allele frequency AF = 0.18 (hard filters drop it!).",
          "Sputum samples MTB01 (12.4%) and MTB05 (14.1%) contain human host DNA (must deplete before ENA/SRA).",
          "Repetitive PE/PPE genes (pe_ppe_mask.bed) generate false-positive SNPs in phylogenies."
        ],
        bioinf_brief: "Interview Miguel without AI first to clarify H37Rv reference, heteroresistance thresholds, host depletion, and PE/PPE masking.",
        folder_tree: "project_mtb_amr/\n├── isolates_phenotypes.tsv       # 16 isolates (DST, depth, host DNA%)\n├── MTB01_pilot_variants.vcf      # rpoB S450L, AF=0.18 H445Y, PE/PPE traps\n├── pe_ppe_mask.bed               # Repetitive loci to mask\n└── lab_sequencing_notes.txt",
        bundle_zip: "data/roleplay/infectious/infectious_roleplay_data.zip",
        data_files: [
          { name: "isolates_phenotypes.tsv", path: "data/roleplay/infectious/isolates_phenotypes.tsv", note: "16 isolates (DST, host DNA%)" },
          { name: "MTB01_pilot_variants.vcf", path: "data/roleplay/infectious/MTB01_pilot_variants.vcf", note: "VCF with AF=0.18 & PE/PPE" },
          { name: "pe_ppe_mask.bed", path: "data/roleplay/infectious/pe_ppe_mask.bed", note: "Mask regions" },
          { name: "lab_sequencing_notes.txt", path: "data/roleplay/infectious/lab_sequencing_notes.txt", note: "Lab notes" }
        ],
        gold_standards: "FastQC + fastp -> Host depletion -> BWA-MEM2 -> BCFtools / TB-Profiler -> PE/PPE mask -> IQ-TREE2",
        pilot_task: "Write a pilot script filtering MTB01_pilot_variants.vcf (QUAL >= 30, DP >= 20, AF >= 0.10) while masking pe_ppe_mask.bed."
      }
    },
    singlecell: {
      id: "singlecell",
      label: "Single-Cell & Neuro-Immuno",
      short: "Single-Cell",
      question: "Which immune subpopulations shift state in 10x scRNA-seq without falling for pseudoreplication?",
      pubmed_query: "single-cell",
      recommended_nbs: ["03", "04", "05"],
      linux_example: "zcat barcodes.tsv.gz | wc -l && zcat features.tsv.gz | grep -i '^MT-' | head -n 10",
      fastq_sample: "@10X_PBMC_CELLBC_UMI length=46\nAAACCCAAGAAACACTATGCTAGCTAGCGGTTAACCTAGCATCGAT\n+\nIIIIIIIIIIIIIIIHHHHHHHGGGGGGFFFFEEEDDDCCBB;;!!",
      roleplay: {
        client_name: "Dra. Inês Carvalho (Neuroimmunology)",
        client_brief: "4 mouse brain 10x scRNA-seq libraries (2 WT, 2 neuroinflammation). Wants UMAP clusters, cell types, and microglia activation markers.",
        hidden_pitfalls: [
          "DIS1 sat 95 min on ice during dissociation -> 38% stressed high-mitochondrial cells (pct_counts_mt > 20%).",
          "Overloading 12,000 cells/lane created ~7% doublets co-expressing Tmem119 + Gfap.",
          "n = 2 mice per condition: testing 4,000 cells as independent replicates causes severe pseudoreplication."
        ],
        bioinf_brief: "Interview Inês without AI first to uncover dissociation stress, doublet rates, and biological replicate limits before scripting Scanpy QC.",
        folder_tree: "project_neuro_scrna/\n├── library_qc_notes.csv          # 4 libraries (dissociation min, MT%, doublets)\n├── pilot_cells_qc.csv            # 200 cells (WT1 vs DIS1 QC + markers)\n└── experiment_summary.txt",
        bundle_zip: "data/roleplay/singlecell/singlecell_roleplay_data.zip",
        data_files: [
          { name: "library_qc_notes.csv", path: "data/roleplay/singlecell/library_qc_notes.csv", note: "4 libraries QC summary" },
          { name: "pilot_cells_qc.csv", path: "data/roleplay/singlecell/pilot_cells_qc.csv", note: "200 cells QC + markers" },
          { name: "experiment_summary.txt", path: "data/roleplay/singlecell/experiment_summary.txt", note: "Lab notes" }
        ],
        gold_standards: "Cell Ranger QC -> Scanpy QC (MT%, doublets) -> PCA -> Harmony/scVI -> Leiden + UMAP -> Pseudobulk DE",
        pilot_task: "Write a Python pilot script on pilot_cells_qc.csv comparing WT1 vs DIS1 MT% and doublet scores, and justifying cutoffs."
      }
    },
    proteomics: {
      id: "proteomics",
      label: "Clinical Proteomics & Biomarkers",
      short: "Proteomics",
      question: "Which plasma proteins discriminate responders vs. non-responders in DIA-NN LC-MS/MS?",
      pubmed_query: "clinical proteomics",
      recommended_nbs: ["01", "03", "07"],
      linux_example: "head -n 1 diann_pg_matrix.tsv | tr '\\t' '\\n' | nl && wc -l diann_pg_matrix.tsv",
      fastq_sample: ">ALB_HUMAN_PEPTIDE_TRYPTIC_DEMO\nDAHKSEVAHRFKDLGEENFKALVLIAFAQYLQQCPFEDHVKLVNEV",
      roleplay: {
        client_name: "Dr. Ricardo Lopes (Clinical Proteomics)",
        client_brief: "40 human plasma DIA-NN LC-MS/MS samples (20 responders, 20 non-responders). Wants a 5-protein diagnostic signature with ROC-AUC > 0.90.",
        hidden_pitfalls: [
          "Intensities are raw linear scale (must log2-transform!) and ~29% are left-censored MNAR missing values.",
          "3 tubes (P07, P19, P33) have erythrocyte hemolysis (~42x HBA1/HBB/CA1 spike).",
          "Selecting top 5 proteins across all 40 patients BEFORE cross-validation causes data leakage."
        ],
        bioinf_brief: "Interview Ricardo without AI first to uncover hemolysis flags, MNAR missingness, log2 scaling, and strict CV separation.",
        folder_tree: "project_plasma_dia/\n├── clinical_cohort.csv           # 40 patients (response, hemolysis)\n├── diann_pg_matrix.tsv           # 50 proteins × 40 samples (raw linear + NA)\n└── ms_acquisition_notes.txt",
        bundle_zip: "data/roleplay/proteomics/proteomics_roleplay_data.zip",
        data_files: [
          { name: "clinical_cohort.csv", path: "data/roleplay/proteomics/clinical_cohort.csv", note: "40 patients metadata" },
          { name: "diann_pg_matrix.tsv", path: "data/roleplay/proteomics/diann_pg_matrix.tsv", note: "50 proteins × 40 samples" },
          { name: "ms_acquisition_notes.txt", path: "data/roleplay/proteomics/ms_acquisition_notes.txt", note: "Lab notes" }
        ],
        gold_standards: "Hemolysis QC -> log2 + Median norm -> MNAR imputation (MinProb/QRILC) -> limma + FDR -> Nested CV",
        pilot_task: "Write a Pandas pilot script inspecting NA% per protein, flagging HBA1/HBB hemolysis outliers, and comparing raw vs. log2 distributions."
      }
    }
  };

  window.getActivePathway = () => {
    try {
      const saved = localStorage.getItem(TRACK_KEY);
      if (saved && window.BHS_PATHWAYS[saved]) return window.BHS_PATHWAYS[saved];
    } catch (_) {}
    return window.BHS_PATHWAYS.oncology;
  };

  window.setActivePathway = (id) => {
    if (!window.BHS_PATHWAYS[id]) return;
    try { localStorage.setItem(TRACK_KEY, id); } catch (_) {}
    syncPathwayUI();
    window.dispatchEvent(new CustomEvent("bhs:pathway-changed", { detail: window.BHS_PATHWAYS[id] }));
  };

  function syncPathwayUI() {
    const pw = window.getActivePathway();
    const sel = document.getElementById("navPathwaySelect");
    if (sel) sel.value = pw.id;
    document.querySelectorAll("[data-pw-field]").forEach(el => {
      if (pw[el.dataset.pwField] !== undefined) el.textContent = pw[el.dataset.pwField];
    });
    document.querySelectorAll("[data-pw-code]").forEach(el => {
      if (pw[el.dataset.pwCode] !== undefined) el.textContent = pw[el.dataset.pwCode];
    });
  }

  // Theme toggle
  const themeBtn = document.getElementById("themeToggle");
  function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    if (themeBtn) themeBtn.textContent = dark ? "Light" : "Dark";
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (_) {}
  }
  if (themeBtn) themeBtn.addEventListener("click", () => applyTheme(!document.body.classList.contains("dark")));
  try { if (localStorage.getItem(THEME_KEY) === "dark") applyTheme(true); } catch (_) {}

  // Persistent checklists
  document.querySelectorAll("input[type='checkbox'][data-check-key]").forEach(cb => {
    const key = "bhs2027_chk_" + cb.dataset.checkKey;
    try {
      if (localStorage.getItem(key) === "1") { cb.checked = true; cb.closest("label")?.classList.add("done"); }
    } catch (_) {}
    cb.addEventListener("change", () => {
      cb.closest("label")?.classList.toggle("done", cb.checked);
      try { localStorage.setItem(key, cb.checked ? "1" : "0"); } catch (_) {}
    });
  });

  // Micro-evidence local draft storage + Export + Optional Teacher Form link from course-data.json
  const MICRO_DEFS = [
    { key: "me_day1", label: "Class 1 (Feb 8) — Linux Manual Foundations" },
    { key: "me_day2", label: "Class 2 (Feb 10) — AI Audit & Role-Play Defense" },
    { key: "me_day3", label: "Class 3 (Feb 11) — FASTQ/Phred & Governance" },
    { key: "me_day46", label: "Classes 4–6 (Feb 12–17) — Omics & PCA vs UMAP" },
    { key: "me_pres", label: "Presentations (Feb 22) — Peer Critique & Synthesis" }
  ];
  window.BHS_MICRO_DEFS = MICRO_DEFS;

  document.querySelectorAll("textarea[data-micro-key]").forEach(ta => {
    const mKey = ta.dataset.microKey;
    const key = "bhs2027_" + mKey;
    const statusEl = document.querySelector(`[data-micro-status="${mKey}"]`);
    const paintWords = (val) => {
      const w = (val || "").trim().split(/\s+/).filter(Boolean).length;
      if (statusEl) statusEl.textContent = w ? `Draft saved in browser (${w} words)` : "Draft saved locally";
    };
    try {
      const saved = localStorage.getItem(key);
      if (saved) { ta.value = saved; paintWords(saved); }
    } catch (_) {}
    ta.addEventListener("input", () => {
      try { localStorage.setItem(key, ta.value); } catch (_) {}
      paintWords(ta.value);
    });
  });

  document.querySelectorAll("[data-copy-micro]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const ta = document.querySelector(`textarea[data-micro-key="${btn.dataset.copyMicro}"]`);
      if (!ta || !ta.value.trim()) return;
      try {
        await navigator.clipboard.writeText(ta.value.trim());
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = orig; }, 1200);
      } catch (_) {}
    });
  });


  // Direct Email submission (mailto + UMinho Outlook Web) with standardized subject tag
  const MICRO_TAGS = {
    me_day1: { tag: "[BHS2027-ME1]", title: "Class 1 (Feb 8) - Linux Manual Foundations" },
    me_day2: { tag: "[BHS2027-ME2]", title: "Class 2 (Feb 10) - AI Audit & Role-Play Defense" },
    me_day3: { tag: "[BHS2027-ME3]", title: "Class 3 (Feb 11) - FASTQ/Phred & Governance" },
    me_day46: { tag: "[BHS2027-ME4]", title: "Classes 4-6 (Feb 12-17) - Omics & PCA vs UMAP" },
    me_pres: { tag: "[BHS2027-ME5]", title: "Presentations (Feb 22) - Peer Critique & Synthesis" }
  };

  window.emailMicroEvidence = (mKey, mode = "mailto") => {
    const ta = document.querySelector(`textarea[data-micro-key="${mKey}"]`);
    const text = (ta ? ta.value : "").trim();
    if (!text) {
      alert("Write your short AI-free reflection in the box first, then click Email.");
      ta?.focus();
      return;
    }
    const pw = window.getActivePathway();
    const meta = MICRO_TAGS[mKey] || { tag: "[BHS2027-ME]", title: mKey };
    const to = "nosorio@med.uminho.pt";
    const subject = `${meta.tag} ${meta.title} (${pw.short})`;
    const body = [
      `Course: BHS 2027 - ${meta.title}`,
      `Track: ${pw.label}`,
      `Date: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      "",
      "AI-Free Micro-Evidence:",
      text
    ].join("
");

    if (mode === "outlook") {
      const url = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.open(url, "_blank", "noopener");
    } else {
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
  };

  window.exportMicroEvidencePortfolio = () => {
    const pw = window.getActivePathway();
    const lines = [
      "# BHS 2027 — AI-Free Micro-Evidence Portfolio",
      `Pathway: ${pw.label}`,
      `Exported: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      ""
    ];
    MICRO_DEFS.forEach(m => {
      let val = "";
      try { val = (localStorage.getItem("bhs2027_" + m.key) || "").trim(); } catch (_) {}
      lines.push(`## ${m.label}`, val || "_(Not completed)_", "");
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
    a.download = `BHS2027_MicroEvidences_${pw.id}.md`;
    a.click();
  };

  // Auto-wire optional teacher submission form URL from course-data.json if configured
  const formBtns = document.querySelectorAll("[data-micro-form-link]");
  if (formBtns.length) {
    fetch("course-data.json", { cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && d.micro_evidence_form_url) {
          formBtns.forEach(a => {
            a.href = d.micro_evidence_form_url;
            a.style.display = "inline-flex";
          });
        }
      }).catch(() => {});
  }

  // Navbar track selector
  const navSel = document.getElementById("navPathwaySelect");
  if (navSel) navSel.addEventListener("change", () => window.setActivePathway(navSel.value));
  syncPathwayUI();

  // QR modal
  const qrBtn = document.getElementById("qrBtn");
  if (qrBtn) {
    const modal = document.createElement("div");
    modal.className = "qr-backdrop";
    modal.innerHTML = `
      <div class="qr-dialog" role="dialog" aria-modal="true" aria-label="Classroom QR Code">
        <div style="font-size:0.7rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--accent);">Classroom QR</div>
        <h3 style="font-family:var(--font-serif);font-size:1.12rem;margin-top:0.2rem;" id="qrTitle"></h3>
        <img id="qrImg" alt="QR Code">
        <div id="qrUrl" style="font-family:var(--font-mono);font-size:0.72rem;color:var(--ink-muted);word-break:break-all;margin-bottom:0.85rem;"></div>
        <div style="display:flex;justify-content:center;gap:0.5rem;">
          <button class="btn" id="qrCopy" type="button">Copy URL</button>
          <button class="btn primary" id="qrClose" type="button">Close</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    qrBtn.addEventListener("click", () => {
      const url = window.location.href;
      document.getElementById("qrTitle").textContent = document.title;
      document.getElementById("qrUrl").textContent = url;
      document.getElementById("qrImg").src = "https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=" + encodeURIComponent(url);
      modal.classList.add("open");
    });
    modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("open"); });
    modal.querySelector("#qrClose").addEventListener("click", () => modal.classList.remove("open"));
    modal.querySelector("#qrCopy").addEventListener("click", async e => {
      try { await navigator.clipboard.writeText(window.location.href); e.target.textContent = "Copied!"; setTimeout(() => { e.target.textContent = "Copy URL"; }, 1200); } catch (_) {}
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") modal.classList.remove("open"); });
  }
})();
