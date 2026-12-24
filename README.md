# Türkiye Clinical Trial Landscape

Clinical trials with at least one site in Türkiye, from [ClinicalTrials.gov](https://clinicaltrials.gov/), refreshed every night. The aim is to answer simple questions quickly: how many trials are active in Türkiye, in which phases, therapeutic areas and provinces, and who sponsors them.

**Live:** [Overview](https://ardaguerel.github.io/tr-trial-landscape/) · [Analysis](https://ardaguerel.github.io/tr-trial-landscape/analiz.html) (Turkish and English)

- **Overview** (`index.html`): key figures, a province map and simple charts by phase, status, therapeutic area, sponsor and start year. Switch between commercial and all studies, or pick one therapeutic area. Key figures, provinces, phases, statuses and sponsors open the matching studies in Analysis.
- **Analysis** (`analiz.html`): filters that combine freely, four views of the result (studies, sites, cross table, new and changed), a link that reopens the same query, and export to Excel or CSV.

Everything runs in the browser. There is no server and no tracking.

## Searching in Analysis

One box searches the names of Turkish sites, the other searches titles, conditions, interventions, sponsors, NCT and protocol numbers.

| You type | It finds |
|---|---|
| `city hospital, şehir hastanesi` | either one (a comma means "or") |
| `university oncology` | names with both words, in any order |
| `university -dental` | the first word without the second |
| `"koç"` | whole words only, so not *Kocaeli* |

Turkish letters and capitals make no difference. Site name and province apply to the same site: `university` with Ankara finds university sites in Ankara. An exported Excel file has a sheet with the filters, the data date and the link to the query.

**New and changed** lists studies first posted on ClinicalTrials.gov in the last 7, 30 or 60 days, and what the nightly job noticed since the last snapshots: a changed status in Türkiye, more Turkish sites, Türkiye added to an existing study, or no Turkish site left.

## What the data covers, and what it does not

- **Source:** ClinicalTrials.gov API v2, query `AREA[LocationCountry]Turkey` (about 28,000 studies, December 2026).
- **Only one registry.** Phase 1 studies, bioequivalence studies and some local post-marketing studies are under-represented, because they are often not registered on ClinicalTrials.gov. TİTCK's own portal (KAP) is not included.
- **Site names are partial.** About 44% of industry-sponsored Turkish site records (December 2026) are listed under generic names such as "Research Site" or "[Company] Investigative Site". A keyword search for a hospital cannot find these, so site-level counts are a minimum. Analysis shows how many such records your query cannot see.
- **Status in Türkiye** comes from the Turkish sites' own statuses. A study recruiting elsewhere but withdrawn or closed in Türkiye is not counted as active here. A study that has ended worldwide is not active here either, even if a site status was never updated.
- **Registration is often late**, so the most recent one or two years are provisional in trend charts.

## How the data is processed

`scripts/fetch.mjs` (Node 20, no dependencies) downloads every study page by page with pauses and retries, and converts each record with `src/core/`:

| Step | Detail |
|---|---|
| Turkish sites only | Sites in other countries are dropped. Northern Cyprus sites that the registry lists under Turkey are kept and marked (`p: 99`). |
| No personal data | Contact names, phone numbers and e-mails are never requested from the API. Some investigators register a study with their national ID number, mobile number or e-mail address as the protocol number or site name; these values are removed (`personalRemoved` in `meta.json`). |
| Province | From the city text when it names a province; otherwise the postal code (its first two digits are the plate code); otherwise district names, common misspellings and encoding damage ("Pendik", "Instanbul", "?zmir"). In December 2026, 99.75% of Turkish sites were placed in a province. |
| Therapeutic area | From the MeSH terms ClinicalTrials.gov assigns to each condition and their ancestors (e.g. *Neoplasms* → Oncology). A study can belong to several areas; about 23% of studies have no MeSH term and are "Unclassified". |
| Generic site names | Flagged with a heuristic, so the pages can warn about them. A name that includes a real institution is never flagged, even with a site number attached. |

The job writes five files:

| File | Content |
|---|---|
| `data/studies.json` | all studies |
| `data/industry.json` | industry-sponsored studies only: a small file Analysis opens first |
| `data/summary.json` | pre-computed figures for Overview |
| `data/changes.json` | what changed in the last 60 days, compared with the previously published snapshot |
| `data/meta.json` | date, counts, data-quality figures |

It refuses to publish a snapshot more than 10% smaller than the previous one. It also stops if the previous snapshot cannot be read because of a network problem, so the change log is not lost; the site then keeps the last good data.

### Study record (`data/studies.json`)

| Key | Meaning |
|---|---|
| `id`, `o`, `t`, `a` | NCT number, sponsor's protocol number, brief title, acronym |
| `ty` | Study type: `I` interventional, `O` observational, `E` expanded access |
| `ph` | Phases: `0` early phase 1, `1`–`4`, `NA` |
| `st`, `ts` | Overall status; status in Türkiye |
| `sc`, `sp` | Lead sponsor class (`INDUSTRY`, `OTHER`, …) and name |
| `iv`, `in`, `cn`, `ta` | Intervention types and names, conditions, therapeutic area codes |
| `sd`, `pc`, `fp`, `lu` | Start and primary completion (YYYY-MM); first posted and last update (date) |
| `n`, `ne`, `r` | Enrollment; `ne: 1` if estimated; `r: 1` if results are posted |
| `L` | Turkish sites: `f` facility, `c` city as registered, `p` province plate code (0 unknown, 99 Northern Cyprus), `s` site status, `x: 1` generic name |

## Publishing

1. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. Do this first, otherwise the first run fails at the deploy step.
2. Copy `setup/nightly.yml` to `.github/workflows/nightly.yml`. Committing this file starts the first run.
3. Follow it in the **Actions** tab. The page is online when both jobs, *build* and *deploy*, are green. After that the job runs every night at 04:17 Türkiye time and on every push.

GitHub [switches off scheduled workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) in public repositories after 60 days without repository activity. To prevent this, the job commits one line of main figures to `history/monthly.csv` once a month, which also keeps a small long-term record. Do not upload that file by hand; the job owns it.

If the update stops anyway, both pages show a warning as soon as the data is more than three days old. Then open **Actions → nightly-data** and enable the workflow again. The limit is in `src/settings.js`, together with the number of rows in the overview charts.

The rest of the data is published with the pages but not committed, so the repository history stays small.

## Development

```
node --test                          # unit and regression tests
node scripts/fetch.mjs --out data    # full download (about 3 minutes, ~14 MB)
node scripts/fetch.mjs --limit 500   # quick partial run
python3 -m http.server               # then open http://localhost:8000
```

`src/core/` holds the data rules, the query logic and the change log, without any page code; `src/ui/` holds the two pages. The colours are defined once, at the top of `css/style.css`: teal for places, violet for phases and therapeutic areas, blue and orange for commercial and non-commercial sponsors. No build step and no dependencies.

## Türkçe özet

Türkiye'de en az bir merkezi bulunan klinik araştırmaları ClinicalTrials.gov'dan her gece indirip özetleyen açık kaynaklı bir proje. **Görünüm** sayfası aktif çalışmaları il haritası ve sade grafiklerle (faz, durum, tedavi alanı, destekleyici, başlangıç yılı) gösterir. **Analiz** sayfasında çalışmalar merkez adı, ilaç, hastalık, protokol numarası, faz, durum, destekleyici ve ile göre süzülür; sonuç liste, merkez dökümü veya çapraz tablo olarak görülür, bağlantıyla paylaşılır ve Excel'e aktarılır. "Yeni ve değişen" sekmesi son günlerde kaydedilen çalışmaları ve Türkiye'deki durum veya merkez değişikliklerini listeler. Merkez adlarındaki yazım ve kodlama hataları düzeltilerek her merkez bir ile bağlanır. İletişim kişilerinin adı, telefonu ve e-postası hiç indirilmez. Veriler tek bir kayıt sistemine dayanır: ClinicalTrials.gov'a kaydedilmeyen çalışmalar (özellikle Faz 1, biyoeşdeğerlik ve bazı yerel çalışmalar) eksiktir, merkez adlarının bir bölümü de genel adlarla kayıtlıdır. Bu nedenle sayılar alt sınır olarak okunmalıdır.

## Terms of use

Data from ClinicalTrials.gov, a service of the U.S. National Library of Medicine. The data is processed as described above; each snapshot shows the date it was processed. Listing a study does not mean it has been evaluated by the U.S. Federal Government. This project is not affiliated with or endorsed by NLM, ClinicalTrials.gov, TİTCK or any institution.

## Licence

MIT © 2026 Arda Gürel. Province outlines: [Natural Earth](https://www.naturalearthdata.com/), public domain.

## Author

Arda Gürel, clinical research specialist. [Online CV](https://ardaguerel.github.io/CV/) · [LinkedIn](https://www.linkedin.com/in/ardagurel)
