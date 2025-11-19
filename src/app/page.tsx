import type { Metadata } from 'next';
import HomePageClient from '../components/HomePageClient';
import {
  fetchImmigrationData,
  fetchEconomicData,
  fetchPromisesData,
  fetchFederalEmployeesData,
  fetchSp500Data,
  fetchCongressData,
} from '../lib/data-fetching';

export const metadata: Metadata = {
  title: 'The Inklined - Political Dashboard Hub',
  description: 'The Inklined provides comprehensive US government data analysis, Trump administration tracking, immigration enforcement statistics, economic indicators, and campaign promises monitoring. Your source for federal government transparency and political accountability.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'The Inklined - Political Dashboard Hub',
    description: 'The Inklined provides comprehensive US government data analysis, Trump administration tracking, immigration enforcement statistics, economic indicators, and campaign promises monitoring.',
    url: 'https://theinklined.com',
    siteName: 'The Inklined',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Inklined Political Dashboard',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Inklined - Political Dashboard Hub',
    description: 'The Inklined provides comprehensive US government data analysis, Trump administration tracking, immigration enforcement statistics, economic indicators, and campaign promises monitoring.',
    images: ['/og-image.png'],
    creator: '@inklined',
  },
};

/**
 * Homepage - Server Component for SEO
 * All data is fetched on the server and passed to the client component
 * This ensures search engines can crawl all content
 */
export default async function Home() {
  // Fetch all data in parallel on the server
  const [
    immigrationData,
    economicData,
    promisesData,
    federalEmployeesData,
    sp500Data,
    congressData,
  ] = await Promise.all([
    fetchImmigrationData(),
    fetchEconomicData(),
    fetchPromisesData(),
    fetchFederalEmployeesData(),
    fetchSp500Data(),
    fetchCongressData(),
  ]);

  return (
    <HomePageClient
      sp500Data={sp500Data}
      economicData={economicData}
      federalEmployeesData={federalEmployeesData}
      promisesData={promisesData}
      immigrationData={immigrationData}
      congressData={congressData}
    />
  );
}
