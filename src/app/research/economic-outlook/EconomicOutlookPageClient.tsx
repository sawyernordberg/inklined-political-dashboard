'use client';

import { useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import Navigation from '../../../components/Navigation';
import Header from '../../../components/Header';
import DataFreshness from '../../../components/DataFreshness';
import ShareButton from '../../../components/ShareButton';
import MobileMenuProvider from '../../../components/MobileMenuProvider';
import ScrollEffects from '../../../components/ScrollEffects';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, Title, Tooltip, Legend, Filler);

export interface EOIndicator {
  key: string;
  label: string;
  unit: string;
  value: number;
  as_of: string;
  trend_tag: 'improving' | 'worsening' | 'flat' | 'context';
  trend_rule: string;
  history: { labels: string[]; values: number[] };
}
export interface EOTheme {
  id: string;
  type: 'headwind' | 'tailwind';
  title: string;
  summary: string;
  indicator_keys: string[];
  indicator_labels?: string[];
  citations: { source: string; title: string; url: string; published: string }[];
}
export interface EOIndustry {
  id: string;
  type: 'emerging' | 'fading';
  name: string;
  thesis: string;
  catalyst_citation: { source: string; title: string; url: string; published: string };
  indicator_key?: string;
  indicator_label?: string;
  indicator_history?: { labels: string[]; values: number[] };
  data_point?: { label: string; value: string; source: string; url: string };
}
export interface EconomicOutlookData {
  metadata: { generated_at: string; data_through: string; themes_updated: string };
  indicators: EOIndicator[];
  themes: EOTheme[];
  industries: EOIndustry[];
}

interface Props {
  data: EconomicOutlookData;
}

const tagColor = (t: string) =>
  t === 'improving' ? '#15803d' : t === 'worsening' ? '#b91c1c' : t === 'flat' ? '#b45309' : '#64748b';
const tagArrow = (t: string) =>
  t === 'improving' ? '↑' : t === 'worsening' ? '↓' : t === 'flat' ? '→' : '·';

const sparkData = (h: { labels: string[]; values: number[] }, color: string) => ({
  labels: h.labels,
  datasets: [
    {
      data: h.values,
      borderColor: color,
      backgroundColor: 'transparent',
      fill: false,
      tension: 0.2,
      pointRadius: 0,
      borderWidth: 2,
    },
  ],
});
const sparkOpts = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { enabled: false } },
  scales: { x: { display: false }, y: { display: false } },
} as const;

const fmtValue = (v: number, unit: string) => {
  if (unit === 'thousands') return v.toLocaleString('en-US');
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
};

const isRenderableIndicator = (i: EOIndicator) =>
  Boolean(i && i.key && i.label && typeof i.value === 'number' && i.history);

const h2Style = {
  fontSize: '1.6rem',
  fontWeight: 600,
  color: '#1e293b',
  marginBottom: '8px',
  fontFamily: 'Georgia, Times New Roman, serif',
} as const;

function CitationList({ items }: { items: { source: string; title: string; url: string; published: string }[] }) {
  return (
    <ol style={{ margin: '10px 0 0 18px', padding: 0, fontSize: '0.8rem', color: '#475569' }}>
      {items.map((c, i) => (
        <li key={i} style={{ marginBottom: '4px', lineHeight: 1.5 }}>
          <a href={c.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0f766e', fontWeight: 600 }}>
            {c.title}
          </a>{' '}
          — {c.source}, {c.published}
        </li>
      ))}
    </ol>
  );
}

function Spark({ history, color }: { history: { labels: string[]; values: number[] }; color: string }) {
  return (
    <div style={{ height: '54px', marginTop: '10px' }}>
      <Line data={sparkData(history, color)} options={sparkOpts} />
    </div>
  );
}

function CardHeader({
  title,
  accent,
  open,
  onToggle,
}: {
  title: string;
  accent: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <h3 style={{ margin: 0 }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          width: '100%',
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          textAlign: 'left',
          fontSize: '1.1rem',
          fontWeight: 700,
          color: '#1e293b',
          fontFamily: 'inherit',
          lineHeight: 1.35,
        }}
      >
        <span>{title}</span>
        <span
          aria-hidden="true"
          style={{ color: accent, fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          {open ? 'Hide ▲' : 'Show ▼'}
        </span>
      </button>
    </h3>
  );
}

function ThemeCard({ theme, accent, byKey }: { theme: EOTheme; accent: string; byKey: Map<string, EOIndicator> }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: '#f8f9fa', borderRadius: '8px', border: '1px solid #f0f0f0', borderLeft: `4px solid ${accent}`, padding: '20px', marginBottom: '20px' }}>
      <CardHeader title={theme.title} accent={accent} open={open} onToggle={() => setOpen((o) => !o)} />
      {open && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: '0 0 8px' }}>{theme.summary}</p>
          {theme.indicator_keys.map((k) => {
            const ind = byKey.get(k);
            if (!ind) return null;
            return (
              <div key={k} style={{ marginTop: '6px' }}>
                <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{ind.label}</span>
                  <span style={{ color: tagColor(ind.trend_tag), fontWeight: 600 }}>
                    {fmtValue(ind.value, ind.unit)} {ind.unit !== 'thousands' && ind.unit} {tagArrow(ind.trend_tag)}
                  </span>
                </div>
                <Spark history={ind.history} color={accent} />
              </div>
            );
          })}
          {theme.citations?.length > 0 && <CitationList items={theme.citations} />}
        </div>
      )}
    </div>
  );
}

function IndustryCard({ industry, accent }: { industry: EOIndustry; accent: string }) {
  const [open, setOpen] = useState(false);
  const it = industry;
  return (
    <div style={{ background: '#f8f9fa', borderRadius: '8px', border: '1px solid #f0f0f0', borderLeft: `4px solid ${accent}`, padding: '20px', marginBottom: '20px' }}>
      <CardHeader title={it.name} accent={accent} open={open} onToggle={() => setOpen((o) => !o)} />
      {open && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: '0 0 10px' }}>{it.thesis}</p>
          {it.indicator_history && it.indicator_label ? (
            <div>
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{it.indicator_label}</div>
              <Spark history={it.indicator_history} color={accent} />
            </div>
          ) : it.data_point ? (
            <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '10px 12px' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{it.data_point.label}</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1e293b', margin: '2px 0' }}>{it.data_point.value}</div>
              <a href={it.data_point.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: '#0f766e' }}>
                {it.data_point.source}
              </a>
            </div>
          ) : null}
          <div style={{ marginTop: '10px', fontSize: '0.78rem', color: '#475569' }}>
            Catalyst:{' '}
            <a href={it.catalyst_citation.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0f766e', fontWeight: 600 }}>
              {it.catalyst_citation.title}
            </a>{' '}
            — {it.catalyst_citation.source}, {it.catalyst_citation.published}
          </div>
        </div>
      )}
    </div>
  );
}

export default function EconomicOutlookPageClient({ data }: Props) {
  const indicators = data.indicators.filter(isRenderableIndicator);
  const byKey = new Map(indicators.map((i) => [i.key, i]));
  const tailwinds = data.themes.filter((t) => t.type === 'tailwind');
  const headwinds = data.themes.filter((t) => t.type === 'headwind');
  const emerging = data.industries.filter((i) => i.type === 'emerging');
  const fading = data.industries.filter((i) => i.type === 'fading');

  // Dedup all citations across themes + industries for the sources block.
  const allSources = new Map<string, { source: string; title: string; url: string; published: string }>();
  data.themes.forEach((t) => t.citations?.forEach((c) => allSources.set(c.url, c)));
  data.industries.forEach((it) => {
    if (it.catalyst_citation) allSources.set(it.catalyst_citation.url, it.catalyst_citation);
    if (it.data_point?.url && !allSources.has(it.data_point.url)) {
      allSources.set(it.data_point.url, {
        source: it.data_point.source,
        title: it.data_point.label,
        url: it.data_point.url,
        published: '',
      });
    }
  });

  return (
    <MobileMenuProvider>
      {({ isMobileMenuOpen, toggleMobileMenu }) => (
        <div>
          <Header
            breadcrumb={{
              items: [
                { label: 'Home', href: '/' },
                { label: 'Political Research', href: '/research' },
                { label: 'Economic Outlook' },
              ],
            }}
            onMobileMenuToggle={toggleMobileMenu}
            isMobileMenuOpen={isMobileMenuOpen}
          />

          <Navigation currentPath="/research/economic-outlook" isMobileMenuOpen={isMobileMenuOpen} onMobileMenuToggle={toggleMobileMenu}>
            <ScrollEffects />

            <main role="main">
              <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
                {/* Hero */}
                <header style={{ textAlign: 'center', marginBottom: '50px', padding: '50px 0 10px', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: '10px', right: '0' }}>
                    <ShareButton
                      title="U.S. Economic Outlook"
                      description="Core indicators, tailwinds vs. headwinds, and emerging vs. fading industries"
                      url="https://theinklined.com/research/economic-outlook"
                    />
                  </div>
                  <h1 style={{ fontSize: '2.5rem', color: '#1a1a1a', marginBottom: '16px', fontWeight: 400, letterSpacing: '-0.5px', fontFamily: 'Georgia, Times New Roman, serif' }}>
                    U.S. Economic Outlook
                  </h1>
                  <p style={{ fontSize: '1.05rem', color: '#475569', maxWidth: '780px', margin: '0 auto', lineHeight: 1.6 }}>
                    A research snapshot of where the U.S. economy stands: core indicators with trend signals, the
                    forces pushing for and against growth, and industries we see emerging or fading. Informational, not
                    investment advice.
                  </p>
                  <div style={{ marginTop: '20px', fontSize: '0.9rem', color: '#888' }}>
                    <DataFreshness date={data.metadata.generated_at} /> · Data through {data.metadata.data_through}
                  </div>
                </header>

                {/* Indicator snapshot strip */}
                <section style={{ marginBottom: '60px' }}>
                  <h2 style={h2Style}>Indicator Snapshot</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '16px', marginTop: '16px' }}>
                    {indicators.map((i) => (
                      <div key={i.key} style={{ background: '#f8f9fa', borderRadius: '8px', border: '1px solid #f0f0f0', padding: '14px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#475569', minHeight: '34px' }}>{i.label}</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '4px' }}>
                          <span style={{ fontSize: '1.35rem', fontWeight: 700, color: '#1e293b' }}>
                            {fmtValue(i.value, i.unit)}
                            <span style={{ fontSize: '0.7rem', fontWeight: 400, color: '#94a3b8', marginLeft: '3px' }}>{i.unit}</span>
                          </span>
                          {i.trend_tag !== 'context' && (
                            <span style={{ color: tagColor(i.trend_tag), fontWeight: 700, fontSize: '0.95rem' }}>
                              {tagArrow(i.trend_tag)} {i.trend_tag}
                            </span>
                          )}
                        </div>
                        <Spark history={i.history} color={i.trend_tag === 'context' ? '#94a3b8' : tagColor(i.trend_tag)} />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Tailwinds vs Headwinds */}
                <section style={{ marginBottom: '60px' }}>
                  <h2 style={h2Style}>Tailwinds &amp; Headwinds</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px', marginTop: '16px' }}>
                    <div>
                      <h3 style={{ color: '#15803d', fontSize: '1.2rem', fontWeight: 700, marginBottom: '14px', borderBottom: '2px solid #bbf7d0', paddingBottom: '6px' }}>
                        ⬆ Tailwinds
                      </h3>
                      {tailwinds.map((t) => (
                        <ThemeCard key={t.id} theme={t} accent="#15803d" byKey={byKey} />
                      ))}
                    </div>
                    <div>
                      <h3 style={{ color: '#b91c1c', fontSize: '1.2rem', fontWeight: 700, marginBottom: '14px', borderBottom: '2px solid #fecaca', paddingBottom: '6px' }}>
                        ⬇ Headwinds
                      </h3>
                      {headwinds.map((t) => (
                        <ThemeCard key={t.id} theme={t} accent="#b91c1c" byKey={byKey} />
                      ))}
                    </div>
                  </div>
                </section>

                {/* Emerging vs Fading industries */}
                <section style={{ marginBottom: '60px' }}>
                  <h2 style={h2Style}>Emerging &amp; Fading Industries</h2>
                  <p style={{ fontSize: '0.92rem', color: '#475569', maxWidth: '820px', lineHeight: 1.6, margin: '6px 0 16px' }}>
                    Industries our research flags as gaining or losing momentum — chosen for emerging or reversing
                    catalysts, not the obvious consensus sectors. Each lists its catalyst and a data point. Not
                    investment advice.
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px' }}>
                    <div>
                      <h3 style={{ color: '#15803d', fontSize: '1.2rem', fontWeight: 700, marginBottom: '14px', borderBottom: '2px solid #bbf7d0', paddingBottom: '6px' }}>
                        ◆ Emerging
                      </h3>
                      {emerging.map((it) => (
                        <IndustryCard key={it.id} industry={it} accent="#15803d" />
                      ))}
                    </div>
                    <div>
                      <h3 style={{ color: '#b91c1c', fontSize: '1.2rem', fontWeight: 700, marginBottom: '14px', borderBottom: '2px solid #fecaca', paddingBottom: '6px' }}>
                        ◇ Fading
                      </h3>
                      {fading.map((it) => (
                        <IndustryCard key={it.id} industry={it} accent="#b91c1c" />
                      ))}
                    </div>
                  </div>
                </section>

                {/* Methodology & sources */}
                <section id="sources" style={{ marginBottom: '60px' }}>
                  <h2 style={h2Style}>Methodology &amp; Sources</h2>
                  <div style={{ background: '#f8f9fa', borderRadius: '8px', border: '1px solid #f0f0f0', padding: '24px', marginTop: '12px' }}>
                    <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.7, marginTop: 0 }}>
                      Indicator trend tags compare the latest reading with the value from roughly six months earlier,
                      using a stated per-series rule (shown on each theme card). Series marked &quot;context&quot; are
                      shown for reference and not scored. The tailwinds, headwinds, and industry calls are editorial:
                      selected by our research from the cited sources below and reviewed periodically (roughly
                      quarterly). Indicator data comes from the Federal Reserve (FRED). This page is informational and
                      is not investment advice.
                    </p>
                    <ol style={{ margin: '14px 0 0 20px', padding: 0 }}>
                      {[...allSources.values()].map((c, i) => (
                        <li key={i} style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '8px', lineHeight: 1.6 }}>
                          <a href={c.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0f766e', fontWeight: 600 }}>
                            {c.title}
                          </a>{' '}
                          — {c.source}
                          {c.published ? `, ${c.published}` : ''}
                        </li>
                      ))}
                    </ol>
                    <p style={{ marginTop: '16px', fontSize: '0.9rem', color: '#475569' }}>
                      Related: <a href="/trump-admin/cost-of-living" style={{ color: '#0f766e', fontWeight: 600 }}>Cost of Living Tracker</a>
                      {' · '}
                      <a href="/trump-admin/economic-policy" style={{ color: '#0f766e', fontWeight: 600 }}>Economic Policy Dashboard</a>
                      {' · '}
                      <a href="https://www.mercatusmemos.com" target="_blank" rel="noopener noreferrer" style={{ color: '#0f766e', fontWeight: 600 }}>Mercatus Memos</a>
                    </p>
                  </div>
                </section>
              </div>
            </main>
          </Navigation>
        </div>
      )}
    </MobileMenuProvider>
  );
}
