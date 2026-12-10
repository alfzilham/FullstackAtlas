import React, { useEffect, useMemo, useState } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import Fuse from "fuse.js";
import { version as appVersion } from "../package.json";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bookmark,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CircleHelp,
  Code2,
  Columns3,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Filter,
  GitCompareArrows,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AtlasSelect } from "./components/AtlasSelect";
import data from "./data/research.json";
import { parseStored } from "./lib/storage";
import { stackMarkdown, validStackIds } from "./lib/stack";
import type { Research, SourceReport } from "./lib/researchSchema";
const TechnologyDistribution = React.lazy(() =>
  import("./components/TechnologyDistribution").then((module) => ({
    default: module.TechnologyDistribution,
  })),
);
import "./style.css";

// The generated dataset is checked against the Zod schema before the static build.
const research = data as Research;
const technologies = research.technologies;
const cases = research.cases;
const benchmarks = research.benchmarks;
const compatibility = research.compatibility;
const costs = research.costs;
const costItems = research.costBreakdown;
const technologySearch = new Fuse(technologies, {
  keys: ["name", "id", "evidence"],
  threshold: 0.36,
  ignoreLocation: true,
});
function findTechnologies(query: string) {
  const exact = technologies.filter((item) =>
    `${item.name} ${item.id} ${item.evidence}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return exact.length
    ? exact
    : technologySearch.search(query).map((result) => result.item);
}
const caseSearch = new Fuse(cases, {
  keys: ["title", "id", "problem"],
  threshold: 0.38,
  ignoreLocation: true,
});
const benchmarkSearch = new Fuse(benchmarks, {
  keys: ["id", "evidence"],
  threshold: 0.36,
  ignoreLocation: true,
});
const brand = `${import.meta.env.BASE_URL}branding/logo-mark.webp`;
const sections: { label: string; items: [string, string, LucideIcon][] }[] = [
  {
    label: "RUANG KERJA",
    items: [
      ["/", "Ringkasan", LayoutDashboard],
      ["/teknologi", "Ensiklopedia", Boxes],
      ["/perbandingan", "Bandingkan teknologi", GitCompareArrows],
    ],
  },
  {
    label: "RISET & ANALISIS",
    items: [
      ["/benchmark", "Benchmark", Activity],
      ["/kompatibilitas", "Kompatibilitas", Network],
      ["/biaya", "Biaya infrastruktur", CircleDollarSign],
      ["/arsitektur", "Arsitektur", Layers3],
      ["/kasus", "Matriks masalah–solusi", Columns3],
      ["/referensi", "Referensi riset", BookOpen],
    ],
  },
  {
    label: "PILIHAN TEKNOLOGI",
    items: [
      ["/finder", "Pencari stack", Compass],
      ["/builder", "Penyusun stack", Layers3],
      ["/banding-stack", "Bandingkan stack", GitCompareArrows],
      ["/tersimpan", "Tersimpan", Bookmark],
    ],
  },
  {
    label: "PENGETAHUAN",
    items: [
      ["/roadmap", "Peta jalan belajar", GraduationCap],
      ["/metodologi", "Metodologi", CircleHelp],
    ],
  },
];

function useStored<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return parseStored(key, localStorage.getItem(key), initial);
    } catch {
      return initial;
    }
  });
  const update = (next: T) => {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Private browsing can disable persistence. */
    }
  };
  return [value, update];
}
function useDialogFocus(
  open: boolean,
  ref: React.RefObject<HTMLDivElement | null>,
  onClose: () => void,
) {
  useEffect(() => {
    if (!open || !ref.current) return;
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () =>
      [
        ...dialog.querySelectorAll<HTMLElement>(
          "button, input, select, textarea, a[href], [tabindex]:not([tabindex='-1'])",
        ),
      ].filter(
        (element) =>
          !element.hasAttribute("disabled") &&
          element.getClientRects().length > 0,
      );
    (focusable()[0] || dialog).focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener("keydown", onKeyDown);
    return () => {
      dialog.removeEventListener("keydown", onKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, ref, onClose]);
}
function download(name: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
function splitEvidence(text: string) {
  return text
    .replace(/(?<=\d)(?=[A-Z])/g, " ")
    .replace(/(?<=\))(?=\d)/g, " ")
    .replace(/(?<=\))(?=[A-Z])/g, " ");
}
function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={`card ${className}`}>{children}</section>;
}
function PageHead({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="empty">
      <CircleHelp size={28} />
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}
function SourceDisclosure({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const contentId = React.useId();
  return (
    <div className="source-disclosure">
      <button
        className="source-disclosure-trigger"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen(!open)}
      >
        Baca solusi dari laporan
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && <p id={contentId}>{text}</p>}
    </div>
  );
}

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useStored("atlas-sidebar", false);
  const [dark, setDark] = useStored(
    "atlas-dark",
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [search, setSearch] = useState("");
  const [palette, setPalette] = useState(false);
  const paletteRef = React.useRef<HTMLDivElement>(null);
  const closePalette = React.useCallback(() => setPalette(false), []);
  useDialogFocus(palette, paletteRef, closePalette);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const fn = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(true);
      }
      if (event.key === "Escape") {
        setPalette(false);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const allLinks = sections.flatMap((group) => group.items);
  const current =
    allLinks.find((item) => item[0] === location.pathname)?.[1] ||
    (location.pathname.startsWith("/teknologi/")
      ? "Detail teknologi"
      : "FullstackAtlas");
  return (
    <div className={`app ${collapsed ? "collapsed" : ""}`}>
      <aside className={`sidebar ${mobile ? "open" : ""}`}>
        <div className="brand">
          <img src={brand} alt="" />
          <span>
            Fullstack<span className="brand-accent">Atlas</span>
          </span>
          <button
            className="mobile-close icon-btn"
            aria-label="Tutup navigasi"
            onClick={() => setMobile(false)}
          >
            <X size={18} />
          </button>
        </div>
        <nav aria-label="Navigasi utama">
          {sections.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map(([path, label, Icon]) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === "/"}
                  onClick={() => setMobile(false)}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "active" : ""}`
                  }
                  title={label}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="dataset-note">
            <div className="status-dot" /> DATASET RISET{" "}
            <strong>10 DES 2026</strong>
            <small>21 profil terstruktur · 28 kasus</small>
          </div>
          <button
            className="collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          >
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
            <span>{collapsed ? "" : "Ciutkan menu"}</span>
          </button>
        </div>
      </aside>
      {mobile && (
        <button
          className="scrim"
          aria-label="Tutup navigasi"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="main-area">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            aria-label="Buka navigasi"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <div className="crumb">
            FullstackAtlas <ChevronRight size={14} /> <strong>{current}</strong>
          </div>
          <div className="top-actions">
            <button
              className="search-trigger"
              aria-label="Buka pencarian global"
              onClick={() => setPalette(true)}
            >
              <Search size={17} />
              <span>Cari teknologi, kasus, benchmark...</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="icon-btn theme-btn"
              aria-label={dark ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <div className="edition">
              EDISI
              <br />
              <b>DES '26</b>
            </div>
          </div>
        </header>
        <main className="workspace">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/teknologi" element={<Encyclopedia />} />
            <Route path="/teknologi/:id" element={<TechnologyDetail />} />
            <Route path="/perbandingan" element={<Comparison />} />
            <Route path="/benchmark" element={<Benchmarks />} />
            <Route path="/kompatibilitas" element={<CompatibilityPage />} />
            <Route path="/biaya" element={<CostsPage />} />
            <Route path="/arsitektur" element={<ArchitecturePage />} />
            <Route path="/kasus" element={<Cases />} />
            <Route path="/referensi" element={<References />} />
            <Route path="/finder" element={<Finder />} />
            <Route path="/builder" element={<Builder />} />
            <Route path="/banding-stack" element={<StackComparison />} />
            <Route path="/tersimpan" element={<Saved />} />
            <Route path="/roadmap" element={<Roadmap />} />
            <Route path="/metodologi" element={<Methodology />} />
            <Route
              path="*"
              element={
                <Empty
                  title="Halaman tidak ditemukan"
                  detail="Gunakan menu untuk kembali ke ruang kerja."
                />
              }
            />
          </Routes>
        </main>
      </div>
      {palette && (
        <div className="palette-backdrop" onClick={() => setPalette(false)}>
          <div
            className="palette"
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian global"
            tabIndex={-1}
            ref={paletteRef}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="palette-search">
              <Search size={20} />
              <input
                placeholder="Cari teknologi atau halaman..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button onClick={() => setPalette(false)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>
            <div className="palette-results">
              {allLinks
                .filter((item) =>
                  item[1].toLowerCase().includes(search.toLowerCase()),
                )
                .slice(0, 5)
                .map(([path, label, Icon]) => (
                  <button
                    key={path}
                    onClick={() => {
                      navigate(path);
                      setPalette(false);
                      setSearch("");
                    }}
                  >
                    <Icon size={17} />
                    {label}
                    <ArrowRight size={15} />
                  </button>
                ))}
              {(search.trim() ? findTechnologies(search) : technologies)
                .slice(0, 7)
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      navigate(`/teknologi/${t.id}`);
                      setPalette(false);
                      setSearch("");
                    }}
                  >
                    <Code2 size={17} />
                    {t.name}
                    <small>{t.id}</small>
                    <ArrowRight size={15} />
                  </button>
                ))}
              {search.trim() &&
                caseSearch
                  .search(search)
                  .map((result) => result.item)
                  .slice(0, 4)
                  .map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        navigate(`/kasus?case=${c.id}`);
                        setPalette(false);
                        setSearch("");
                      }}
                    >
                      <Compass size={17} />
                      {c.title}
                      <small>{c.id}</small>
                      <ArrowRight size={15} />
                    </button>
                  ))}
              {search.trim() &&
                benchmarkSearch
                  .search(search)
                  .map((result) => result.item)
                  .slice(0, 3)
                  .map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        navigate(`/benchmark?q=${b.id}`);
                        setPalette(false);
                        setSearch("");
                      }}
                    >
                      <Activity size={17} />
                      {b.id}
                      <small>Benchmark</small>
                      <ArrowRight size={15} />
                    </button>
                  ))}
            </div>
            <div className="palette-hint">
              Tekan Esc untuk menutup · Ctrl/Cmd + K untuk membuka
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Overview() {
  const counts = [
    {
      label: "Profil teknologi",
      value: technologies.length,
      icon: Boxes,
      path: "/teknologi",
    },
    {
      label: "Kategori terstruktur",
      value: new Set(technologies.map((t) => t.category)).size,
      icon: Layers3,
      path: "/teknologi",
    },
    {
      label: "Kelompok benchmark",
      value: benchmarks.length,
      icon: Activity,
      path: "/benchmark",
    },
    {
      label: "Skenario proyek",
      value: cases.length,
      icon: Compass,
      path: "/kasus",
    },
  ];
  const categories = [...new Set(technologies.map((t) => t.category))].map(
    (category) => ({
      category,
      count: technologies.filter((t) => t.category === category).length,
    }),
  );
  return (
    <>
      <PageHead
        eyebrow="PUSAT ANALISIS / EDISI DESEMBER 2026"
        title="Peta teknologi fullstack"
        description="Jelajahi bukti, bandingkan pilihan, dan temukan stack untuk kebutuhan proyek."
        action={
          <Link className="primary-btn" to="/finder">
            <Sparkles size={16} /> Cari stack <ArrowRight size={16} />
          </Link>
        }
      />
      <div className="source-banner">
        <ShieldCheck size={18} />
        <span>
          Angka di halaman ini dihitung dari baris terstruktur yang berhasil
          diekstrak dari laporan sumber.{" "}
          <Link to="/metodologi">
            Lihat batasan data <ArrowRight size={14} />
          </Link>
        </span>
      </div>
      <div className="kpi-grid">
        {counts.map((c, i) => (
          <Link
            to={c.path}
            className={`kpi ${i === 0 ? "featured" : ""}`}
            key={c.label}
          >
            <div className="kpi-icon">
              <c.icon size={19} />
            </div>
            <span>{c.label}</span>
            <strong>{c.value}</strong>
            <small>
              {i === 0
                ? "Baris dengan ID dan nama eksplisit"
                : i === 1
                  ? "Bahasa & frontend"
                  : i === 2
                    ? "Grup uji, kondisi berbeda"
                    : "CASE-001 sampai CASE-028"}
            </small>
            <ArrowRight className="kpi-arrow" size={16} />
          </Link>
        ))}
      </div>
      <div className="overview-grid">
        <Card className="distribution">
          <div className="card-head">
            <div>
              <span className="section-kicker">CAKUPAN RISET TERSTRUKTUR</span>
              <h2>Distribusi teknologi</h2>
              <p>Jumlah profil per kategori yang dapat dibandingkan</p>
            </div>
            <Link to="/teknologi" className="text-link">
              Jelajahi semua <ArrowRight size={15} />
            </Link>
          </div>
          <React.Suspense
            fallback={
              <div
                className="distribution-chart"
                role="status"
                aria-label="Memuat grafik distribusi"
              />
            }
          >
            <TechnologyDistribution rows={categories} />
          </React.Suspense>
          <div className="chart-foot">
            Total <strong>{technologies.length} profil</strong> · Riset lain
            tersedia di referensi lengkap
          </div>
        </Card>
        <Card className="decision-card">
          <div className="card-head">
            <div>
              <span className="section-kicker">ALUR KEPUTUSAN</span>
              <h2>Mulai dari masalahnya</h2>
              <p>28 skenario dalam matriks penelitian</p>
            </div>
            <Compass size={21} />
          </div>
          <div className="case-list">
            {cases.slice(0, 4).map((c, i) => (
              <Link to={`/kasus?case=${c.id}`} key={c.id}>
                <span className="case-number">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <b>{c.title}</b>
                  <small>
                    {c.id} · {c.stackId}
                  </small>
                </span>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
          <Link to="/kasus" className="card-bottom-link">
            Lihat semua skenario <ArrowRight size={16} />
          </Link>
        </Card>
      </div>
      <div className="bottom-grid">
        <Card>
          <div className="card-head">
            <div>
              <span className="section-kicker">BENCHMARK</span>
              <h2>Baca kondisi uji dahulu</h2>
            </div>
            <Activity size={20} />
          </div>
          <p className="muted">
            Tujuh kelompok benchmark memiliki metode dan lingkungan yang
            berbeda. Nilainya tidak digabung menjadi peringkat universal.
          </p>
          <Link className="outline-btn" to="/benchmark">
            Buka benchmark <ArrowRight size={15} />
          </Link>
        </Card>
        <Card>
          <div className="card-head">
            <div>
              <span className="section-kicker">SUMBER PRIMER</span>
              <h2>Laporan penelitian utuh</h2>
            </div>
            <FileText size={20} />
          </div>
          <p className="muted">
            Pernyataan yang belum dapat dipecah menjadi field terstruktur tetap
            disimpan dalam bentuk aslinya.
          </p>
          <Link className="outline-btn" to="/referensi">
            Baca referensi <ArrowRight size={15} />
          </Link>
        </Card>
      </div>
    </>
  );
}

function Encyclopedia() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [bookmarks, setBookmarks] = useStored<string[]>("atlas-bookmarks", []);
  const deferredQuery = React.useDeferredValue(query);
  const filtered = useMemo(
    () =>
      (deferredQuery.trim()
        ? findTechnologies(deferredQuery)
        : technologies
      ).filter((t) => category === "Semua" || t.category === category),
    [deferredQuery, category],
  );
  const toggle = (id: string) =>
    setBookmarks(
      bookmarks.includes(id)
        ? bookmarks.filter((x) => x !== id)
        : [...bookmarks, id],
    );
  return (
    <>
      <PageHead
        eyebrow="ENSIKLOPEDIA / PROFIL TERSTRUKTUR"
        title="Jelajahi teknologi"
        description="21 profil dengan identitas sumber eksplisit. Lihat catatan riset asli untuk detail dan keterbatasannya."
      />
      <div className="toolbar">
        <label className="field-search">
          <Search size={18} />
          <input
            placeholder="Cari nama atau isi riset..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="select-wrap">
          <Filter size={17} />
          <AtlasSelect
            ariaLabel="Filter kategori teknologi"
            value={category}
            onValueChange={setCategory}
            placeholder="Semua"
            className="filter-select"
            options={[
              { value: "Semua", label: "Semua" },
              ...[...new Set(technologies.map((t) => t.category))].map((c) => ({
                value: c,
                label: c,
              })),
            ]}
          />
        </div>
        <div className="segmented">
          <button
            className={view === "grid" ? "selected" : ""}
            onClick={() => setView("grid")}
          >
            Kartu
          </button>
          <button
            className={view === "table" ? "selected" : ""}
            onClick={() => setView("table")}
          >
            Tabel
          </button>
        </div>
      </div>
      <div className="results-line">
        Menampilkan <strong>{filtered.length}</strong> dari{" "}
        {technologies.length} profil
      </div>
      {filtered.length ? (
        view === "grid" ? (
          <div className="tech-grid">
            {filtered.map((t) => (
              <Card key={t.id} className="tech-card">
                <div className="tech-card-top">
                  <div className="tech-symbol">
                    {t.name.slice(0, 2).toUpperCase()}
                  </div>
                  <button
                    className={`bookmark-btn ${bookmarks.includes(t.id) ? "saved" : ""}`}
                    aria-label={
                      bookmarks.includes(t.id)
                        ? `Hapus ${t.name} dari bookmark`
                        : `Simpan ${t.name}`
                    }
                    onClick={() => toggle(t.id)}
                  >
                    <Bookmark
                      size={18}
                      fill={bookmarks.includes(t.id) ? "currentColor" : "none"}
                    />
                  </button>
                </div>
                <div className="tech-category">
                  {t.category} · {t.id}
                </div>
                <h3>{t.name}</h3>
                <p>
                  {splitEvidence(t.evidence).slice(0, 175)}
                  {t.evidence.length > 175 ? "…" : ""}
                </p>
                <Link to={`/teknologi/${t.id}`}>
                  Baca profil <ArrowRight size={15} />
                </Link>
              </Card>
            ))}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Teknologi</th>
                  <th>Kategori</th>
                  <th>ID sumber</th>
                  <th>Catatan riset</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link to={`/teknologi/${t.id}`}>
                        <b>{t.name}</b>
                      </Link>
                    </td>
                    <td>{t.category}</td>
                    <td>
                      <code>{t.id}</code>
                    </td>
                    <td>{splitEvidence(t.evidence).slice(0, 120)}…</td>
                    <td>
                      <button
                        className="bookmark-btn"
                        onClick={() => toggle(t.id)}
                        aria-label={`Bookmark ${t.name}`}
                      >
                        <Bookmark
                          size={17}
                          fill={
                            bookmarks.includes(t.id) ? "currentColor" : "none"
                          }
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <Empty
          title="Tidak ada hasil"
          detail="Coba kata kunci atau kategori lain."
        />
      )}
    </>
  );
}

function TechnologyDetail() {
  const { id } = useParams();
  const t = technologies.find((x) => x.id === id);
  const [bookmarks, setBookmarks] = useStored<string[]>("atlas-bookmarks", []);
  useEffect(() => {
    if (!t) return;
    try {
      const previous = parseStored<string[]>(
        "atlas-recent",
        localStorage.getItem("atlas-recent"),
        [],
      );
      localStorage.setItem(
        "atlas-recent",
        JSON.stringify(
          [t.id, ...previous.filter((item) => item !== t.id)].slice(0, 10),
        ),
      );
    } catch {
      /* Reading history is optional when storage is unavailable. */
    }
  }, [t]);
  if (!t)
    return (
      <Empty
        title="Profil tidak ditemukan"
        detail="ID teknologi ini tidak tersedia dalam data terstruktur."
      />
    );
  return (
    <>
      <PageHead
        eyebrow={`ENSIKLOPEDIA / ${t.id}`}
        title={t.name}
        description={t.category}
        action={
          <button
            className="outline-btn"
            onClick={() =>
              setBookmarks(
                bookmarks.includes(t.id)
                  ? bookmarks.filter((x) => x !== t.id)
                  : [...bookmarks, t.id],
              )
            }
          >
            <Bookmark
              size={16}
              fill={bookmarks.includes(t.id) ? "currentColor" : "none"}
            />
            {bookmarks.includes(t.id) ? "Tersimpan" : "Simpan"}
          </button>
        }
      />
      <div className="detail-grid">
        <Card>
          <span className="section-kicker">CATATAN PENELITIAN</span>
          <h2>Profil dari laporan sumber</h2>
          <p className="evidence-text">{splitEvidence(t.evidence)}</p>
        </Card>
        <Card className="source-card">
          <span className="section-kicker">KETERLACAKAN</span>
          <h2>Asal data</h2>
          <dl>
            <dt>ID sumber</dt>
            <dd>{t.id}</dd>
            <dt>Dokumen</dt>
            <dd>Ensiklopedia Teknologi Fullstack, 10 Desember 2026</dd>
            <dt>Status</dt>
            <dd>Ekstraksi otomatis, belum diaudit per klaim</dd>
          </dl>
          <Link to="/referensi" className="text-link">
            Buka laporan lengkap <ArrowRight size={15} />
          </Link>
        </Card>
      </div>
      <Link className="back-link" to="/teknologi">
        <ChevronLeft size={16} /> Kembali ke ensiklopedia
      </Link>
    </>
  );
}

function Comparison() {
  const [params, setParams] = useSearchParams();
  const selected = (params.get("ids") || "")
    .split(",")
    .filter((id) => technologies.some((t) => t.id === id))
    .slice(0, 3);
  const selectedRef = React.useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  const setSelected = (ids: string[]) => {
    selectedRef.current = ids;
    setParams(ids.length ? { ids: ids.join(",") } : {});
  };
  const [savedComparisons, setSavedComparisons] = useStored<string[][]>(
    "atlas-comparisons",
    [],
  );
  const items = selected
    .map((id) => technologies.find((t) => t.id === id)!)
    .filter(Boolean);
  return (
    <>
      <PageHead
        eyebrow="ANALISIS / PERBANDINGAN"
        title="Bandingkan teknologi"
        description="Pilih hingga tiga profil. Catatan riset ditampilkan berdampingan tanpa peringkat yang tidak didukung data."
        action={
          items.length ? (
            <button
              className="outline-btn"
              onClick={() =>
                download(
                  "fullstackatlas-comparison.json",
                  JSON.stringify(items, null, 2),
                  "application/json",
                )
              }
            >
              <Download size={16} /> Ekspor JSON
            </button>
          ) : null
        }
      />
      <Card>
        <label className="select-label" htmlFor="compare-select">
          Tambah teknologi
        </label>
        <AtlasSelect
          id="compare-select"
          ariaLabel="Tambah teknologi untuk perbandingan"
          value=""
          onValueChange={(value) => {
            if (selectedRef.current.length < 3)
              setSelected([...selectedRef.current, value]);
          }}
          placeholder="Pilih profil..."
          options={technologies
            .filter((t) => !selected.includes(t.id))
            .map((t) => ({ value: t.id, label: `${t.name} · ${t.category}` }))}
        />
        <div className="chips">
          {items.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelected(selected.filter((x) => x !== t.id))}
            >
              {t.name} <X size={14} />
            </button>
          ))}
        </div>
        {items.length > 1 && (
          <div className="comparison-actions">
            <button
              className="outline-btn"
              onClick={() =>
                setSavedComparisons([...savedComparisons, selected])
              }
            >
              <Bookmark size={15} /> Simpan perbandingan
            </button>
            <span>Konfigurasi ini dapat dibagikan melalui URL halaman.</span>
          </div>
        )}
      </Card>
      {items.length ? (
        <div className="compare-grid">
          {items.map((t) => (
            <Card key={t.id}>
              <div className="tech-symbol">
                {t.name.slice(0, 2).toUpperCase()}
              </div>
              <h2>{t.name}</h2>
              <div className="tech-category">
                {t.category} · {t.id}
              </div>
              <p className="evidence-text">{splitEvidence(t.evidence)}</p>
              <Link to={`/teknologi/${t.id}`} className="text-link">
                Lihat profil <ArrowRight size={15} />
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <Empty
          title="Belum ada teknologi dipilih"
          detail="Pilih dua atau tiga teknologi untuk membaca profilnya berdampingan."
        />
      )}
      {items.length > 1 && new Set(items.map((t) => t.category)).size > 1 && (
        <div className="source-banner">
          <ShieldCheck size={18} />
          Profil ini berasal dari peran yang berbeda. Jangan menafsirkan
          perbandingan sebagai peringkat langsung.
        </div>
      )}
    </>
  );
}

function Benchmarks() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const filtered = benchmarks.filter((b) =>
    `${b.id} ${b.evidence}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHead
        eyebrow="RISET / PENGUKURAN"
        title="Benchmark Explorer"
        description="Tujuh kelompok uji yang tercatat dalam laporan. Periksa kondisi, metode, dan keterbatasan sebelum membandingkan nilai."
      />
      <div className="source-banner">
        <ShieldCheck size={18} />
        Kelompok benchmark berasal dari sumber dan perangkat uji yang berbeda;
        tidak ada peringkat lintas metode.
      </div>
      <div className="toolbar">
        <label className="field-search">
          <Search size={18} />
          <input
            placeholder="Cari workload, runtime, atau ID..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="benchmark-list">
        {filtered.map((b) => (
          <Card key={b.id}>
            <div className="benchmark-id">
              <Activity size={17} />
              {b.id}
            </div>
            <p className="evidence-text">{splitEvidence(b.evidence)}</p>
          </Card>
        ))}
      </div>
      {!filtered.length && (
        <Empty
          title="Benchmark tidak ditemukan"
          detail="Coba istilah pengujian lain."
        />
      )}
    </>
  );
}

function CompatibilityPage() {
  const [query, setQuery] = useState("");
  const [classification, setClassification] = useState("Semua");
  const types = [...new Set(compatibility.map((c) => c.classification))];
  const filtered = compatibility.filter(
    (c) =>
      (classification === "Semua" || c.classification === classification) &&
      `${c.pair} ${c.evidence}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHead
        eyebrow="RISET / 13 PASANGAN"
        title="Kompatibilitas teknologi"
        description="Relasi kritis yang disebut secara eksplisit dalam laporan. Versi dan batasan tetap mengikuti teks sumber."
      />
      <div className="source-banner">
        <ShieldCheck size={18} />
        Relasi yang tidak tercatat di sini berstatus belum diketahui, bukan
        tidak kompatibel.
      </div>
      <div className="toolbar">
        <label className="field-search">
          <Search size={18} />
          <input
            placeholder="Cari pasangan teknologi..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="select-wrap">
          <Filter size={17} />
          <AtlasSelect
            ariaLabel="Filter klasifikasi kompatibilitas"
            value={classification}
            onValueChange={setClassification}
            placeholder="Semua"
            className="filter-select"
            options={[
              { value: "Semua", label: "Semua" },
              ...types.map((type) => ({ value: type, label: type })),
            ]}
          />
        </div>
      </div>
      <div className="compat-list">
        {filtered.map((c) => (
          <Card key={c.id}>
            <div className="compat-head">
              <code>{c.id}</code>
              <span>{c.classification}</span>
            </div>
            <h2>{c.pair}</h2>
            <p>{splitEvidence(c.evidence)}</p>
          </Card>
        ))}
      </div>
      {!filtered.length && (
        <Empty
          title="Relasi tidak ditemukan"
          detail="Coba pasangan atau klasifikasi lain."
        />
      )}
    </>
  );
}

function CostsPage() {
  const [scenarioId, setScenarioId] = useState(costs[2].id);
  const componentNames = [...new Set(costItems.map((item) => item.component))];
  const [enabled, setEnabled] = useState<string[]>(componentNames);
  const current = costs.find((cost) => cost.id === scenarioId)!;
  const breakdown = costItems.filter((item) => item.scenarioId === scenarioId);
  const total = breakdown
    .filter((item) => enabled.includes(item.component))
    .reduce((sum, item) => sum + item.monthlyUSD, 0);
  const dollars = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
  return (
    <>
      <PageHead
        eyebrow="RISET / ASUMSI REKAYASA"
        title="Kalkulator biaya infrastruktur"
        description="Pilih satu dari enam skenario sumber, lalu sertakan komponen yang relevan. Total dihitung dari angka laporan, bukan harga pasar langsung."
      />
      <div className="source-banner">
        <ShieldCheck size={18} />
        Harga dan volume pemakaian bersumber dari laporan Desember 2026;
        verifikasi ulang sebelum membuat anggaran.
      </div>
      <div className="cost-grid">
        {costs.map((cost, i) => (
          <Card key={cost.id}>
            <div className="cost-top">
              <span>
                {String(i + 1).padStart(2, "0")} / {cost.id}
              </span>
              <CircleDollarSign size={19} />
            </div>
            <h2>{cost.scenario}</h2>
            <strong>
              {dollars.format(cost.monthlyUSD)}
              <small> / bulan</small>
            </strong>
            <p>{dollars.format(cost.annualUSD)} / tahun dalam model sumber</p>
          </Card>
        ))}
      </div>
      <div className="calculator-grid">
        <Card>
          <span className="section-kicker">MODEL BIAYA SUMBER</span>
          <h2>Komponen per bulan</h2>
          <label className="select-label" htmlFor="cost-scenario">
            Skala proyek
          </label>
          <AtlasSelect
            id="cost-scenario"
            ariaLabel="Skala proyek"
            value={scenarioId}
            onValueChange={setScenarioId}
            placeholder="Pilih skala proyek..."
            options={costs.map((cost) => ({
              value: cost.id,
              label: cost.scenario,
            }))}
          />
          <div className="cost-items">
            {breakdown.map((item) => (
              <label key={item.id} className="cost-item">
                <input
                  type="checkbox"
                  checked={enabled.includes(item.component)}
                  onChange={() =>
                    setEnabled(
                      enabled.includes(item.component)
                        ? enabled.filter((name) => name !== item.component)
                        : [...enabled, item.component],
                    )
                  }
                />
                <span>
                  <b>{item.component}</b>
                  <small>{item.note}</small>
                </span>
                <strong>{dollars.format(item.monthlyUSD)}</strong>
              </label>
            ))}
          </div>
        </Card>
        <Card className="calculator-result">
          <span className="section-kicker">ESTIMASI BERDASARKAN PILIHAN</span>
          <h2>{current.scenario}</h2>
          <strong className="calculated-total">{dollars.format(total)}</strong>
          <span className="calculated-unit">
            per bulan · {enabled.length} dari {componentNames.length} komponen
          </span>
          <div className="calculated-annual">
            {dollars.format(total * 12)}{" "}
            <small>per tahun, hasil perhitungan</small>
          </div>
          <p>
            Ketika semua komponen dipilih, total harus sama dengan{" "}
            {dollars.format(current.monthlyUSD)} dalam laporan. Menghapus
            komponen hanya mengubah penjumlahan model ini; tidak menghitung
            ulang harga vendor atau volume.
          </p>
          <button
            className="outline-btn"
            onClick={() => setEnabled(componentNames)}
          >
            Sertakan semua komponen
          </button>
        </Card>
      </div>
      <Card className="cost-note">
        <h2>Cara membaca angka ini</h2>
        <p>
          Total ini mencampur harga daftar vendor dan asumsi volume untuk setiap
          skala. Tidak aman mengekstrapolasi secara linier. Catatan komponen
          berasal langsung dari laporan, tetapi klaim harga belum diverifikasi
          ulang.
        </p>
        <Link className="text-link" to="/referensi">
          Baca laporan <ArrowRight size={15} />
        </Link>
      </Card>
    </>
  );
}

function ArchitecturePage() {
  return (
    <>
      <PageHead
        eyebrow="RISET / POLA ARSITEKTUR"
        title="Eksplorasi arsitektur"
        description="Panduan pemilihan pola arsitektur dari laporan sumber, ditampilkan tanpa menyimpulkan kecocokan yang belum diuji."
      />
      <Card>
        <span className="section-kicker">PETIKAN ASLI / BAGIAN 7</span>
        <h2>Panduan pemilihan pola</h2>
        <p className="evidence-text">{splitEvidence(data.architecture)}</p>
      </Card>
      <div className="source-banner" style={{ marginTop: 17 }}>
        <ShieldCheck size={18} />
        Klaim kuantitatif dan generalisasi dalam petikan ini belum diverifikasi
        independen.
      </div>
    </>
  );
}

function Roadmap() {
  const [done, setDone] = useStored<string[]>("atlas-roadmap", []);
  return (
    <>
      <PageHead
        eyebrow="PENGETAHUAN / 4 FASE"
        title="Peta jalan belajar"
        description="Empat fase dari laporan sumber. Tandai kemajuan pribadi; progres hanya disimpan pada browser ini."
      />
      <div className="roadmap-list">
        {data.roadmap.map((phase, index) => (
          <Card key={phase.id}>
            <div className="roadmap-head">
              <div className="phase-number">{index + 1}</div>
              <div>
                <span className="section-kicker">{phase.id}</span>
                <h2>{phase.evidence.split(")")[0]})</h2>
              </div>
              <label className="progress-check">
                <input
                  type="checkbox"
                  checked={done.includes(phase.id)}
                  onChange={() =>
                    setDone(
                      done.includes(phase.id)
                        ? done.filter((id) => id !== phase.id)
                        : [...done, phase.id],
                    )
                  }
                />{" "}
                Selesai
              </label>
            </div>
            <p className="evidence-text">{splitEvidence(phase.evidence)}</p>
          </Card>
        ))}
      </div>
    </>
  );
}

function Cases() {
  const [query, setQuery] = useState("");
  const [params, setParams] = useSearchParams();
  const chosen = cases.find((c) => c.id === params.get("case")) || null;
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeCase = React.useCallback(() => setParams({}), [setParams]);
  useDialogFocus(Boolean(chosen), dialogRef, closeCase);
  const [saved, setSaved] = useStored<string[]>("atlas-saved-cases", []);
  const filtered = cases.filter((c) =>
    `${c.title} ${c.problem} ${c.solution}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHead
        eyebrow="DUKUNGAN KEPUTUSAN / 28 SKENARIO"
        title="Matriks masalah–solusi"
        description="Temukan rekomendasi yang benar-benar ditulis dalam laporan, lalu baca alasan dan batasannya pada teks sumber."
      />
      <div className="toolbar">
        <label className="field-search">
          <Search size={18} />
          <input
            placeholder="Cari kasus, kebutuhan, atau teknologi..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="results-line">{filtered.length} skenario</div>
      </div>
      <div className="case-grid">
        {filtered.map((c) => (
          <button
            className={`case-tile ${chosen?.id === c.id ? "chosen" : ""}`}
            key={c.id}
            onClick={() => setParams({ case: c.id })}
          >
            <span>
              {c.id} · {c.stackId}
            </span>
            <strong>{c.title}</strong>
            <small>{c.problem.split(" — ")[1]?.split(";")[0] || c.id}</small>
            <ArrowRight size={17} />
          </button>
        ))}
      </div>
      {!filtered.length && (
        <Empty
          title="Kasus tidak ditemukan"
          detail="Coba kebutuhan proyek dengan kata lain."
        />
      )}
      {chosen && (
        <div className="case-detail-backdrop" onClick={() => setParams({})}>
          <div
            className="case-detail"
            role="dialog"
            aria-modal="true"
            aria-label={`Skenario ${chosen.title}`}
            tabIndex={-1}
            ref={dialogRef}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="icon-btn close-detail"
              aria-label="Tutup"
              onClick={() => setParams({})}
            >
              <X size={20} />
            </button>
            <span className="section-kicker">
              {chosen.id} / {chosen.stackId}
            </span>
            <h2>{chosen.title}</h2>
            <h3>Kebutuhan</h3>
            <p>{chosen.problem}</p>
            <h3>Solusi dan catatan sumber</h3>
            <p>{splitEvidence(chosen.solution)}</p>
            <button
              className="primary-btn"
              onClick={() =>
                setSaved(
                  saved.includes(chosen.id)
                    ? saved.filter((id) => id !== chosen.id)
                    : [...saved, chosen.id],
                )
              }
            >
              <Bookmark
                size={16}
                fill={saved.includes(chosen.id) ? "currentColor" : "none"}
              />
              {saved.includes(chosen.id) ? "Hapus simpanan" : "Simpan skenario"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Finder() {
  const [query, setQuery] = useState("");
  const deferredQuery = React.useDeferredValue(query);
  const matches = deferredQuery.trim()
    ? caseSearch.search(deferredQuery).map((result) => result.item)
    : [];
  return (
    <>
      <PageHead
        eyebrow="DUKUNGAN KEPUTUSAN / PENCOCOKAN TEKS"
        title="Pencari stack"
        description="Tulis kebutuhan proyek. Hasil diurutkan berdasarkan kemiripan teks pada 28 skenario riset, bukan skor kualitas teknologi."
      />
      <Card className="finder-input">
        <label htmlFor="project-query">Apa yang sedang Anda bangun?</label>
        <textarea
          id="project-query"
          placeholder="Contoh: SaaS multi tenant dengan SSO dan audit log"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <small>
          Masukkan domain dan kebutuhan utama, misalnya “e-commerce SEO” atau
          “aplikasi offline”.
        </small>
      </Card>
      {query.trim() ? (
        <div className="finder-results">
          <h2>{matches.length} skenario cocok</h2>
          {matches.slice(0, 8).map((c) => (
            <Card key={c.id}>
              <span className="section-kicker">
                {c.id} / {c.stackId}
              </span>
              <h3>{c.title}</h3>
              <p>{c.problem}</p>
              <SourceDisclosure text={splitEvidence(c.solution)} />
            </Card>
          ))}
          {!matches.length && (
            <Empty
              title="Belum ada kecocokan"
              detail="Gunakan istilah yang lebih umum atau buka matriks lengkap."
            />
          )}
        </div>
      ) : (
        <Empty
          title="Mulai dengan kebutuhan proyek"
          detail="Pencarian akan mencocokkan kata Anda dengan skenario dalam laporan."
        />
      )}
    </>
  );
}

function Builder() {
  const [params, setParams] = useSearchParams();
  const [chosen, setChosen] = useStored<string[]>("atlas-builder", []);
  const [name, setName] = useState("Stack saya");
  const [shareStatus, setShareStatus] = useState("");
  const [stacks, setStacks] = useStored<{ name: string; ids: string[] }[]>(
    "atlas-stacks",
    [],
  );
  const selected = chosen
    .map((id) => technologies.find((t) => t.id === id)!)
    .filter(Boolean);
  const appliedShared = React.useRef(false);
  useEffect(() => {
    if (appliedShared.current) return;
    appliedShared.current = true;
    const shared = params.get("ids");
    if (shared)
      setChosen(validStackIds(shared, new Set(technologies.map((t) => t.id))));
  }, [params, setChosen]);
  const updateChosen = (ids: string[]) => {
    const valid = validStackIds(
      ids.join(","),
      new Set(technologies.map((t) => t.id)),
    );
    setChosen(valid);
    setParams(valid.length ? { ids: valid.join(",") } : {}, { replace: true });
  };
  const shareURL = `${window.location.origin}${window.location.pathname}#/builder?ids=${encodeURIComponent(chosen.join(","))}`;
  const referencedPairs = compatibility.filter((row) =>
    selected.some((item) =>
      row.pair.toLowerCase().includes(item.name.toLowerCase()),
    ),
  );
  return (
    <>
      <PageHead
        eyebrow="RUANG KERJA / PILIHAN PRIBADI"
        title="Penyusun stack"
        description="Susun daftar teknologi dari profil yang tersedia. Hubungan kompatibilitas belum dapat dinilai karena laporan tidak menyediakan data relasional yang dapat diekstrak dengan aman."
      />
      <div className="builder-grid">
        <Card>
          <h2>Pilih teknologi</h2>
          <p className="muted">
            Pilihan ini adalah catatan pribadi, bukan rekomendasi otomatis.
          </p>
          <label className="select-label" htmlFor="builder-select">
            Tambah profil
          </label>
          <AtlasSelect
            id="builder-select"
            ariaLabel="Tambah profil ke stack"
            value=""
            onValueChange={(value) => updateChosen([...chosen, value])}
            placeholder="Pilih teknologi..."
            options={technologies
              .filter((t) => !chosen.includes(t.id))
              .map((t) => ({
                value: t.id,
                label: `${t.name} · ${t.category}`,
              }))}
          />
          <div className="builder-items">
            {selected.map((t) => (
              <div key={t.id}>
                <span className="tech-symbol small">
                  {t.name.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <b>{t.name}</b>
                  <small>
                    {t.category} · {t.id}
                  </small>
                </div>
                <button
                  className="icon-btn"
                  aria-label={`Hapus ${t.name}`}
                  onClick={() => updateChosen(chosen.filter((x) => x !== t.id))}
                >
                  <X size={17} />
                </button>
              </div>
            ))}
          </div>
          {!selected.length && (
            <Empty
              title="Stack masih kosong"
              detail="Tambahkan profil dari daftar di atas."
            />
          )}
        </Card>
        <Card>
          <h2>Simpan konfigurasi</h2>
          <label className="select-label" htmlFor="stack-name">
            Nama stack
          </label>
          <input
            className="text-input"
            id="stack-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            disabled={!selected.length || !name.trim()}
            className="primary-btn"
            onClick={() =>
              setStacks([...stacks, { name: name.trim(), ids: chosen }])
            }
          >
            Simpan stack <ArrowRight size={16} />
          </button>
          <div className="source-banner compact">
            <ShieldCheck size={16} />
            Kompatibilitas belum diverifikasi. Periksa dokumentasi resmi sebelum
            implementasi.
          </div>
          {selected.length > 0 && (
            <div className="builder-actions">
              <button
                className="outline-btn"
                onClick={() =>
                  download(
                    "fullstackatlas-stack.json",
                    JSON.stringify(
                      {
                        name: name.trim(),
                        ids: chosen,
                        status: "unverified-combination",
                      },
                      null,
                      2,
                    ),
                    "application/json",
                  )
                }
              >
                Ekspor JSON
              </button>
              <button
                className="outline-btn"
                onClick={() =>
                  download(
                    "fullstackatlas-stack.md",
                    stackMarkdown(name.trim(), selected),
                    "text/markdown",
                  )
                }
              >
                Ekspor Markdown
              </button>
              <button
                className="outline-btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareURL);
                    setShareStatus("Tautan disalin.");
                  } catch {
                    setShareStatus("Salin tautan dari kolom di bawah.");
                  }
                }}
              >
                Salin tautan
              </button>
              <input
                className="text-input"
                aria-label="Tautan stack"
                readOnly
                value={shareURL}
              />
              <span role="status">{shareStatus}</span>
            </div>
          )}
        </Card>
      </div>
      {selected.length > 0 && (
        <Card className="builder-evidence">
          <h2>Jejak kompatibilitas dalam riset</h2>
          <p>
            Baris berikut menyebut salah satu pilihan Anda. Penyebutan ini tidak
            membuktikan bahwa seluruh stack kompatibel.
          </p>
          {referencedPairs.map((row) => (
            <p key={row.id}>
              <b>
                {row.id} · {row.pair}
              </b>
              <br />
              {row.classification}
            </p>
          ))}
          {!referencedPairs.length && (
            <p>
              Tidak ada relasi eksplisit untuk pilihan ini dalam data
              terstruktur.
            </p>
          )}
          <Link className="text-link" to="/kompatibilitas">
            Buka matriks kompatibilitas <ArrowRight size={15} />
          </Link>
        </Card>
      )}
    </>
  );
}

function StackComparison() {
  const [savedStacks] = useStored<{ name: string; ids: string[] }[]>(
    "atlas-stacks",
    [],
  );
  const [selected, setSelected] = useStored<string[]>(
    "atlas-stack-compare",
    [],
  );
  const options = [
    ...cases.map((item) => ({
      key: `case:${item.id}`,
      label: `${item.id} · ${item.title}`,
      kind: "Skenario riset",
      profiles: "Tidak dirinci sebagai ID teknologi terpisah",
      needs: item.problem,
      evidence: item.solution,
      source: item.stackId,
    })),
    ...savedStacks.map((item, index) => ({
      key: `saved:${index}`,
      label: item.name,
      kind: "Pilihan pribadi",
      profiles:
        item.ids
          .map((id) => technologies.find((tech) => tech.id === id)?.name)
          .filter(Boolean)
          .join(", ") || "Tidak ada profil yang dikenali",
      needs: "Tidak dicatat",
      evidence: "Tidak ada penilaian independen untuk kombinasi ini.",
      source: item.ids.join(", "),
    })),
  ];
  const active = selected
    .map((key) => options.find((item) => item.key === key))
    .filter(Boolean);
  return (
    <>
      <PageHead
        eyebrow="DUKUNGAN KEPUTUSAN / BANDINGKAN STACK"
        title="Bandingkan stack"
        description="Bandingkan dua skenario riset atau stack pribadi. Informasi yang tidak tersedia dalam sumber tetap ditandai tidak diketahui."
      />
      <Card>
        <div className="stack-select-grid">
          {[0, 1].map((index) => (
            <div className="select-label" key={index}>
              <span>Stack {index + 1}</span>
              <AtlasSelect
                ariaLabel={`Stack ${index + 1}`}
                value={selected[index] || ""}
                onValueChange={(value) => {
                  const next = [...selected];
                  next[index] = value;
                  setSelected(next.slice(0, 2));
                }}
                placeholder="Pilih stack..."
                options={options.map((item) => ({
                  value: item.key,
                  label: item.label,
                }))}
              />
            </div>
          ))}
        </div>
      </Card>
      <div className="stack-compare-grid">
        {active.map(
          (item) =>
            item && (
              <Card key={item.key}>
                <span className="section-kicker">{item.kind}</span>
                <h2>{item.label}</h2>
                <dl className="stack-facts">
                  <dt>ID sumber / pilihan</dt>
                  <dd>{item.source || "Tidak tersedia"}</dd>
                  <dt>Profil</dt>
                  <dd>{item.profiles}</dd>
                  <dt>Kebutuhan</dt>
                  <dd>{item.needs}</dd>
                  <dt>Biaya dan benchmark sebanding</dt>
                  <dd>Tidak tersedia untuk stack ini</dd>
                  <dt>Kompatibilitas seluruh stack</dt>
                  <dd>Belum diverifikasi</dd>
                </dl>
                <h3>Catatan yang tersedia</h3>
                <p className="evidence-text">{splitEvidence(item.evidence)}</p>
              </Card>
            ),
        )}
      </div>
      {!active.length && (
        <Empty
          title="Pilih stack"
          detail="Pilih hingga dua skenario atau stack pribadi untuk melihat catatannya berdampingan."
        />
      )}
      <div className="source-banner">
        <ShieldCheck size={18} /> Tidak ada pemenang otomatis: kebutuhan, bukti,
        dan kondisi operasi perlu dinilai secara terpisah.
      </div>
    </>
  );
}

function Saved() {
  const [bookmarks, setBookmarks] = useStored<string[]>("atlas-bookmarks", []);
  const [saved, setSaved] = useStored<string[]>("atlas-saved-cases", []);
  const [stacks, setStacks] = useStored<{ name: string; ids: string[] }[]>(
    "atlas-stacks",
    [],
  );
  const [comparisons, setComparisons] = useStored<string[][]>(
    "atlas-comparisons",
    [],
  );
  const [recent, setRecent] = useStored<string[]>("atlas-recent", []);
  const [confirmClear, setConfirmClear] = useState(false);
  const workspaceKeys = [
    "atlas-bookmarks",
    "atlas-saved-cases",
    "atlas-stacks",
    "atlas-comparisons",
    "atlas-recent",
    "atlas-roadmap",
    "atlas-builder",
    "atlas-stack-compare",
    "atlas-sidebar",
    "atlas-dark",
  ];
  const exportWorkspace = () => {
    const entries: Record<string, unknown> = {};
    for (const key of workspaceKeys) {
      try {
        const raw = localStorage.getItem(key);
        if (raw !== null) entries[key] = JSON.parse(raw);
      } catch {
        /* Skip malformed or unavailable local data. */
      }
    }
    download(
      "fullstackatlas-workspace.json",
      JSON.stringify({ version: 1, entries }, null, 2),
      "application/json",
    );
  };
  return (
    <>
      <PageHead
        eyebrow="RUANG KERJA PRIBADI"
        title="Tersimpan"
        description="Bookmark dan konfigurasi disimpan hanya di browser ini."
        action={
          <button className="outline-btn" onClick={exportWorkspace}>
            <Download size={16} /> Ekspor data pribadi
          </button>
        }
      />
      <div className="saved-grid">
        <Card>
          <h2>
            Teknologi <span>{bookmarks.length}</span>
          </h2>
          {bookmarks.map((id) => {
            const t = technologies.find((x) => x.id === id);
            return (
              t && (
                <div className="saved-item" key={id}>
                  <Link to={`/teknologi/${id}`}>{t.name}</Link>
                  <button
                    onClick={() =>
                      setBookmarks(bookmarks.filter((x) => x !== id))
                    }
                    aria-label={`Hapus ${t.name}`}
                  >
                    <X size={16} />
                  </button>
                </div>
              )
            );
          })}
          {!bookmarks.length && <p className="muted">Belum ada bookmark.</p>}
        </Card>
        <Card>
          <h2>
            Skenario <span>{saved.length}</span>
          </h2>
          {saved.map((id) => {
            const c = cases.find((x) => x.id === id);
            return (
              c && (
                <div className="saved-item" key={id}>
                  <Link to={`/kasus?case=${c.id}`}>{c.title}</Link>
                  <button
                    onClick={() => setSaved(saved.filter((x) => x !== id))}
                    aria-label={`Hapus ${c.title}`}
                  >
                    <X size={16} />
                  </button>
                </div>
              )
            );
          })}
          {!saved.length && (
            <p className="muted">Belum ada skenario tersimpan.</p>
          )}
        </Card>
        <Card>
          <h2>
            Stack <span>{stacks.length}</span>
          </h2>
          {stacks.map((stack, i) => (
            <div className="saved-item" key={`${stack.name}-${i}`}>
              <span>
                <b>{stack.name}</b>
                <small>
                  {stack.ids
                    .map((id) => technologies.find((t) => t.id === id)?.name)
                    .join(", ")}
                </small>
              </span>
              <button
                onClick={() => setStacks(stacks.filter((_, j) => i !== j))}
                aria-label={`Hapus ${stack.name}`}
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {!stacks.length && (
            <p className="muted">Belum ada stack tersimpan.</p>
          )}
        </Card>
        <Card>
          <h2>
            Perbandingan <span>{comparisons.length}</span>
          </h2>
          {comparisons.map((ids, i) => (
            <div className="saved-item" key={`${ids.join("-")}-${i}`}>
              <Link to={`/perbandingan?ids=${ids.join(",")}`}>
                {ids
                  .map((id) => technologies.find((t) => t.id === id)?.name)
                  .join(" · ")}
              </Link>
              <button
                onClick={() =>
                  setComparisons(comparisons.filter((_, j) => i !== j))
                }
                aria-label={`Hapus perbandingan ${i + 1}`}
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {!comparisons.length && (
            <p className="muted">Belum ada perbandingan tersimpan.</p>
          )}
        </Card>
        <Card>
          <h2>
            Baru dilihat <span>{recent.length}</span>
          </h2>
          {recent.map((id) => {
            const item = technologies.find((tech) => tech.id === id);
            return (
              item && (
                <div className="saved-item" key={id}>
                  <Link to={`/teknologi/${id}`}>{item.name}</Link>
                </div>
              )
            );
          })}
          {!recent.length && (
            <p className="muted">Belum ada profil yang dilihat.</p>
          )}
          {recent.length > 0 && (
            <button className="outline-btn" onClick={() => setRecent([])}>
              Bersihkan riwayat
            </button>
          )}
        </Card>
      </div>
      <Card className="workspace-data-card">
        <h2>Kelola data di browser ini</h2>
        <p>
          Ekspor menyimpan pilihan Anda sebagai JSON. Menghapus data juga
          mengatur ulang kemajuan belajar dan preferensi tampilan.
        </p>
        <button
          className="outline-btn"
          onClick={() => {
            if (!confirmClear) {
              setConfirmClear(true);
              return;
            }
            for (const key of workspaceKeys) localStorage.removeItem(key);
            window.location.reload();
          }}
        >
          {confirmClear
            ? "Ya, hapus semua data lokal"
            : "Hapus semua data lokal"}
        </button>
        {confirmClear && (
          <button
            className="outline-btn"
            onClick={() => setConfirmClear(false)}
          >
            Batal
          </button>
        )}
      </Card>
    </>
  );
}

function References() {
  const [query, setQuery] = useState("");
  const [params, setParams] = useSearchParams();
  const [sourceDocument, setSourceDocument] = useState<SourceReport | null>(
    null,
  );
  const [loadError, setLoadError] = useState(false);
  const loadSource = React.useCallback(() => {
    import("./data/source-report.json")
      .then((module) => setSourceDocument(module.default as SourceReport))
      .catch(() => setLoadError(true));
  }, []);
  useEffect(loadSource, [loadSource]);
  if (!sourceDocument) {
    return (
      <>
        <PageHead
          eyebrow="PERPUSTAKAAN / DOKUMEN PRIMER"
          title="Referensi riset"
          description="Memuat teks laporan asli…"
        />
        {loadError ? (
          <Card>
            <p>Gagal memuat laporan. Periksa koneksi lalu coba lagi.</p>
            <button
              className="outline-btn"
              onClick={() => {
                setLoadError(false);
                loadSource();
              }}
            >
              Coba lagi
            </button>
          </Card>
        ) : (
          <Empty title="Memuat laporan" detail="Teks riset sedang dibuka." />
        )}
      </>
    );
  }
  const text = sourceDocument.report;
  const sections = sourceDocument.reportSections;
  const selectedSection = sections.find(
    (section) => section.id === params.get("section"),
  );
  const index = query.trim()
    ? text.toLowerCase().indexOf(query.toLowerCase())
    : -1;
  const matchingSection = sections.find(
    (section) => index >= section.start && index < section.end,
  );
  return (
    <>
      <PageHead
        eyebrow="PERPUSTAKAAN / DOKUMEN PRIMER"
        title="Referensi riset"
        description="Teks laporan asli disimpan utuh. Klaim, harga, dan versi belum diverifikasi ulang secara independen."
        action={
          <button
            className="outline-btn"
            onClick={() =>
              download("Ensiklopedia-Teknologi-Fullstack.txt", text)
            }
          >
            <Download size={16} /> Unduh TXT
          </button>
        }
      />
      <div className="reference-grid">
        <Card>
          <h2>Dokumen sumber</h2>
          <dl>
            <dt>Edisi</dt>
            <dd>10 Desember 2026</dd>
            <dt>Panjang teks</dt>
            <dd>{text.length.toLocaleString("id-ID")} karakter</dd>
            <dt>SHA-256</dt>
            <dd>
              <code className="hash">{data.metadata.sha256}</code>
            </dd>
            <dt>Format asli</dt>
            <dd>TXT tanpa pemisah baris</dd>
          </dl>
        </Card>
        <Card>
          <h2>Temukan di laporan</h2>
          <label className="field-search">
            <Search size={18} />
            <input
              placeholder="Cari frasa tepat..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {query &&
            (index >= 0 ? (
              <>
                <p className="search-excerpt">
                  …{text.slice(Math.max(0, index - 190), index)}
                  <mark>{text.slice(index, index + query.length)}</mark>
                  {text.slice(index + query.length, index + query.length + 350)}
                  …
                </p>
                {matchingSection && (
                  <button
                    className="outline-btn"
                    onClick={() => setParams({ section: matchingSection.id })}
                  >
                    Buka {matchingSection.title}
                  </button>
                )}
              </>
            ) : (
              <p className="muted">Frasa tidak ditemukan.</p>
            ))}
        </Card>
      </div>
      <Card className="research-sections">
        <span className="section-kicker">12 BAGIAN / TEKS ASLI</span>
        <h2>Jelajahi bagian laporan</h2>
        <label className="select-label" htmlFor="research-section">
          Pilih bagian
        </label>
        <AtlasSelect
          id="research-section"
          ariaLabel="Pilih bagian laporan"
          value={selectedSection?.id || ""}
          onValueChange={(value) => setParams({ section: value })}
          placeholder="Pilih bagian..."
          options={sections.map((section) => ({
            value: section.id,
            label: `${section.id} · ${section.title}`,
          }))}
        />
        {selectedSection && (
          <article className="research-section-text">
            <h3>{selectedSection.title}</h3>
            <p>{selectedSection.text}</p>
            <small>
              {selectedSection.id} · karakter{" "}
              {selectedSection.start.toLocaleString("id-ID")}–
              {selectedSection.end.toLocaleString("id-ID")}
            </small>
          </article>
        )}
      </Card>
      <Card>
        <span className="section-kicker">INTEGRITAS DATA</span>
        <h2>Catatan pembacaan</h2>
        <p className="muted">
          Dokumen sumber berisi banyak uraian naratif yang belum dipecah menjadi
          kolom valid. Angka cakupan di dashboard hanya menghitung entitas yang
          diekstrak dengan ID eksplisit. Gunakan unduhan TXT untuk memeriksa
          konteks lengkap setiap klaim.
        </p>
      </Card>
    </>
  );
}
function Methodology() {
  return (
    <>
      <PageHead
        eyebrow="TENTANG / METODOLOGI"
        title="Tentang FullstackAtlas"
        description="Choose the right technology for the right problem."
      />
      <div className="method-grid">
        <Card>
          <span className="section-kicker">01 / SUMBER</span>
          <h2>Riset sebagai dasar</h2>
          <p>
            Laporan TXT 10 Desember 2026 adalah sumber utama. Profil bahasa,
            frontend, benchmark, dan kasus diambil dari baris ber-ID eksplisit.
            Teks lengkap tetap tersedia untuk audit.
          </p>
        </Card>
        <Card>
          <span className="section-kicker">02 / BATASAN</span>
          <h2>Yang belum diketahui</h2>
          <p>
            Riset naratif lain belum menjadi field terstruktur. Sumber URL tidak
            tersedia dalam TXT. Hubungan kompatibilitas dan biaya tidak dihitung
            otomatis. Klaim sumber belum diverifikasi independen.
          </p>
        </Card>
        <Card>
          <span className="section-kicker">03 / PENGGUNAAN</span>
          <h2>Keputusan tetap kontekstual</h2>
          <p>
            Benchmark dengan kondisi berbeda tidak dirangking. Pencari stack
            mencocokkan teks kasus, bukan menilai teknologi. Periksa sumber
            resmi, batasan, dan kebutuhan tim sebelum mengambil keputusan.
          </p>
        </Card>
        <Card>
          <span className="section-kicker">04 / VERSI</span>
          <h2>FullstackAtlas v{appVersion}</h2>
          <p>
            Rilis dengan cakupan data terbatas sesuai laporan yang tersedia.
            Perubahan versi dan batas verifikasi dicatat dalam riwayat rilis.
          </p>
        </Card>
      </div>
      <div className="source-banner">
        <FileText size={18} />
        Lihat{" "}
        <Link to="/referensi">
          laporan riset lengkap <ExternalLink size={14} />
        </Link>{" "}
        untuk meninjau klaim dalam konteks aslinya.
      </div>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <Shell />
    </HashRouter>
  </React.StrictMode>,
);
