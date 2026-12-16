(() => {
  const THEME_KEY = "nso_catalog_theme";
  const TRACK_KEY = "bhs2027_pathway";

  // ===== PERSONALIZED BIOMEDICAL PATHWAYS =====
  window.BHS_PATHWAYS = {
    oncology: {
      id: "oncology",
      label: "Cancer Genomics & Precision Oncology",
      short: "Oncology",
      question: "Which transcriptional programs drive drug resistance in glioblastoma / breast cancer cohorts (TCGA)?",
      pubmed_query: "spatial transcriptomics",
      recommended_nbs: ["01", "03", "06"],
      linux_example: "awk -F',' 'NR==1 || ($6 < 0.05 && ($2 > 1.5 || $2 < -1.5))' tcga_brca_deseq2.csv | head -n 15",
      fastq_sample: `@TCGA_BRCA_TUMOR_R1 length=46\nATGGATTTATCTGCTCTTCGCGTTGAAGAAGTACAAAATGTCATTA\n+\nIIIIIIIIIIHHHHHGGGGGFFFFEEEDDDCCBB@@;;885522!!`,
      roleplay: {
        client_name: "Dra. Sofia Mendes (Wet-Lab Oncology Researcher)",
        client_brief: "Sequenced 12 bulk RNA-seq samples (6 drug-resistant vs. 6 sensitive glioblastoma organoids, paired-end 150 bp, Illumina NovaSeq). Wants a list of differentially expressed genes, pathway enrichment, and a publication-ready volcano plot for a grant deadline in 2 weeks.",
        hidden_pitfalls: [
          "Samples were processed in 2 separate sequencing batches (Batch A: 4 sensitive + 2 resistant; Batch B: 2 sensitive + 4 resistant) — severe confounding risk if batch is ignored!",
          "Sample IDs in metadata CSV still contain hospital clinical codes (GDPR / pseudonymization check required before any cloud/web upload).",
          "One resistant sample (R04) had RIN = 4.1 and high rRNA contamination."
        ],
        bioinf_brief: "Act as a Next-Gen Bioinformatician partnering with AI. Interview Sofia first (no AI yet!) to uncover batch design, RIN/QC flags, and clinical privacy rules before designing a reproducible STAR/Salmon → DESeq2 pipeline.",
        folder_tree: `project_gbm_rnaseq/\n├── raw_data/\n│   ├── S01_R1.fastq.gz ... R06_R2.fastq.gz   # 12 paired-end samples (Batch A & B)\n├── metadata/\n│   ├── sample_sheet.csv                      # sample_id, condition, batch, RIN, patient_code\n├── lab_methods/\n│   ├── wetlab_extraction_protocol.txt        # TruSeq Stranded mRNA, NovaSeq 6000\n└── reference_papers/\n    ├── Love_2014_DESeq2_GenomeBiol.pdf\n    └── Patro_2017_Salmon_NatMethods.pdf`,
        gold_standards: "FastQC + MultiQC → fastp → Salmon/STAR → tximport → DESeq2 (~ batch + condition) → fgsea / clusterProfiler",
        bundle_zip: "data/roleplay/oncology/oncology_roleplay_data.zip",
        data_files: [
          { name: "sample_sheet.csv", path: "data/roleplay/oncology/sample_sheet.csv", note: "12 samples (batch, RIN, clinical IDs)" },
          { name: "pilot_counts_matrix.csv", path: "data/roleplay/oncology/pilot_counts_matrix.csv", note: "30 GBM genes × 12 samples" },
          { name: "S01_pilot_reads.fastq", path: "data/roleplay/oncology/S01_pilot_reads.fastq", note: "40 pilot reads (3' tail QC)" },
          { name: "wetlab_extraction_protocol.txt", path: "data/roleplay/oncology/wetlab_extraction_protocol.txt", note: "Lab protocol & batch notes" }
        ],
        pilot_task: "Generate a Bash/Python pilot script for 1 sample (S01) running QC + pseudo-alignment summary, plus a Python script checking sample_sheet.csv for RIN < 6 and batch imbalance."
      }
    },
    infectious: {
      id: "infectious",
      label: "Infectious Diseases & Pathogen Genomics",
      short: "Infectious / AMR",
      question: "How do we detect antimicrobial resistance (AMR) mutations and transmission clusters from M. tuberculosis WGS?",
      pubmed_query: "metagenomics",
      recommended_nbs: ["01", "02", "03"],
      linux_example: "grep -v '^#' mtb_sample01.vcf | awk '$6 >= 30 {print $1, $2, $4, $5, $6}' | head -n 15",
      fastq_sample: `@MTB_H37RV_RPOB_READ1 length=46\nGCGAGCTGATCCAAAACCAGATCCGGGTCGGCATGTCGCGGATGGA\n+\nIIIIIIIIIIIIHHHHGGGGFFFFEEEEDDDCCCBB@@==6633!!`,
      roleplay: {
        client_name: "Dr. Miguel Ferreira (Clinical Microbiologist)",
        client_brief: "Has Illumina MiSeq WGS reads from 16 Mycobacterium tuberculosis clinical isolates collected across Northern Portugal. Wants to identify rifampicin/isoniazid resistance mutations (rpoB, katG, inhA) and check whether 4 patients belong to the same transmission cluster.",
        hidden_pitfalls: [
          "Isolate MTB_09 is a mixed infection / heteroresistant sample (minor allele frequency ~18%) — default hard-calling filters will miss the resistance SNP!",
          "Fastq files include 12% human host DNA contamination that must be filtered before public ENA/SRA deposition.",
          "Repetitive PE/PPE genes in M. tuberculosis cause false-positive SNPs in phylogenetic trees if not masked."
        ],
        bioinf_brief: "Act as a Next-Gen Bioinformatician partnering with AI. Interview Miguel to clarify reference genome (H37Rv), heteroresistance thresholds, host depletion, and clinical turnaround requirements before scripting.",
        folder_tree: `project_mtb_amr/\n├── raw_data/\n│   ├── MTB01_R1.fastq.gz ... MTB16_R2.fastq.gz\n├── reference/\n│   ├── H37Rv.fasta & pe_ppe_mask.bed\n├── metadata/\n│   ├── isolates_phenotypes.tsv               # isolate_id, DST_RIF, DST_INH, collection_date\n└── reference_papers/\n    ├── WHO_2023_MTB_Mutation_Catalogue.pdf\n    └── Phelan_2019_TBProfiler_GenomeMed.pdf`,
        gold_standards: "FastQC + fastp → Host depletion (Kraken2/Bowtie2) → BWA-MEM2 → Samtools/BCFtools or TB-Profiler → PE/PPE masking → IQ-TREE2",
        bundle_zip: "data/roleplay/infectious/infectious_roleplay_data.zip",
        data_files: [
          { name: "isolates_phenotypes.tsv", path: "data/roleplay/infectious/isolates_phenotypes.tsv", note: "16 isolates (DST, depth, host DNA%)" },
          { name: "MTB01_pilot_variants.vcf", path: "data/roleplay/infectious/MTB01_pilot_variants.vcf", note: "H37Rv VCF (rpoB, katG, AF=0.18, PE/PPE)" },
          { name: "pe_ppe_mask.bed", path: "data/roleplay/infectious/pe_ppe_mask.bed", note: "Repetitive PE/PPE mask regions" },
          { name: "lab_sequencing_notes.txt", path: "data/roleplay/infectious/lab_sequencing_notes.txt", note: "MiSeq & WHO catalogue notes" }
        ],
        pilot_task: "Generate a reproducible pilot script for 1 isolate (MTB01) to check read quality, map to H37Rv, and flag variants in rpoB with depth ≥ 20x and allele frequency ≥ 10%."
      }
    },
    singlecell: {
      id: "singlecell",
      label: "Single-Cell, Immunology & Neuroscience",
      short: "Single-Cell",
      question: "Which immune or neural subpopulations shift state between healthy controls and disease in 10x scRNA-seq?",
      pubmed_query: "single-cell",
      recommended_nbs: ["03", "04", "05"],
      linux_example: "zcat barcodes.tsv.gz | wc -l && zcat features.tsv.gz | grep -i '^MT-' | head -n 10",
      fastq_sample: `@10X_PBMC_CELLBC_UMI length=46\nAAACCCAAGAAACACTATGCTAGCTAGCGGTTAACCTAGCATCGAT\n+\nIIIIIIIIIIIIIIIHHHHHHHGGGGGGFFFFEEEDDDCCBB;;!!`,
      roleplay: {
        client_name: "Dra. Inês Carvalho (Neuroimmunology Postdoc)",
        client_brief: "Ran 10x Genomics 3' scRNA-seq on 4 mouse brain immune-cell libraries (2 WT, 2 neuroinflammation model). Already has Cell Ranger filtered matrices and wants UMAP clusters, cell-type annotation, and microglia activation markers.",
        hidden_pitfalls: [
          "Library 3 had prolonged tissue dissociation on ice → 38% high-mitochondrial stressed cells and elevated ambient RNA.",
          "She wants to run differential expression treating 4,000 individual cells as independent replicates (pseudoreplication pitfall instead of pseudobulk / biological replicate awareness!).",
          "Doublet rate is ~7% because 12,000 cells were loaded per lane."
        ],
        bioinf_brief: "Act as a Next-Gen Bioinformatician partnering with AI. Interview Inês to uncover dissociation quality, mitochondrial % cutoffs, doublet detection, and why biological replicates (n=2 per group) limit statistical claims.",
        folder_tree: `project_neuro_scrna/\n├── cellranger_outputs/\n│   ├── WT1/filtered_feature_bc_matrix.h5 ... DIS2/\n│   └── WT1/web_summary.html\n├── metadata/\n│   ├── library_qc_notes.csv                  # lib_id, condition, dissociation_min, loaded_cells\n└── reference_papers/\n    ├── Heumos_2023_scBestPractices_NatRevGenet.pdf\n    └── Wolf_2018_Scanpy_GenomeBiol.pdf`,
        gold_standards: "Cell Ranger QC → Scanpy/AnnData QC (MT%, n_genes, Scrublet doublets) → Normalize + HVG → PCA → Harmony/scVI → Leiden + UMAP → Marker annotation & Pseudobulk DE",
        bundle_zip: "data/roleplay/singlecell/singlecell_roleplay_data.zip",
        data_files: [
          { name: "library_qc_notes.csv", path: "data/roleplay/singlecell/library_qc_notes.csv", note: "4 libraries (dissociation time, MT%, doublets)" },
          { name: "pilot_cells_qc.csv", path: "data/roleplay/singlecell/pilot_cells_qc.csv", note: "200 cells (WT1 vs DIS1 QC + markers)" },
          { name: "experiment_summary.txt", path: "data/roleplay/singlecell/experiment_summary.txt", note: "10x v3.1 & replicate notes" }
        ],
        pilot_task: "Generate a Scanpy/Python pilot script for 1 sample (WT1) computing QC metrics (pct_counts_mt, total_counts), filtering low-quality droplets, and justifying thresholds."
      }
    },
    proteomics: {
      id: "proteomics",
      label: "Clinical Proteomics & Biomarker Discovery",
      short: "Proteomics",
      question: "Which serum proteins discriminate early-stage responders vs. non-responders in LC-MS/MS DIA proteomics?",
      pubmed_query: "clinical proteomics",
      recommended_nbs: ["01", "03", "07"],
      linux_example: "head -n 1 pg_matrix.tsv | tr '\\t' '\\n' | nl && wc -l pg_matrix.tsv",
      fastq_sample: `>ALB_HUMAN_PEPTIDE_TRYPTIC_DEMO\nDAHKSEVAHRFKDLGEENFKALVLIAFAQYLQQCPFEDHVKLVNEV`,
      roleplay: {
        client_name: "Dr. Ricardo Lopes (Clinical Proteomics Researcher)",
        client_brief: "Collected 40 human plasma samples (20 responders, 20 non-responders) analyzed by DIA-NN LC-MS/MS. Has a protein-group intensity matrix (pg_matrix.tsv) and wants a 5-protein diagnostic signature with ROC-AUC > 0.90.",
        hidden_pitfalls: [
          "35% of proteins have missing values (MNAR — left-censored below detection limit); naive mean imputation or zero-filling will severely distort fold-changes!",
          "Data leakage risk if feature selection (top 5 proteins) is done on all 40 patients *before* cross-validation.",
          "Hemolysis occurred in 3 plasma tubes (elevated HBA1/HBB hemoglobin contaminants)."
        ],
        bioinf_brief: "Act as a Next-Gen Bioinformatician partnering with AI. Interview Ricardo to clarify missingness mechanisms (MNAR vs MAR), hemolysis QC markers, log2 normalization, and strict train/test separation to avoid overfitting.",
        folder_tree: `project_plasma_dia/\n├── processed_ms/\n│   ├── diann_pg_matrix.tsv                   # 850 protein groups × 40 samples\n├── metadata/\n│   ├── clinical_cohort.csv                   # sample_id, response, age, sex, hemolysis_flag\n└── reference_papers/\n    ├── Demichev_2020_DIANN_NatMethods.pdf\n    └── Lazar_2016_MissingValues_JProteomeRes.pdf`,
        gold_standards: "Contaminant/hemolysis QC → log2 transform → Median/VSN normalization → Left-censored imputation (MinProb/QRILC) → limma empirical Bayes + FDR → Nested CV biomarker validation",
        bundle_zip: "data/roleplay/proteomics/proteomics_roleplay_data.zip",
        data_files: [
          { name: "clinical_cohort.csv", path: "data/roleplay/proteomics/clinical_cohort.csv", note: "40 patients (response, hemolysis)" },
          { name: "diann_pg_matrix.tsv", path: "data/roleplay/proteomics/diann_pg_matrix.tsv", note: "50 proteins × 40 samples (raw linear + MNAR NA)" },
          { name: "ms_acquisition_notes.txt", path: "data/roleplay/proteomics/ms_acquisition_notes.txt", note: "DIA-NN & leakage notes" }
        ],
        pilot_task: "Generate a Python/Pandas pilot script inspecting missingness per protein/sample, flagging HBA1/HBB hemolysis outliers, and comparing raw vs. log2 intensity distributions."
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
      const key = el.dataset.pwField;
      if (pw[key] !== undefined) el.textContent = pw[key];
    });
    document.querySelectorAll("[data-pw-code]").forEach(el => {
      const key = el.dataset.pwCode;
      if (pw[key] !== undefined) el.textContent = pw[key];
    });
  }

  // ===== THEME TOGGLE =====
  const themeBtn = document.getElementById("themeToggle");
  function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    if (themeBtn) themeBtn.textContent = dark ? "Light" : "Dark";
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (_) {}
  }
  if (themeBtn) themeBtn.addEventListener("click", () => applyTheme(!document.body.classList.contains("dark")));
  try { if (localStorage.getItem(THEME_KEY) === "dark") applyTheme(true); } catch (_) {}

  // ===== PERSISTENT CHECKLISTS =====
  document.querySelectorAll("input[type='checkbox'][data-check-key]").forEach(cb => {
    const key = "bhs2027_chk_" + cb.dataset.checkKey;
    try {
      if (localStorage.getItem(key) === "1") {
        cb.checked = true;
        cb.closest("label")?.classList.add("done");
      }
    } catch (_) {}
    cb.addEventListener("change", () => {
      cb.closest("label")?.classList.toggle("done", cb.checked);
      try { localStorage.setItem(key, cb.checked ? "1" : "0"); } catch (_) {}
    });
  });

  // ===== AI-FREE MICRO-EVIDENCE PERSISTENCE & EXPORT =====
  const MICRO_DEFS = [
    { key: "me_day1", label: "Class 1 (Feb 8) — Linux Manual Foundations" },
    { key: "me_day2", label: "Class 2 (Feb 10) — AI Failure Mode & Role-Play Defense" },
    { key: "me_day3", label: "Class 3 (Feb 11) — FASTQ/Phred & Database Governance" },
    { key: "me_day46", label: "Classes 4–6 (Feb 12–17) — Omics Scaling & Dimensionality Reduction" },
    { key: "me_pres", label: "Presentations (Feb 22) — Peer Critique & Synthesis" }
  ];
  window.BHS_MICRO_DEFS = MICRO_DEFS;

  document.querySelectorAll("textarea[data-micro-key]").forEach(ta => {
    const key = "bhs2027_" + ta.dataset.microKey;
    const statusEl = document.querySelector(`[data-micro-status="${ta.dataset.microKey}"]`);
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        ta.value = saved;
        if (statusEl) statusEl.textContent = `Saved locally (${saved.trim().split(/\s+/).filter(Boolean).length} words)`;
      }
    } catch (_) {}
    ta.addEventListener("input", () => {
      try { localStorage.setItem(key, ta.value); } catch (_) {}
      const words = ta.value.trim().split(/\s+/).filter(Boolean).length;
      if (statusEl) statusEl.textContent = words ? `Saved locally (${words} words)` : "Not started yet";
    });
  });

  window.exportMicroEvidencePortfolio = () => {
    const pw = window.getActivePathway();
    const lines = [
      "# BHS 2027 — AI-Free Micro-Evidence Portfolio",
      `Personalized Pathway: ${pw.label}`,
      `Exported: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      ""
    ];
    let done = 0;
    MICRO_DEFS.forEach(m => {
      let val = "";
      try { val = (localStorage.getItem("bhs2027_" + m.key) || "").trim(); } catch (_) {}
      if (val) done += 1;
      lines.push(`## ${m.label}`);
      lines.push(val || "_(Not completed yet)_");
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `BHS2027_MicroEvidences_${pw.id}.md`;
    a.click();
    return done;
  };

  // ===== NAVBAR PATHWAY SELECTOR =====
  const navSel = document.getElementById("navPathwaySelect");
  if (navSel) {
    navSel.addEventListener("change", () => window.setActivePathway(navSel.value));
  }
  syncPathwayUI();

  // ===== UNIVERSAL QR CODE MODAL =====
  const qrBtn = document.getElementById("qrBtn");
  if (qrBtn) {
    const modal = document.createElement("div");
    modal.className = "qr-backdrop";
    modal.innerHTML = `
      <div class="qr-dialog" role="dialog" aria-modal="true" aria-label="Classroom QR Code">
        <div style="font-size:0.72rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--accent);">Classroom Quick Access</div>
        <h3 style="font-family:var(--font-serif);font-size:1.18rem;margin-top:0.25rem;" id="qrTitle"></h3>
        <img id="qrImg" alt="QR Code">
        <div id="qrUrl" style="font-family:var(--font-mono);font-size:0.74rem;color:var(--ink-muted);word-break:break-all;margin-bottom:0.9rem;"></div>
        <div style="display:flex;justify-content:center;gap:0.5rem;">
          <button class="btn" id="qrCopy" type="button">Copy URL</button>
          <button class="btn primary" id="qrClose" type="button">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    qrBtn.addEventListener("click", () => {
      const url = window.location.href;
      document.getElementById("qrTitle").textContent = document.title;
      document.getElementById("qrUrl").textContent = url;
      document.getElementById("qrImg").src =
        "https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=" + encodeURIComponent(url);
      modal.classList.add("open");
    });
    modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("open"); });
    modal.querySelector("#qrClose").addEventListener("click", () => modal.classList.remove("open"));
    modal.querySelector("#qrCopy").addEventListener("click", async e => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        e.target.textContent = "Copied!";
        setTimeout(() => { e.target.textContent = "Copy URL"; }, 1200);
      } catch (_) {}
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") modal.classList.remove("open"); });
  }
})();
