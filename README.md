# Türkiye Clinical Trial Landscape

Clinical trials with at least one site in Türkiye, from [ClinicalTrials.gov](https://clinicaltrials.gov/), refreshed every night. The aim is to answer simple questions quickly: how many trials are active in Türkiye, in which phases, therapeutic areas and provinces, and who sponsors them.

**Current state:** the data job is complete and `index.html` shows the figures of the latest snapshot. Two pages will be built on the same data:

- **Showcase** (`index.html`): key figures and charts by phase, status, sponsor, therapeutic area and province. *In progress.*
- **Analysis** (`analiz.html`): multi-select filters, keyword search on site names (e.g. a hospital, university or city), cross-tables and CSV/XLSX export. *In progress.*

Everything runs in the browser. There is no server and no tracking.

## What the data covers, and what it does not

- **Source:** ClinicalTrials.gov API v2, query `AREA[LocationCountry]Turkey` (about 28,000 studies, December 2026).
- **Only one registry.** Phase 1 studies, bioequivalence studies and some local post-marketing studies are under-represented, because they are often not registered on ClinicalTrials.gov. TİTCK's own portal (KAP) is not included.
- **Site names are partial.** About 37% of industry-sponsored Turkish sites are listed under generic names such as "Research Site" or "[Company] Investigative Site". A keyword search for a hospital cannot find these, so site-level counts are a minimum.
- **Status in Türkiye** comes from the Turkish sites' own statuses. A study recruiting elsewhere but withdrawn or closed in Türkiye is not counted as active here. A study that has ended worldwide is not active here either, even if a site status was never updated.
- **Registration is often late**, so the most recent one or two years are provisional in trend charts.

## How the data is processed

`scripts/fetch.mjs` (Node 20, no dependencies) downloads every study page by page with pauses and retries, and converts each record with `src/core/`:

| Step | Detail |
|---|---|
| Turkish sites only | Sites in other countries are dropped. Northern Cyprus sites that the registry lists under Turkey are kept and marked (`p: 99`). |
| No personal data | Contact names, phone numbers and e-mails are never requested from the API. |
| Province | From the city text when it names a province; otherwise the postal code (its first two digits are the plate code); otherwise district names, common misspellings and encoding damage ("Pendik", "Instanbul", "?zmir"). In December 2026, 99.75% of Turkish sites were placed in a province. |
| Therapeutic area | From the MeSH terms ClinicalTrials.gov assigns to each condition and their ancestors (e.g. *Neoplasms* → Oncology). A study can belong to several areas; about 23% of studies have no MeSH term and are "Unclassified". |
| Generic site names | Flagged with a heuristic, so the pages can warn about them. |

The job writes three files: `data/studies.json` (all studies), `data/summary.json` (pre-computed figures for the showcase) and `data/meta.json` (date, counts, data-quality figures). It refuses to publish a snapshot more than 10% smaller than the previous one.

### Study record (`data/studies.json`)

| Key | Meaning |
|---|---|
| `id`, `t`, `a` | NCT number, brief title, acronym |
| `ty` | Study type: `I` interventional, `O` observational, `E` expanded access |
| `ph` | Phases: `0` early phase 1, `1`–`4`, `NA` |
| `st`, `ts` | Overall status; status in Türkiye |
| `sc`, `sp` | Lead sponsor class (`INDUSTRY`, `OTHER`, …) and name |
| `iv`, `cn`, `ta` | Intervention types, conditions, therapeutic area codes |
| `sd`, `pc`, `fp`, `lu` | Start, primary completion, first posted (YYYY-MM); last update (date) |
| `n`, `ne`, `r` | Enrollment; `ne: 1` if estimated; `r: 1` if results are posted |
| `L` | Turkish sites: `f` facility, `c` city as registered, `p` province plate code (0 unknown, 99 Northern Cyprus), `s` site status, `g` [lat, lon], `x: 1` generic name |

## Publishing

1. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. Do this first, otherwise the first run fails at the deploy step.
2. Copy `setup/nightly.yml` to `.github/workflows/nightly.yml`. Committing this file starts the first run.
3. Follow it in the **Actions** tab. The page is online when both jobs, *build* and *deploy*, are green. After that the job runs every night at 04:17 Türkiye time and on every push.

GitHub switches off scheduled workflows in public repositories after 60 days without repository activity. If the snapshot date stops moving, open **Actions → nightly-data** and enable the workflow again.

The data is published with the pages but not committed, so the repository history stays small.

## Development

```
node --test                          # unit and regression tests
node scripts/fetch.mjs --out data    # full download (about 3 minutes, ~14 MB)
node scripts/fetch.mjs --limit 500   # quick partial run
```

## Türkçe özet

Türkiye'de en az bir merkezi bulunan klinik araştırmaları ClinicalTrials.gov'dan her gece indirip özetleyen açık kaynaklı bir proje. Çalışmalar faz, durum, destekleyici, tedavi alanı ve il bazında sınıflandırılır; merkez adlarındaki yazım ve kodlama hataları düzeltilerek her merkez bir ile bağlanır. Şu anda `index.html` son verinin özet sayılarını gösterir; grafikli vitrin sayfası ile filtreli analiz sayfası hazırlanmaktadır. İletişim kişilerinin adı, telefonu ve e-postası hiç indirilmez. Veriler tek bir kayıt sistemine dayanır: ClinicalTrials.gov'a kaydedilmeyen çalışmalar (özellikle Faz 1, biyoeşdeğerlik ve bazı yerel çalışmalar) eksiktir, merkez adlarının bir bölümü de genel adlarla kayıtlıdır. Bu nedenle sayılar alt sınır olarak okunmalıdır.

## Terms of use

Data from ClinicalTrials.gov, a service of the U.S. National Library of Medicine. The data is processed as described above; each snapshot shows the date it was processed. Listing a study does not mean it has been evaluated by the U.S. Federal Government. This project is not affiliated with or endorsed by NLM, ClinicalTrials.gov, TİTCK or any institution.

## Licence

MIT © 2026 Arda Gürel

## Author

Arda Gürel, clinical research specialist. [Online CV](https://ardaguerel.github.io/CV/) · [LinkedIn](https://www.linkedin.com/in/ardagurel)
