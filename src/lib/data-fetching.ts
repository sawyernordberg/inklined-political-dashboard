import fs from 'fs';
import path from 'path';

/**
 * Server-side data fetching utilities for SSR
 * These functions read JSON files directly from the file system,
 * avoiding API calls during server-side rendering
 */

const getDataDir = () => path.join(process.cwd(), 'public', 'data');

export async function fetchImmigrationData() {
  try {
    const iceDataPath = path.join(getDataDir(), 'ice_detention_data.json');
    const cbpDataPath = path.join(getDataDir(), 'cbp_apprehensions_data.json');

    if (!fs.existsSync(iceDataPath) || !fs.existsSync(cbpDataPath)) {
      return null;
    }

    // Clean NaN values before parsing (same as API route)
    const iceDataRaw = fs.readFileSync(iceDataPath, 'utf8');
    const cleanedIceData = iceDataRaw.replace(/:\s*NaN/g, ': null');
    const iceData = JSON.parse(cleanedIceData);
    
    const cbpData = JSON.parse(fs.readFileSync(cbpDataPath, 'utf8'));

    // Mirror the processing done in the /api/immigration-data route so
    // server-side rendering gets the same derived fields (stateDetainment,
    // currentTotalDetainees) used by the immigration page UI.
    let stateDetainmentData: Array<{ state: string; detainees: number }> = [];
    let currentTotalDetainees = 0;

    try {
      // Get the current total detainee population from Detention FY25 sheet
      if (iceData.sheets?.['Detention FY25']?.data) {
        const detentionData = iceData.sheets['Detention FY25'].data;
        const totalRow = detentionData.find((row: Record<string, unknown>) =>
          row.Processing_Disposition === 'Total' &&
          row.Col_6 &&
          typeof row.Col_6 === 'number' &&
          row.Col_6 > 50000 &&
          row.Col_6 < 100000
        );

        if (totalRow && totalRow.Col_6) {
          currentTotalDetainees = parseFloat(String(totalRow.Col_6));
        }
      }

      // Aggregate detainees by state from Facilities FY25 sheet
      if (iceData.sheets?.['Facilities FY25']?.data) {
        const facilitiesData = iceData.sheets['Facilities FY25'].data;
        const stateTotals: { [key: string]: number } = {};

        facilitiesData.forEach((facility: Record<string, unknown>) => {
          try {
            if (
              facility.State &&
              typeof facility.State === 'string' &&
              facility.State.trim() &&
              (facility.Level_A || facility.Level_B || facility.Level_C || facility.Level_D)
            ) {
              const state = facility.State.trim();
              const levelA = parseFloat(String(facility.Level_A)) || 0;
              const levelB = parseFloat(String(facility.Level_B)) || 0;
              const levelC = parseFloat(String(facility.Level_C)) || 0;
              const levelD = parseFloat(String(facility.Level_D)) || 0;

              const totalDetainees = levelA + levelB + levelC + levelD;

              if (totalDetainees > 0) {
                if (!stateTotals[state]) {
                  stateTotals[state] = 0;
                }
                stateTotals[state] += totalDetainees;
              }
            }
          } catch {
            // Ignore malformed facility rows and continue
          }
        });

        stateDetainmentData = Object.entries(stateTotals)
          .map(([state, detainees]) => ({ state, detainees }))
          .sort((a, b) => b.detainees - a.detainees);
      }
    } catch {
      // If anything goes wrong during derived field calculation, fall back
      // to empty aggregates but still return the base ICE/CBP data.
      stateDetainmentData = [];
      currentTotalDetainees = 0;
    }

    const essentialIceData = {
      metadata: iceData.metadata || {},
      sheets: {
        'Detention FY25': {
          metadata: iceData.sheets?.['Detention FY25']?.metadata || {},
          data: iceData.sheets?.['Detention FY25']?.data?.slice(0, 100) || []
        },
        'ATD FY25 YTD': {
          metadata: iceData.sheets?.['ATD FY25 YTD']?.metadata || {},
          data: iceData.sheets?.['ATD FY25 YTD']?.data?.slice(0, 50) || []
        },
        'Facilities FY25': {
          metadata: iceData.sheets?.['Facilities FY25']?.metadata || {},
          data: iceData.sheets?.['Facilities FY25']?.data?.slice(0, 50) || []
        }
      },
      stateDetainment: stateDetainmentData,
      currentTotalDetainees
    };

    return {
      ice: essentialIceData,
      cbp: cbpData
    };
  } catch (error) {
    console.error('Error fetching immigration data:', error);
    return null;
  }
}

export async function fetchEconomicData() {
  try {
    const dataDir = getDataDir();
    
    const integratedData = JSON.parse(
      fs.readFileSync(path.join(dataDir, 'integrated_economic_dashboard.json'), 'utf8')
    );
    
    const tariffAnalysisData = JSON.parse(
      fs.readFileSync(path.join(dataDir, 'gemini_tariff_analysis.json'), 'utf8')
    );
    
    const tariffCountryData = JSON.parse(
      fs.readFileSync(path.join(dataDir, 'tariff_data_clean.json'), 'utf8')
    );
    
    const tariffData = {
      ...tariffAnalysisData,
      country_tariffs: tariffCountryData.country_tariffs || []
    };
    
    const stockData = JSON.parse(
      fs.readFileSync(path.join(dataDir, 'presidential_sp500_comparison.json'), 'utf8')
    );

    const trumpData = stockData.presidential_data?.["Donald Trump (2nd Term)"];

    return {
      integrated: integratedData,
      tariff: tariffData,
      stock: stockData,
      trumpCurrent: trumpData || null
    };
  } catch (error) {
    console.error('Error fetching economic data:', error);
    return null;
  }
}

export async function fetchPromisesData() {
  try {
    const dataDir = getDataDir();
    return JSON.parse(
      fs.readFileSync(path.join(dataDir, 'promises.json'), 'utf8')
    );
  } catch (error) {
    console.error('Error fetching promises data:', error);
    return null;
  }
}

export async function fetchFederalEmployeesData() {
  try {
    const dataDir = getDataDir();
    // Try to find the most recent file
    const files = fs.readdirSync(dataDir);
    const federalEmployeeFiles = files.filter(f => f.startsWith('federal_employees_data') && f.endsWith('.json'));
    
    // Sort by filename (newest first if timestamped) or use the base one
    federalEmployeeFiles.sort().reverse();
    const targetFile = federalEmployeeFiles[0] || 'federal_employees_data.json';
    
    return JSON.parse(
      fs.readFileSync(path.join(dataDir, targetFile), 'utf8')
    );
  } catch (error) {
    console.error('Error fetching federal employees data:', error);
    return null;
  }
}

export async function fetchSp500Data() {
  try {
    const dataDir = getDataDir();
    return JSON.parse(
      fs.readFileSync(path.join(dataDir, 'presidential_sp500_comparison.json'), 'utf8')
    );
  } catch (error) {
    console.error('Error fetching S&P 500 data:', error);
    return null;
  }
}

export async function fetchCongressData() {
  try {
    const dataDir = getDataDir();
    return JSON.parse(
      fs.readFileSync(path.join(dataDir, 'congressional_analysis.json'), 'utf8')
    );
  } catch (error) {
    console.error('Error fetching congress data:', error);
    return null;
  }
}

export async function fetchTariffData() {
  try {
    const dataDir = getDataDir();
    return JSON.parse(
      fs.readFileSync(path.join(dataDir, 'tariff_data_clean.json'), 'utf8')
    );
  } catch (error) {
    console.error('Error fetching tariff data:', error);
    return null;
  }
}

export async function fetchForeignAffairsData() {
  try {
    const dataDir = getDataDir();
    // Try the detailed version first (used by foreign-affairs page), fallback to condensed
    const detailedPath = path.join(dataDir, 'enhanced_foreign_affairs_data_detailed.json');
    const condensedPath = path.join(dataDir, 'foreign_affairs_data_condensed.json');
    
    if (fs.existsSync(detailedPath)) {
      return JSON.parse(fs.readFileSync(detailedPath, 'utf8'));
    } else if (fs.existsSync(condensedPath)) {
      return JSON.parse(fs.readFileSync(condensedPath, 'utf8'));
    }
    return null;
  } catch (error) {
    console.error('Error fetching foreign affairs data:', error);
    return null;
  }
}

