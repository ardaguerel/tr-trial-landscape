/** Interface texts and labels, Turkish and English. */
import { AREA_BY_CODE } from '../core/areas.js';
import { provinceByCode } from '../core/provinces.js';

const T = {
  tr: {
    site: 'Türkiye Klinik Araştırma Görünümü', navShow: 'Görünüm', navTool: 'Analiz',
    metaShow: 'Türkiye’de merkezi bulunan klinik araştırmaların güncel dağılımı: faz, durum, tedavi alanı, destekleyici ve il.',
    snapshot: 'Veri tarihi: {d}', stale: 'Bu veriler {n} gündür güncellenmedi (veri tarihi {d}). Gece çalışan güncelleme durmuş olabilir; yeni kayıtlar ve durum değişiklikleri eksik olabilir.', loading: 'Veri yükleniyor…', loadError: 'Veri yüklenemedi. Sayfayı yenileyin; sorun sürerse gece çalışan veri işi durmuş olabilir.',
    scope: 'Kapsam', com: 'Ticari', other: 'Ticari olmayan', all: 'Tümü', area: 'Tedavi alanı', allAreas: 'Tüm alanlar',
    kActive: 'Türkiye’de aktif çalışma', kRecruit: 'Hasta alıyor', kSponsor: 'Destekleyici', kProv: 'İl', kWeek: 'Son 7 günde kaydedilen',
    kSponsorSub: 'Aktif çalışması olan', kWeekSub: '{d} tarihinden beri', ofActive: 'Aktif çalışmalar içindeki payı {p}', ofProv: '{n} il içindeki payı {p}',
    cMap: 'İllere göre aktif çalışma', cMapSub: 'En az bir merkezi o ilde bulunan aktif çalışma sayısı', cTopProv: 'En çok çalışma bulunan iller',
    cPhase: 'Faz', cPhaseSub: 'Aktif çalışmalar', cPhaseShort: 'Faz verilen aktif çalışmalar', noPhase: 'Faz belirtilmemiş: {n} çalışma', noPhaseWhy: '(gözlemsel, cihaz, işlem vb.); grafikte gösterilmez.',
    cArea: 'Tedavi alanı', cAreaSub: 'İlk {n} alan; bir çalışma birden fazla alanda sayılabilir', cSponsor: 'En çok aktif çalışması olan destekleyiciler', cSponsorSub: 'Kayıtta geçen adlarıyla',
    cYear: 'Başlangıç yılına göre çalışmalar', cYearSub: 'Aktif ve tamamlanmış tüm çalışmalar', provisional: 'Geçici: son yılların kayıtları gecikmeli tamamlanır', settled: 'Kesinleşmiş yıllar',
    cClass: 'Ticari ve ticari olmayan', cClassSub: 'Aktif çalışmalar, kapsam seçiminden bağımsız',
    studies: 'çalışma', study: 'Çalışma', share: 'Pay', total: 'Toplam', table: 'Tablo', chart: 'Grafik', noData: 'Bu seçimde aktif çalışma yok.', none: 'Yok', mapHint: 'Bir ile tıklayınca çalışmaları analiz sayfasında açılır.', kktcNote: 'Kuzey Kıbrıs merkezleri haritada gösterilmez.',
    covTitle: 'Bu sayılar neyi kapsıyor?',
    coverage: 'Yalnızca ClinicalTrials.gov kayıtları sayılır. Bu sisteme kaydedilmeyen çalışmalar, özellikle Faz 1, biyoeşdeğerlik ve bazı yerel çalışmalar eksiktir; sayıları alt sınır olarak okuyun.',
    source: 'Kaynak: ClinicalTrials.gov (ABD Ulusal Tıp Kütüphanesi). Türkiye dışındaki merkezler ve iletişim bilgileri çıkarılmış, il ve tedavi alanı eklenmiştir. Bu proje hiçbir kurumla bağlantılı değildir.', code: 'Kaynak kod ve yöntem',
    // analysis
    toolTitle: 'Çalışma analizi', metaTool: 'Türkiye’deki klinik araştırmaları merkez adı, tedavi alanı, faz, durum, destekleyici ve ile göre filtreleyin; tabloyu Excel’e aktarın.',
    siteKw: 'Merkez adı', sitePh: 'ör. şehir hastanesi, city hospital', textKw: 'Çalışma, ilaç, hastalık, protokol no', textPh: 'ör. meme kanseri, breast cancer',
    help: 'Arama nasıl çalışır?',
    helpItems: ['Virgül “veya” demektir: <code>şehir hastanesi, city hospital</code>', 'Yan yana yazılan kelimelerin hepsi aranır: <code>üniversite onkoloji</code>', 'Eksi işareti hariç tutar: <code>üniversite -diş</code>', 'Tırnak tam kelime arar: <code>"koç"</code> yazınca Kocaeli gelmez', 'Türkçe karakter ve büyük-küçük harf fark etmez. Kayıtların çoğu İngilizcedir; iki dilde de arayın.'],
    phase: 'Faz', status: 'Türkiye’deki durum', type: 'Çalışma türü', iv: 'Müdahale', prov: 'İl', sponsor: 'Destekleyici', more: 'Yıl ve hasta sayısı', year: 'Başlangıç yılı',
    startYear: 'Başlangıç yılı', enroll: 'Hedef hasta sayısı', min: 'en az', max: 'en çok', search: 'Listede ara', clear: 'Temizle', clearAll: 'Tüm filtreleri temizle', activeAll: 'Tüm aktifleri seç', activeChip: 'Türkiye’de aktif', remove: 'Kaldır', noMatch: 'Eşleşen seçenek yok',
    shown: '{n} seçenek daha var; aramayla daraltın.',
    tabList: 'Çalışmalar', tabSites: 'Merkezler', tabCross: 'Çapraz tablo', tabNew: 'Yeni ve değişen',
    sumStudies: 'çalışma', sumRecruit: 'hasta alıyor', sumSites: 'merkez kaydı', sumSponsors: 'destekleyici', sumProv: 'il',
    copy: 'Bağlantıyı kopyala', copied: 'Kopyalandı', csv: 'CSV', xlsx: 'Excel', exporting: 'Hazırlanıyor…', columns: 'Sütunlar',
    genericNote: 'Genel adla kaydedilmiş merkezler (“Investigational Site” gibi) merkez adı aramasıyla bulunamaz. Diğer filtrelere uyan {n} merkez kaydı böyledir; sonuç alt sınırdır.',
    colStudy: 'Çalışma', colSites: 'Türk merkez', nSites: '{n} Türk merkez', colProv: 'İller', colStart: 'Başlangıç', colPc: 'Birincil tamamlanma', colN: 'Hedef hasta', colFp: 'İlk kayıt', colLu: 'Son güncelleme', colCond: 'Hastalık', colIv: 'Müdahale', colType: 'Tür', colOrg: 'Protokol no', colNct: 'NCT no', colTitle: 'Başlık', colAcr: 'Kısa ad', colOverall: 'Genel durum', colSite: 'Merkez', colCity: 'Şehir (kayıtta)', colSiteStatus: 'Merkez durumu', colGeneric: 'Genel ad',
    of: '{a} / {b}', prev: 'Önceki', next: 'Sonraki', page: '{a}–{b} / {n}', empty: 'Bu filtrelere uyan çalışma yok. Bir filtreyi kaldırın ya da kelimeyi kısaltın.',
    details: 'Ayrıntı', sitesIn: 'Türk merkezler', matched: 'filtreye uyan', openCt: 'ClinicalTrials.gov’da aç', estimated: 'tahmini', results: 'Sonuçları yayımlanmış',
    rowDim: 'Satır', colDim: 'Sütun', swap: 'Yer değiştir', crossNote: 'Hücreler çalışma sayısıdır. Birden fazla alan veya ilde yer alan çalışma her birinde bir kez sayılır; bu yüzden toplamlar {n} çalışmayı aşabilir.', cut: 'İlk {r} satır ve {c} sütun gösteriliyor; dışa aktarılan dosyada tamamı var.',
    siteNote: 'Aynı kurum farklı adlarla kayıtlı olabilir; satırlar kayıttaki ada göredir.', siteGeneric: 'Genel adla kayıtlı {n} merkez kaydı listede yok.', byProv: 'Eşleşen merkez kayıtlarının illere dağılımı', colStudies: 'Çalışma', colActive: 'Aktif', colRec: 'Hasta alıyor',
    period: 'Dönem', days: 'Son {n} gün', kNew: 'Yeni kayıt', kTr: 'Türkiye eklendi', kStatus: 'Durum değişti', kSites: 'Merkez arttı', kGone: 'Türk merkez kalmadı', colDate: 'Tarih', colChange: 'Değişiklik', newEmpty: 'Bu dönemde filtrelere uyan yeni veya değişen çalışma yok.',
    logNote: 'Yeni kayıtlar ClinicalTrials.gov yayım tarihine göredir. Durum ve merkez değişiklikleri {d} tarihinden beri izleniyor.', logNone: 'Yeni kayıtlar ClinicalTrials.gov yayım tarihine göredir. Durum ve merkez değişiklikleri bir sonraki veri güncellemesinden itibaren izlenecek.',
    sheetQuery: 'Sorgu', qDate: 'Veri tarihi', qSource: 'Kaynak', qLink: 'Bağlantı', qNote: 'Not', qFilters: 'Filtreler', noFilter: 'Filtre yok', yes: 'Evet'
  },
  en: {
    site: 'Türkiye Clinical Trial Landscape', navShow: 'Overview', navTool: 'Analysis',
    metaShow: 'Clinical trials with sites in Türkiye today: phase, status, therapeutic area, sponsor and province.',
    snapshot: 'Data as of {d}', stale: 'This data has not been updated for {n} days (data as of {d}). The nightly update may have stopped, so new studies and status changes may be missing.', loading: 'Loading data…', loadError: 'The data could not be loaded. Reload the page; if it keeps failing, the nightly data job may have stopped.',
    scope: 'Scope', com: 'Commercial', other: 'Non-commercial', all: 'All', area: 'Therapeutic area', allAreas: 'All areas',
    kActive: 'Active studies in Türkiye', kRecruit: 'Recruiting', kSponsor: 'Sponsors', kProv: 'Provinces', kWeek: 'Registered in the last 7 days',
    kSponsorSub: 'With an active study', kWeekSub: 'Since {d}', ofActive: '{p} of active studies', ofProv: '{p} of {n} provinces',
    cMap: 'Active studies by province', cMapSub: 'Active studies with at least one site in the province', cTopProv: 'Provinces with the most studies',
    cPhase: 'Phase', cPhaseSub: 'Active studies', cPhaseShort: 'Active studies with a phase', noPhase: 'No phase given: {n}', noPhaseWhy: '(observational, device, procedure and similar); not in the chart.',
    cArea: 'Therapeutic area', cAreaSub: 'Top {n} areas; a study can count in several', cSponsor: 'Sponsors with the most active studies', cSponsorSub: 'Names as registered',
    cYear: 'Studies by start year', cYearSub: 'All studies, active and completed', provisional: 'Provisional: recent years fill up as late registrations arrive', settled: 'Settled years',
    cClass: 'Commercial and non-commercial', cClassSub: 'Active studies, whatever scope is selected',
    studies: 'studies', study: 'Study', share: 'Share', total: 'Total', table: 'Table', chart: 'Chart', noData: 'No active studies in this selection.', none: 'None', mapHint: 'Click a province to open its studies in Analysis.', kktcNote: 'Northern Cyprus sites are not shown on the map.',
    covTitle: 'What do these numbers cover?',
    coverage: 'Only studies registered on ClinicalTrials.gov are counted. Studies that are not registered there are missing, mainly Phase 1, bioequivalence and some local studies. Read the numbers as a minimum.',
    source: 'Source: ClinicalTrials.gov (U.S. National Library of Medicine). Sites outside Türkiye and contact details were removed; provinces and therapeutic areas were added. This project is not affiliated with any institution.', code: 'Source code and method',
    toolTitle: 'Study analysis', metaTool: 'Filter clinical trials in Türkiye by site name, therapeutic area, phase, status, sponsor and province, and export the table to Excel.',
    siteKw: 'Site name', sitePh: 'e.g. city hospital, şehir hastanesi', textKw: 'Study, drug, condition, protocol no.', textPh: 'e.g. breast cancer, melanoma',
    help: 'How does the search work?',
    helpItems: ['A comma means “or”: <code>city hospital, şehir hastanesi</code>', 'Words side by side must all occur: <code>university oncology</code>', 'A minus sign excludes: <code>university -dental</code>', 'Quotes match whole words: <code>"koç"</code> does not find Kocaeli', 'Turkish letters and capitals make no difference. Site names are in English or Turkish; try both.'],
    phase: 'Phase', status: 'Status in Türkiye', type: 'Study type', iv: 'Intervention', prov: 'Province', sponsor: 'Sponsor', more: 'Year and enrolment', year: 'Start year',
    startYear: 'Start year', enroll: 'Target enrolment', min: 'min', max: 'max', search: 'Search the list', clear: 'Clear', clearAll: 'Clear all filters', activeAll: 'Select all active', activeChip: 'Active in Türkiye', remove: 'Remove', noMatch: 'No matching option',
    shown: '{n} more options; search to narrow the list.',
    tabList: 'Studies', tabSites: 'Sites', tabCross: 'Cross table', tabNew: 'New and changed',
    sumStudies: 'studies', sumRecruit: 'recruiting', sumSites: 'site records', sumSponsors: 'sponsors', sumProv: 'provinces',
    copy: 'Copy link', copied: 'Copied', csv: 'CSV', xlsx: 'Excel', exporting: 'Preparing…', columns: 'Columns',
    genericNote: 'Sites registered under a generic name (such as “Investigational Site”) cannot be found by site name. {n} site records that match your other filters are like this, so the result is a minimum.',
    colStudy: 'Study', colSites: 'Turkish sites', nSites: '{n} Turkish site(s)', colProv: 'Provinces', colStart: 'Start', colPc: 'Primary completion', colN: 'Target enrolment', colFp: 'First posted', colLu: 'Last update', colCond: 'Condition', colIv: 'Intervention', colType: 'Type', colOrg: 'Protocol no.', colNct: 'NCT no.', colTitle: 'Title', colAcr: 'Acronym', colOverall: 'Overall status', colSite: 'Site', colCity: 'City (as registered)', colSiteStatus: 'Site status', colGeneric: 'Generic name',
    of: '{a} / {b}', prev: 'Previous', next: 'Next', page: '{a}–{b} of {n}', empty: 'No studies match these filters. Remove a filter or shorten the keyword.',
    details: 'Details', sitesIn: 'Turkish sites', matched: 'matching the filter', openCt: 'Open on ClinicalTrials.gov', estimated: 'estimated', results: 'Results posted',
    rowDim: 'Rows', colDim: 'Columns', swap: 'Swap', crossNote: 'Cells are numbers of studies. A study in several areas or provinces counts once in each, so totals can exceed {n} studies.', cut: 'Showing the first {r} rows and {c} columns; the exported file has all of them.',
    siteNote: 'One institution may be registered under several names; rows follow the registered name.', siteGeneric: '{n} site records with a generic name are not listed.', byProv: 'Matching site records by province', colStudies: 'Studies', colActive: 'Active', colRec: 'Recruiting',
    period: 'Period', days: 'Last {n} days', kNew: 'Newly registered', kTr: 'Türkiye added', kStatus: 'Status changed', kSites: 'More sites', kGone: 'No Turkish site left', colDate: 'Date', colChange: 'Change', newEmpty: 'No new or changed studies match the filters in this period.',
    logNote: 'New studies follow the ClinicalTrials.gov posting date. Status and site changes are tracked since {d}.', logNone: 'New studies follow the ClinicalTrials.gov posting date. Status and site changes will be tracked from the next data update.',
    sheetQuery: 'Query', qDate: 'Data as of', qSource: 'Source', qLink: 'Link', qNote: 'Note', qFilters: 'Filters', noFilter: 'No filter', yes: 'Yes'
  }
};

const STATUS = {
  RECRUITING: ['Hasta alıyor', 'Recruiting'], NOT_YET_RECRUITING: ['Henüz başlamadı', 'Not yet recruiting'],
  ENROLLING_BY_INVITATION: ['Davetle alım', 'By invitation'], ACTIVE_NOT_RECRUITING: ['Sürüyor, alım kapalı', 'Active, not recruiting'],
  SUSPENDED: ['Askıda', 'Suspended'], COMPLETED: ['Tamamlandı', 'Completed'], TERMINATED: ['Erken sonlandırıldı', 'Terminated'],
  WITHDRAWN: ['Geri çekildi', 'Withdrawn'], UNKNOWN: ['Bilinmiyor', 'Unknown'], AVAILABLE: ['Erişime açık', 'Available'],
  NO_LONGER_AVAILABLE: ['Erişime kapandı', 'No longer available'], TEMPORARILY_NOT_AVAILABLE: ['Geçici olarak kapalı', 'Temporarily not available'],
  APPROVED_FOR_MARKETING: ['Ruhsatlandı', 'Approved for marketing']
};
const TYPE = { I: ['Girişimsel', 'Interventional'], O: ['Gözlemsel', 'Observational'], E: ['Genişletilmiş erişim', 'Expanded access'] };
const IV = {
  DRUG: ['İlaç', 'Drug'], BIOLOGICAL: ['Biyolojik', 'Biological'], DEVICE: ['Cihaz', 'Device'], PROCEDURE: ['İşlem', 'Procedure'], RADIATION: ['Radyasyon', 'Radiation'],
  BEHAVIORAL: ['Davranışsal', 'Behavioural'], DIETARY_SUPPLEMENT: ['Gıda takviyesi', 'Dietary supplement'], GENETIC: ['Genetik', 'Genetic'],
  COMBINATION_PRODUCT: ['Kombinasyon ürünü', 'Combination product'], DIAGNOSTIC_TEST: ['Tanı testi', 'Diagnostic test'], OTHER: ['Diğer', 'Other']
};

let lang = 'tr';
try { lang = localStorage.getItem('ttl.lang') || (/^tr/i.test(navigator.language) ? 'tr' : 'en'); } catch { /* storage blocked */ }
const fromUrl = new URLSearchParams(location.search).get('dil');
if (fromUrl === 'tr' || fromUrl === 'en') lang = fromUrl;

export const getLang = () => lang;
export function setLang(l) {
  lang = l;
  try { localStorage.setItem('ttl.lang', l); } catch { /* storage blocked */ }
}
export function t(key, vars) {
  const s = T[lang][key] ?? T.en[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s;
}
const pick = (pair, fallback) => (pair ? pair[lang === 'tr' ? 0 : 1] : fallback);
const NF = { tr: new Intl.NumberFormat('tr-TR'), en: new Intl.NumberFormat('en-US') };
export const num = (n) => NF[lang].format(n);
export const pct = (a, b) => (b ? (lang === 'tr' ? `%${num(Math.round((100 * a) / b))}` : `${Math.round((100 * a) / b)}%`) : '–');
const MONTHS = { tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
/** '2026-12-22' → '22 Ara 2026'; '2026-12' → 'Ara 2026' */
export function date(iso) {
  if (!iso) return '–';
  const [y, m, d] = iso.split('-');
  return [d && +d, m && MONTHS[lang][m - 1], y].filter(Boolean).join(' ');
}

/** Display name of a value in one of the dimensions of core/query.js. */
export function label(dim, v) {
  switch (dim) {
    case 'area': return AREA_BY_CODE[v]?.[lang] || v;
    case 'phase': return v === 'NA' ? (lang === 'tr' ? 'Faz belirtilmemiş' : 'No phase given') : `${lang === 'tr' ? 'Faz' : 'Phase'} ${v}`;
    case 'status': return pick(STATUS[v], v);
    case 'type': return pick(TYPE[v], v);
    case 'iv': return pick(IV[v], v);
    case 'prov': return +v === 0 ? (lang === 'tr' ? 'İli belirsiz' : 'Province unknown') : +v === 99 ? (lang === 'tr' ? 'Kuzey Kıbrıs' : 'Northern Cyprus') : provinceByCode(+v)?.name || String(v);
    case 'year': return v || (lang === 'tr' ? 'Tarih yok' : 'No date');
    default: return String(v);
  }
}

/** Fills every element that carries data-t (text), data-ph (placeholder) or data-aria (label). */
export function translatePage(root = document) {
  document.documentElement.lang = lang;
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of root.querySelectorAll('[data-ph]')) el.placeholder = t(el.dataset.ph);
  for (const el of root.querySelectorAll('[data-aria]')) el.setAttribute('aria-label', t(el.dataset.aria));
}
