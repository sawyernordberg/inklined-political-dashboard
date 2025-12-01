'use client';

import Link from 'next/link';
import Navigation from '../../components/Navigation';
import Header from '../../components/Header';
import ShareButton from '../../components/ShareButton';
import MobileMenuProvider from '../../components/MobileMenuProvider';
import ScrollEffects from '../../components/ScrollEffects';

// Export the interfaces for reuse
export interface BillDetail {
  bill_id: number;
  bill_number: string;
  title: string;
  partisanship: string;
  parties: string;
  sponsor_count: number;
  classification: string;
}

export interface LegislativeActivity {
  bills_introduced: number;
  bills_passed: number; // Note: Actually represents laws enacted (signed into law), not just bills passed by Congress
  bipartisan_bills: number;
  partisan_bills: number;
  unknown_partisanship_bills: number;
  days_in_session: number;
  committee_hearings: string;
  spending_authorized: string;
  calendar_days_active: number;
  last_updated: string;
  data_source: string;
  passed_bill_details: BillDetail[]; // Note: These are actually enacted laws (status 4 in LegiScan)
}

export interface CongressionalComposition {
  house: {
    republican: number;
    democratic: number;
    independent: number;
    total: number;
  };
  senate: {
    republican: number;
    democratic: number;
    independent: number;
    total: number;
  };
  last_updated: string;
}

export interface HistoricalProductivityComparison {
  [key: string]: {
    congress_number: number;
    years: string;
    target_calendar_days: number;
    start_date: string;
    bills_passed_in_timeframe: number;
    is_current: boolean;
    data_source: string;
    bipartisan_bills?: number;
    partisan_bills?: number;
    unknown_partisanship_bills?: number;
  } | {
    total_congresses_analyzed: number;
    current_congress_rank: number;
    best_performer: number[];
    worst_performer: number[];
    comparison_timeframe_days: number;
    note: string;
  };
}

export interface CongressData {
  metadata: {
    generated_at: string;
    congress_session: number;
    data_sources: string[];
    api_status: string;
    api_key_source: string;
    analysis_type: string;
    partisanship_analysis: string;
  };
  congressional_composition: CongressionalComposition;
  legislative_activity: LegislativeActivity;
  historical_productivity_comparison: HistoricalProductivityComparison;
}

interface CongressPageClientProps {
  data: CongressData;
}

export default function CongressPageClient({ data }: CongressPageClientProps) {
  // Calculate majorities (independents count as minority)
  const house = data.congressional_composition.house;
  const senate = data.congressional_composition.senate;
  const houseMajority = house.republican > (house.democratic + house.independent) ? 'Republican' : 'Democratic';
  const houseMargin = Math.abs(house.republican - (house.democratic + house.independent));
  const senateMajority = senate.republican > (senate.democratic + senate.independent) ? 'Republican' : 'Democratic';
  const senateMargin = Math.abs(senate.republican - (senate.democratic + senate.independent));

  // Calculate enactment rate (laws enacted / bills introduced)
  const enactmentRate = data.legislative_activity.bills_introduced > 0 ? 
    ((data.legislative_activity.bills_passed / data.legislative_activity.bills_introduced) * 100).toFixed(1) : '0.0';

  // Calculate partisan breakdown of enacted laws
  // Note: bills_passed in the data actually represents laws enacted (bills signed into law)
  const totalEnacted = data.legislative_activity.bills_passed || 0;
  const bipartisanEnacted = data.legislative_activity.bipartisan_bills || 0;
  const partisanEnacted = data.legislative_activity.partisan_bills || 0;
  
  // Calculate percentages for the split bar (of enacted laws)
  const bipartisanPercent = totalEnacted > 0 ? ((bipartisanEnacted / totalEnacted) * 100) : 0;
  const partisanPercent = totalEnacted > 0 ? ((partisanEnacted / totalEnacted) * 100) : 0;
  
  // Derive session start date text from historical comparison (current congress entry)
  const currentCongressKey = String(data.metadata.congress_session);
  const sessionStartIso = (data.historical_productivity_comparison as any)?.[currentCongressKey]?.start_date as string | undefined;
  const sessionStartText = sessionStartIso 
    ? new Date(sessionStartIso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
    : 'Session Start';

  return (
    <MobileMenuProvider>
      {({ isMobileMenuOpen, toggleMobileMenu }) => (
        <>
          <Header breadcrumb={{
            items: [
              { label: 'Home', href: '/' },
              { label: 'Congressional Breakdown' }
            ]
          }} onMobileMenuToggle={toggleMobileMenu} isMobileMenuOpen={isMobileMenuOpen} />

          <style jsx global>{`
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }

            /* Fade-in Animation Styles */
            .section {
              opacity: 0;
              transform: translateY(20px);
              transition: all 0.25s ease-out;
            }
            .section.fade-in {
              opacity: 1;
              transform: translateY(0);
            }

            .scroll-indicator {
              position: fixed;
              top: 0;
              left: 0;
              width: 100%;
              height: 2px;
              background: #f0f0f0;
              z-index: 1000;
            }

            .scroll-progress {
              height: 100%;
              background: #333;
              width: 0%;
              transition: width 0.1s ease;
            }

            /* Typography */
            body {
              font-family: system-ui, 'Segoe UI', Arial, 'Helvetica Neue', sans-serif;
              color: #333;
              background: #fff;
              line-height: 1.6;
              min-height: 100vh;
            }

            h1, h2, h3, .section-header h2 {
              font-family: Georgia, 'Times New Roman', serif;
              color: #111;
              font-weight: 400;
              letter-spacing: 0.01em;
            }

            /* Layout & Spacing */
            .container {
              max-width: 1200px;
              margin: 0 auto;
              padding: 40px 20px;
            }

            .page-header {
              text-align: center;
              margin-bottom: 80px;
              padding: 60px 0;
            }

            .page-header h1 {
              font-size: 2.5rem;
              color: #1a1a1a;
              margin-bottom: 20px;
              font-weight: 400;
              letter-spacing: -0.5px;
            }

            .page-header p {
              font-size: 1.1rem;
              color: #666;
              max-width: 800px;
              margin: 0 auto;
              font-style: italic;
            }

            .page-header .metadata {
              margin-top: 30px;
              font-size: 0.9rem;
              color: #888;
            }

            .section {
              margin-bottom: 70px;
              padding-bottom: 30px;
              border-bottom: 1px solid #f0f0f0;
            }

            .section-header {
              text-align: center;
              margin-bottom: 40px;
              border-bottom: none;
              padding-bottom: 0;
            }

            .section-header h2 {
              font-size: 2rem;
              color: #1a1a1a;
              margin-bottom: 15px;
              font-weight: 300;
              letter-spacing: -0.3px;
            }

            .section-header .section-description {
              font-size: 1rem;
              color: #888;
              font-style: italic;
            }

            /* Congressional Composition Styles */
            .composition-overview {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 40px;
              margin-bottom: 40px;
            }

            .chamber-section {
              background: #f8f9fa;
              border-radius: 12px;
              padding: 30px;
              border: 1px solid #e5e7eb;
            }

            .chamber-header {
              text-align: center;
              margin-bottom: 25px;
            }

            .chamber-title {
              font-size: 1.5rem;
              font-weight: 600;
              color: #1e293b;
              margin-bottom: 8px;
              font-family: Georgia, 'Times New Roman', serif;
            }

            .chamber-total {
              font-size: 0.9rem;
              color: #64748b;
              font-weight: 500;
            }

            .party-breakdown {
              display: flex;
              flex-direction: column;
              gap: 15px;
            }

            .party-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px 16px;
              background: white;
              border-radius: 8px;
              border-left: 4px solid transparent;
            }

            .party-item.republican {
              border-left-color: #dc2626;
            }

            .party-item.democratic {
              border-left-color: #3b82f6;
            }

            .party-item.independent {
              border-left-color: #6b7280;
            }

            .party-name {
              font-weight: 600;
              color: #1e293b;
            }

            .party-count {
              font-size: 1.3rem;
              font-weight: 700;
              color: #1e293b;
            }

            .majority-indicator {
              text-align: center;
              margin-top: 20px;
              padding: 12px;
              background: #e6f7f6;
              border-radius: 8px;
              border: 1px solid #0d9488;
            }

            .majority-text {
              font-weight: 600;
              color: #0d9488;
              font-size: 0.95rem;
            }

            /* Legislative Activity Styles */
            .activity-dashboard {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 30px;
              margin-bottom: 40px;
            }

            .activity-metric {
              background: white;
              border-radius: 12px;
              padding: 30px;
              border: 1px solid #e5e7eb;
              box-shadow: 0 2px 8px rgba(0,0,0,0.05);
              text-align: center;
            }

            .metric-number {
              font-size: 2.5rem;
              font-weight: 700;
              color: #0d9488;
              margin-bottom: 10px;
            }

            .metric-label {
              font-size: 1rem;
              color: #64748b;
              font-weight: 500;
              margin-bottom: 8px;
            }

            .metric-detail {
              font-size: 0.85rem;
              color: #9ca3af;
            }

            /* Progress Tracking Styles */
            .progress-tracking {
              background: #f8fafc;
              border-radius: 12px;
              padding: 30px;
              margin: 30px 0;
              border: 1px solid #e2e8f0;
            }

            .progress-header {
              text-align: center;
              margin-bottom: 25px;
            }

            .progress-title {
              font-size: 1.4rem;
              font-weight: 600;
              color: #1e293b;
              margin-bottom: 8px;
              font-family: Georgia, 'Times New Roman', serif;
            }

            .progress-bars {
              display: flex;
              flex-direction: column;
              gap: 20px;
              margin-bottom: 20px;
            }

            .progress-item {
              display: flex;
              align-items: center;
              gap: 20px;
            }

            .progress-label {
              font-size: 1rem;
              font-weight: 500;
              color: #374151;
              min-width: 120px;
            }

            .progress-bar-container {
              flex: 1;
              height: 20px;
              background: #e5e7eb;
              border-radius: 10px;
              overflow: hidden;
              position: relative;
            }

            .progress-bar {
              height: 100%;
              border-radius: 10px;
              transition: width 0.8s ease;
              min-width: 16px;
            }

            .progress-bar.bills-passed {
              background: #0d9488;
            }

            .progress-percentage {
              font-size: 0.9rem;
              color: #64748b;
              font-weight: 500;
              min-width: 60px;
              text-align: right;
            }

            .split-bar {
              display: flex;
              flex: 1;
              background: #e5e7eb;
              height: 20px;
              border-radius: 10px;
              overflow: hidden;
            }

            .split-bar .progress-bar {
              min-width: 16px;
              border-radius: 0;
              height: 100%;
            }

            .split-bar .progress-bar:first-child {
              border-radius: 10px 0 0 10px;
            }

            .split-bar .progress-bar:last-child {
              border-radius: 0 10px 10px 0;
            }

            .split-bar .progress-bar.bipartisan-split {
              background: #059669;
            }

            .split-bar .progress-bar.partisan-split {
              background: #dc2626;
            }

            /* Historical Ranking Styles */
            .ranking-container {
              background: #f8fafc;
              border-radius: 12px;
              padding: 30px;
              border: 1px solid #e2e8f0;
            }

            .ranking-header {
              text-align: center;
              margin-bottom: 30px;
            }

            .ranking-title {
              font-size: 1.4rem;
              font-weight: 600;
              color: #1e293b;
              margin-bottom: 8px;
              font-family: Georgia, 'Times New Roman', serif;
            }

            .ranking-subtitle {
              font-size: 1rem;
              color: #64748b;
            }

            .ranking-list {
              background: white;
              border-radius: 8px;
              padding: 20px;
              border: 1px solid #e5e7eb;
            }

            .ranking-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px 15px;
              border: 1px solid #e5e7eb;
              border-radius: 6px;
              margin-bottom: 10px;
              background: white;
            }

            .ranking-item.current {
              background: #e6f7f6;
              border: 2px solid #0d9488;
              font-weight: 600;
            }

            .ranking-position {
              display: flex;
              align-items: center;
              gap: 15px;
            }

            .ranking-number {
              width: 30px;
              height: 30px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 0.8rem;
              font-weight: 600;
              color: white;
            }

            .ranking-number.gold {
              background: #fbbf24;
            }

            .ranking-number.silver {
              background: #9ca3af;
            }

            .ranking-number.bronze {
              background: #d97706;
            }

            .ranking-number.other {
              background: #e5e7eb;
              color: #6b7280;
            }

            .ranking-congress {
              font-size: 1rem;
              color: #1e293b;
            }

            .ranking-current {
              font-size: 0.8rem;
              color: #0d9488;
              font-weight: 600;
            }

            .ranking-bills {
              font-size: 1rem;
              font-weight: 600;
              color: #1e293b;
            }

            /* Responsive Design */
            @media (max-width: 1024px) {
              .composition-overview {
                grid-template-columns: 1fr;
                gap: 30px;
              }
              
              .activity-dashboard {
                grid-template-columns: 1fr 1fr;
                gap: 25px;
              }
            }

            @media (max-width: 768px) {
              .activity-dashboard {
                grid-template-columns: 1fr;
              }
              
              .container {
                padding: 20px 10px;
              }

              .footer-content-wrapper {
                flex-direction: column !important;
                align-items: flex-start !important;
                gap: 1.5rem !important;
              }

              .footer-nav-wrapper {
                flex-direction: column !important;
                align-items: flex-start !important;
                gap: 1rem !important;
              }
            }

            /* Dropdown hover effects */
            .dropdown-parent:hover .dropdown-menu {
              display: block !important;
            }
            
            /* Dropdown link hover effects */
            .dropdown-parent:hover .dropdown-menu a:hover {
              background: #f8f9fa;
              color: #0d9488;
              padding-left: 2rem;
            }
            
            /* Dropdown arrow effects */
            .dropdown-parent:hover .dropdown-menu a::before {
              content: "→";
              opacity: 1;
              margin-right: 0.5rem;
            }
          `}</style>

          <ScrollEffects />

          <Navigation currentPath="/congress" isMobileMenuOpen={isMobileMenuOpen} onMobileMenuToggle={toggleMobileMenu}>
            <main role="main">
              <div className="container">
                {/* Header Content */}
                <header className="page-header" style={{ position: 'relative' }}>
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    right: '0',
                    zIndex: 10
                  }}>
                    <ShareButton
                      title="119th Congress Analysis"
                      description="Comprehensive analysis of congressional composition, legislative productivity, and historical performance during the 2025-2026 session"
                      url="https://theinklined.com/congress"
                    />
                  </div>
                  <h1>119th Congress Analysis</h1>
                  <p>Comprehensive analysis of congressional composition, legislative productivity, and historical performance during the 2025-2026 session</p>
                  <div className="metadata">
                    <span>Comprehensive legislative tracking</span>
                  </div>
                </header>

                {/* Congressional Composition */}
                <section className="section" aria-labelledby="composition-heading">
                  <div className="section-header">
                    <h2 id="composition-heading">Congressional Composition</h2>
                    <div className="section-description">Current party breakdown and control dynamics</div>
                  </div>
                  <div className="composition-overview">
                    <div className="chamber-section">
                      <div className="chamber-header">
                        <div className="chamber-title">House of Representatives</div>
                        <div className="chamber-total">Total Members: {house.total}</div>
                      </div>
                      <div className="party-breakdown">
                        <div className="party-item republican">
                          <span className="party-name">Republican</span>
                          <span className="party-count">{house.republican}</span>
                        </div>
                        <div className="party-item democratic">
                          <span className="party-name">Democratic</span>
                          <span className="party-count">{house.democratic}</span>
                        </div>
                        <div className="party-item independent">
                          <span className="party-name">Independent</span>
                          <span className="party-count">{house.independent}</span>
                        </div>
                      </div>
                      <div className="majority-indicator">
                        <div className="majority-text">{houseMajority} Majority (+{houseMargin})</div>
                      </div>
                    </div>

                    <div className="chamber-section">
                      <div className="chamber-header">
                        <div className="chamber-title">U.S. Senate</div>
                        <div className="chamber-total">Total Members: {senate.total}</div>
                      </div>
                      <div className="party-breakdown">
                        <div className="party-item republican">
                          <span className="party-name">Republican</span>
                          <span className="party-count">{senate.republican}</span>
                        </div>
                        <div className="party-item democratic">
                          <span className="party-name">Democratic</span>
                          <span className="party-count">{senate.democratic}</span>
                        </div>
                        <div className="party-item independent">
                          <span className="party-name">Independent</span>
                          <span className="party-count">{senate.independent}</span>
                        </div>
                      </div>
                      <div className="majority-indicator">
                        <div className="majority-text">{senateMajority} Majority (+{senateMargin})</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Legislative Activity */}
                <section className="section" aria-labelledby="activity-heading">
                  <div className="section-header">
                    <h2 id="activity-heading">Legislative Activity Dashboard</h2>
                    <div className="section-description">Real-time tracking of bills, partisan dynamics, and session productivity</div>
                  </div>
                  
                  <div className="activity-dashboard">
                    <div className="activity-metric">
                      <div className="metric-number">{data.legislative_activity.bills_introduced.toLocaleString()}</div>
                      <div className="metric-label">Bills Introduced</div>
                      <div className="metric-detail">Total introduced this session</div>
                    </div>
                    
                    <div className="activity-metric">
                      <div className="metric-number">{data.legislative_activity.bills_passed}</div>
                      <div className="metric-label">Laws Enacted</div>
                      <div className="metric-detail">Enacted in the 119th Congress</div>
                    </div>
                    
                    <div className="activity-metric">
                      <div className="metric-number">{data.legislative_activity.calendar_days_active}</div>
                      <div className="metric-label">Days Since Session Start</div>
                      <div className="metric-detail">Since {sessionStartText}</div>
                    </div>
                  </div>

                  <div className="progress-tracking">
                    <div className="progress-header">
                      <div className="progress-title">Legislative Progress Tracking</div>
                    </div>
                    <div className="progress-bars">
                      {/* Removed the enacted vs introduced slider per request; keeping partisan breakdown only */}
                      
                      <div className="progress-item">
                        <div className="progress-label">Partisan Breakdown</div>
                        <div className="split-bar">
                          <div className="progress-bar bipartisan-split" style={{ width: `${bipartisanPercent}%` }}></div>
                          <div className="progress-bar partisan-split" style={{ width: `${partisanPercent}%` }}></div>
                        </div>
                        <div className="progress-percentage">{bipartisanEnacted} bipartisan, {partisanEnacted} partisan</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Historical Productivity Comparison */}
                <section className="section" aria-labelledby="historical-heading">
                  <div className="section-header">
                    <h2 id="historical-heading">Historical Productivity Ranking</h2>
                    <div className="section-description">How the 119th Congress compares to previous sessions in legislative output</div>
                  </div>
                  
                  <div className="ranking-container">
                    <div className="ranking-header">
                      <div className="ranking-title">Congressional Productivity Leaderboard</div>
                      <div className="ranking-subtitle">Based on laws enacted in the first {data.historical_productivity_comparison.summary.comparison_timeframe_days} calendar days</div>
                    </div>
                    
                    <div className="ranking-list">
                      {Object.entries(data.historical_productivity_comparison)
                        .filter(([key]) => key !== 'summary')
                        .sort(([,a], [,b]) => {
                          const aData = a as { bills_passed_in_timeframe: number };
                          const bData = b as { bills_passed_in_timeframe: number };
                          return bData.bills_passed_in_timeframe - aData.bills_passed_in_timeframe;
                        })
                        .map(([congress, congressData], index) => {
                          const data = congressData as { bills_passed_in_timeframe: number };
                          return (
                            <div key={congress} className={`ranking-item ${congress === '119' ? 'current' : ''}`}>
                              <div className="ranking-position">
                                <div className={`ranking-number ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : 'other'}`}>
                                  {index + 1}
                                </div>
                                <div>
                                  <div className="ranking-congress">{congress}th Congress</div>
                                  {congress === '119' && <div className="ranking-current">(Current)</div>}
                                </div>
                              </div>
                              <div className="ranking-bills">{data.bills_passed_in_timeframe} laws</div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </section>

                {/* Data Source */}
                <div style={{
                  marginTop: '80px',
                  padding: '20px',
                  background: '#f8f9fa',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  color: '#666'
                }}>
                  <strong>Data Source:</strong> {data.metadata.data_sources.join(', ')} | 
                  <strong>Last Updated:</strong> {new Date(data.metadata.generated_at).toLocaleDateString()} | 
                  <strong>Analysis Type:</strong> {data.metadata.analysis_type}
                </div>
              </div>
            </main>

            {/* Footer */}
            <footer style={{
              background: '#1a1a1a',
              color: '#ffffff',
              padding: '3rem 0 2rem 0',
              marginTop: '4rem'
            }}>
              <div style={{
                maxWidth: '1400px',
                margin: '0 auto',
                padding: '0 2rem',
                textAlign: 'center'
              }}>
                <div className="footer-content-wrapper" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '2rem'
                }}>
                  <Link href="/" style={{
                    fontSize: '2rem',
                    fontWeight: '800',
                    textDecoration: 'none',
                    color: '#ffffff',
                    letterSpacing: '0.08em',
                    fontFamily: 'Georgia, Times New Roman, serif',
                    textTransform: 'uppercase'
                  }}>
                    In<span style={{ color: '#0d9488', fontWeight: '900' }}>k</span>lined<span style={{ color: '#0d9488', fontWeight: '900' }}>.</span>
                  </Link>
                  <div className="footer-nav-wrapper" style={{
                    display: 'flex',
                    gap: '2rem',
                    alignItems: 'center'
                  }}>
                    <Link href="/transparency">Transparency</Link>
                    <Link href="/about">About</Link>
                    <Link href="/contact">Contact</Link>
                  </div>
                </div>
                <div style={{
                  borderTop: '1px solid #333333',
                  paddingTop: '1.5rem',
                  fontSize: '0.9rem',
                  color: '#888888'
                }}>
                  <p>&copy; 2025 Inklined. All rights reserved. | Political analysis and data transparency.</p>
                </div>
              </div>
            </footer>
          </Navigation>
        </>
      )}
    </MobileMenuProvider>
  );
}

