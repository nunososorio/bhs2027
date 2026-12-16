# BHS 2027 — Bioinformatics in Health Sciences

**18th Edition · Escola de Medicina, Universidade do Minho**  
**Coordinators:** Nuno S. Osório (`nosorio@med.uminho.pt`) & Bruno Costa (`bfmcosta@med.uminho.pt`)  
**Live Course Portal:** **[https://nunososorio.github.io/bhs2027/](https://nunososorio.github.io/bhs2027/)**

All-in-one public course repository for BHS 2027 — replacing standalone welcome slides and shared spreadsheets with a version-controlled web portal, single-source JSON schedule (`docs/course-data.json`), automated GitHub Issues Web Server registry, embedded live PubMed Omics Explorer, and 1-click Google Colab notebooks.

## Course Portal Pages (`/docs`)

| Page | Live URL | Purpose |
| :--- | :--- | :--- |
| **Course Hub** | [`/bhs2027/`](https://nunososorio.github.io/bhs2027/) | 15-session chronogram, `.ics` calendar export, MSc/PhD evaluation & grade simulator, pre-start checklist |
| **Welcome Slide Deck** | [`/bhs2027/welcome.html`](https://nunososorio.github.io/bhs2027/welcome.html) | Built-in fullscreen Day-1 presentation replacing `BHS 2026.pdf` (`←`/`→`, `F` fullscreen, live QR code) |
| **Linux & AI-Assisted Coding** | [`/bhs2027/linux-ai.html`](https://nunososorio.github.io/bhs2027/linux-ai.html) | Interactive bioinformatics command lab, Day 1 vs Day 2 comparative protocol, 4-point AI audit |
| **Sequences & Phred Lab** | [`/bhs2027/sequences-webservers.html`](https://nunososorio.github.io/bhs2027/sequences-webservers.html) | Live browser FASTA/FASTQ & Phred-33 quality inspector |
| **Web Server Project & Registry** | [`/bhs2027/webserver-project.html`](https://nunososorio.github.io/bhs2027/webserver-project.html) | Official 4-step instructions, NAR Vol. 54 W1 link, live GitHub-powered claim board & 15+15 min talk timer |
| **Omics Trends & Python Cloud** | [`/bhs2027/omics-python.html`](https://nunososorio.github.io/bhs2027/omics-python.html) | Embedded [`/omics/`](https://nunososorio.github.io/omics/) PubMed explorer + 7 curated Colab notebook launchers |
| **Practice Self-Check** | [`/bhs2027/practice-quiz.html`](https://nunososorio.github.io/bhs2027/practice-quiz.html) | 10-question self-graded formative quiz |

## GitHub-Native Web Server Selection System

Instead of an external shared spreadsheet, students claim their NAR Vol. 54 W1 web server paper directly via [GitHub Issue Form](https://github.com/nunososorio/bhs2027/issues/new?template=webserver-registration.yml):
1. `.github/ISSUE_TEMPLATE/webserver-registration.yml` collects Team Name, Track, Members (First Name + Initial / handle), Web Server Name, NAR Paper URL, Live URL, and Planned Novel Dataset.
2. `.github/workflows/check-webserver-claim.yml` runs automatically on every new claim, detects duplicates against earlier open claims, checks team size (4–5 members), and labels the issue `confirmed` or `duplicate-claim`.
3. `docs/webserver-project.html` queries the public GitHub Issues API to render the live claimed board in real time.

## Updating for Future Editions

Edit **`docs/course-data.json`** to update dates, coordinators, evaluation weights, or the annual NAR Web Server Issue link—`index.html`, `welcome.html`, and the `.ics` calendar export update automatically.
