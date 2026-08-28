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

export interface CostOfLivingData {
  metadata: {
    generated_at: string;
    baseline_date: string;
    cpi_through: string;
    attribution_updated: string;
  };
  headline: {
    all_items_pct: number;
    attribution: { value_pp: number; estimate_id: string };
  };
  categories: {
    key: string;
    label: string;
    series_id: string;
    pct_change: number;
    dollar_demo: { baseline: number; now: number };
    exposure: 'high' | 'medium' | 'low';
    note: string;
    estimate_ids: string[];
    spark: number[];
    trend: { labels: string[]; actual: number[]; counterfactual: number[]; gap_pct: number };
  }[];
  estimates: {
    id: string;
    claim: string;
    value_pp: number;
    source: string;
    title: string;
    url: string;
    published: string;
  }[];
}

interface CostOfLivingPageClientProps {
  data: CostOfLivingData;
}

const pctColor = (pct: number) => (pct > 5 ? '#b91c1c' : pct >= 0 ? '#b45309' : '#15803d');

const exposureStyle = (exposure: string) => {
  switch (exposure) {
    case 'high':
      return { background: '#fee2e2', color: '#b91c1c' };
    case 'medium':
      return { background: '#fef3c7', color: '#b45309' };
    default:
      return { background: '#dcfce7', color: '#15803d' };
  }
};

const isRenderable = (c: CostOfLivingData['categories'][number]) =>
  Boolean(c.label && typeof c.pct_change === 'number' && c.dollar_demo);

export default function CostOfLivingPageClient({ data }: CostOfLivingPageClientProps) {
  const categories = data.categories.filter(isRenderable);
  const [chartKey, setChartKey] = useState('all_items');
  const chartCat = categories.find((c) => c.key === chartKey) ?? categories[0];

  const baselineLabel = 'January 20, 2025';

  return (
    <MobileMenuProvider>
      {({ isMobileMenuOpen, toggleMobileMenu }) => (
        <div>
          <Header
            breadcrumb={{
              items: [
                { label: 'Home', href: '/' },
                { label: 'Trump Administration', href: '/trump-admin' },
                { label: 'Cost of Living' },
              ],
            }}
            onMobileMenuToggle={toggleMobileMenu}
            isMobileMenuOpen={isMobileMenuOpen}
          />

          <Navigation currentPath="/trump-admin/cost-of-living" isMobileMenuOpen={isMobileMenuOpen} onMobileMenuToggle={toggleMobileMenu}>
            <ScrollEffects />

            <main role="main">
              <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
                {/* Hero */}
                <header style={{ textAlign: 'center', marginBottom: '60px', padding: '60px 0 20px', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: '20px', right: '0' }}>
                    <ShareButton
                      title="Cost of Living Tracker"
                      description="How much consumer prices have risen since January 20, 2025"
                      url="https://theinklined.com/trump-admin/cost-of-living"
                    />
                  </div>
                  <h1
                    style={{
                      fontSize: '2.5rem',
                      color: '#1a1a1a',
                      marginBottom: '20px',
                      fontWeight: '400',
                      letterSpacing: '-0.5px',
                      fontFamily: 'Georgia, Times New Roman, serif',
                    }}
                  >
                    Cost of Living Tracker
                  </h1>
                  <p style={{ fontSize: '1.6rem', color: '#1e293b', maxWidth: '820px', margin: '0 auto 12px', fontWeight: 600 }}>
                    Consumer prices are up{' '}
                    <span style={{ color: pctColor(data.headline.all_items_pct) }}>
                      {data.headline.all_items_pct}%
                    </span>{' '}
                    since {baselineLabel}.
                  </p>
                  <p style={{ fontSize: '1.05rem', color: '#475569', maxWidth: '760px', margin: '0 auto' }}>
                    Published research attributes roughly{' '}
                    <strong>{data.headline.attribution.value_pp} percentage points</strong> of consumer price increases
                    to tariff policy in the short run.
                    <sup>
                      <a href="#sources" style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600 }}>
                        [1]
                      </a>
                    </sup>
                  </p>
                  <div style={{ marginTop: '24px', fontSize: '0.9rem', color: '#888' }}>
                    <DataFreshness date={data.metadata.generated_at} /> · CPI data through {data.metadata.cpi_through}
                  </div>
                </header>

                {/* Category grid */}
                <section style={{ marginBottom: '70px' }}>
                  <h2
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 600,
                      color: '#1e293b',
                      marginBottom: '20px',
                      paddingBottom: '10px',
                      borderBottom: '2px solid #e2e8f0',
                    }}
                  >
                    Price Changes by Category
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {categories.map((c) => (
                      <div
                        key={c.key}
                        style={{
                          background: '#f8f9fa',
                          borderRadius: '8px',
                          border: '1px solid #f0f0f0',
                          padding: '20px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#1e293b', margin: 0 }}>{c.label}</h3>
                          <span
                            style={{
                              ...exposureStyle(c.exposure),
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                            }}
                          >
                            {c.exposure} tariff exposure
                          </span>
                        </div>
                        <div style={{ fontSize: '2rem', fontWeight: 700, color: pctColor(c.pct_change) }}>
                          {c.pct_change > 0 ? '+' : ''}
                          {c.pct_change}%
                        </div>
                        <div style={{ fontSize: '0.95rem', color: '#334155', margin: '6px 0 10px' }}>
                          ${c.dollar_demo.baseline} then → <strong>${c.dollar_demo.now.toFixed(2)}</strong> now
                        </div>
                        <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0, lineHeight: 1.5 }}>{c.note}</p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Actual vs trend chart */}
                <section style={{ marginBottom: '70px' }}>
                  <h2
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 600,
                      color: '#1e293b',
                      marginBottom: '20px',
                      paddingBottom: '10px',
                      borderBottom: '2px solid #e2e8f0',
                    }}
                  >
                    Actual Prices vs. Pre-2025 Trend
                  </h2>
                  <div style={{ marginBottom: '16px' }}>
                    <label htmlFor="col-category" style={{ fontSize: '0.9rem', color: '#475569', marginRight: '10px' }}>
                      Category:
                    </label>
                    <select
                      id="col-category"
                      value={chartCat?.key}
                      onChange={(e) => setChartKey(e.target.value)}
                      style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    >
                      {categories.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    {chartCat && (
                      <span style={{ marginLeft: '16px', fontSize: '0.95rem', color: '#334155' }}>
                        Gap vs. trend:{' '}
                        <strong style={{ color: pctColor(chartCat.trend.gap_pct) }}>
                          {chartCat.trend.gap_pct > 0 ? '+' : ''}
                          {chartCat.trend.gap_pct}%
                        </strong>
                      </span>
                    )}
                  </div>
                  {chartCat && (
                    <div style={{ background: '#ffffff', borderRadius: '12px', padding: '24px', border: '1px solid #e5e7eb' }}>
                      <Line
                        data={{
                          labels: chartCat.trend.labels,
                          datasets: [
                            {
                              label: 'Actual (CPI index)',
                              data: chartCat.trend.actual,
                              borderColor: '#0f766e',
                              backgroundColor: 'rgba(15, 118, 110, 0.08)',
                              fill: false,
                              tension: 0.2,
                              pointRadius: 2,
                            },
                            {
                              label: 'Pre-2025 trend (illustrative)',
                              data: chartCat.trend.counterfactual,
                              borderColor: '#94a3b8',
                              borderDash: [6, 6],
                              fill: false,
                              tension: 0.2,
                              pointRadius: 0,
                            },
                          ],
                        }}
                        options={{
                          responsive: true,
                          plugins: { legend: { position: 'top' } },
                          scales: { y: { ticks: { callback: (v) => String(v) } } },
                        }}
                      />
                      <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '12px', marginBottom: 0, fontStyle: 'italic' }}>
                        The trend line projects each category&apos;s average monthly price growth from the 24 months before
                        January 20, 2025. It is an illustrative comparison, not a causal estimate.
                      </p>
                    </div>
                  )}
                </section>

                {/* Methodology & sources */}
                <section id="sources" style={{ marginBottom: '70px' }}>
                  <h2
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 600,
                      color: '#1e293b',
                      marginBottom: '20px',
                      paddingBottom: '10px',
                      borderBottom: '2px solid #e2e8f0',
                    }}
                  >
                    Methodology &amp; Sources
                  </h2>
                  <div style={{ background: '#f8f9fa', borderRadius: '8px', border: '1px solid #f0f0f0', padding: '24px' }}>
                    <p style={{ fontSize: '0.95rem', color: '#334155', lineHeight: 1.7, marginTop: 0 }}>
                      Price changes are computed from Federal Reserve (FRED) Consumer Price Index levels; the baseline for
                      each category is the last reading on or before January 20, 2025. Attribution figures are never our
                      own estimates — they come exclusively from the cited publications below. The &quot;pre-2025 trend&quot;
                      comparison projects each category&apos;s average monthly growth over the 24 months before the baseline
                      and is shown for context only.
                    </p>
                    <ol style={{ margin: '16px 0 0 20px', padding: 0 }}>
                      {data.estimates.map((e, i) => (
                        <li key={e.id} id={`source-${i + 1}`} style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '12px', lineHeight: 1.6 }}>
                          <a href={e.url} target="_blank" rel="noopener noreferrer" style={{ color: '#0f766e', fontWeight: 600 }}>
                            {e.title}
                          </a>{' '}
                          — {e.source}, {e.published}.
                          <br />
                          <span style={{ fontStyle: 'italic' }}>&ldquo;{e.claim}&rdquo;</span>
                        </li>
                      ))}
                    </ol>
                    <p style={{ marginTop: '16px', fontSize: '0.9rem', color: '#475569' }}>
                      Related: <a href="/research/economic-outlook" style={{ color: '#0f766e', fontWeight: 600 }}>U.S. Economic Outlook</a>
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
