#!/usr/bin/env python3
"""
CBP Border Apprehensions Data Scraper

This script scrapes monthly border apprehension data from CBP's Nationwide Encounters webpage.
It extracts data for:
- Nationwide Total Apprehensions
- Southwest Border Total Apprehensions  
- Northern Border Total Apprehensions
- At Large vs At Entry breakdowns

Data source: https://www.cbp.gov/newsroom/stats/nationwide-encounters-fy2025
"""

import requests
from bs4 import BeautifulSoup
import pandas as pd
import json
import logging
from datetime import datetime
import os
from pathlib import Path
import re

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class CBPApprehensionsScraper:
    def __init__(self):
        # URLs for both old and new CBP pages
        self.new_url = "https://www.cbp.gov/newsroom/stats/nationwide-encounters-fy2025"
        self.old_url = "https://www.cbp.gov/newsroom/stats/nationwide-encounters"
        self.base_url = self.new_url  # Default for backward compatibility
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        })
        
        # Create data directory if it doesn't exist
        self.data_dir = Path('data')
        self.data_dir.mkdir(exist_ok=True)
        
    def fetch_page(self, url=None):
        """Fetch the CBP nationwide encounters webpage"""
        if url is None:
            url = self.base_url
        try:
            logger.info(f"Fetching data from {url}")
            response = self.session.get(url, timeout=30)
            response.raise_for_status()
            return response.text
        except requests.RequestException as e:
            logger.error(f"Error fetching webpage: {e}")
            raise
    
    def parse_apprehensions_table(self, html_content, url=None):
        """Parse the border apprehensions table from the HTML content
        
        Args:
            html_content: HTML content to parse
            url: URL being scraped (to determine if we should only get first row)
        """
        soup = BeautifulSoup(html_content, 'html.parser')
        
        # Look for the table containing apprehensions data
        # The table should have headers like "Monthly Totals", "Oct-24", "Nov-24", etc.
        tables = soup.find_all('table')
        
        apprehensions_data = {}
        
        # For FY2025 URL, only extract the first row of data for each category
        # to avoid blank rows that overlap with old URL data
        is_fy2025_url = url and 'fy2025' in url.lower()
        
        for table in tables:
            # Check if this is the apprehensions table by looking for key headers
            headers = table.find_all(['th', 'td'])
            header_text = [h.get_text().strip() for h in headers]
            
            # Look for indicators this is the apprehensions table
            if any('Monthly Totals' in text or 'Apprehensions' in text for text in header_text):
                logger.info("Found apprehensions table")
                
                # Extract table data
                rows = table.find_all('tr')
                
                # Parse headers (months) - look for row with month patterns
                header_row = None
                header_row_index = None
                for idx, row in enumerate(rows):
                    cells = row.find_all(['th', 'td'])
                    cell_texts = [cell.get_text().strip() for cell in cells]
                    
                    # Look for month patterns like "Oct-24", "Nov-24", "June-25", "July-25"
                    # Note: Some months are spelled out like "June" and "July"
                    month_pattern = re.compile(r'([A-Z][a-z]{2,4})-\d{2}|([A-Z][a-z]{3,4})\s+\d{2}', re.IGNORECASE)
                    if any(month_pattern.search(text) for text in cell_texts):
                        header_row = cell_texts
                        header_row_index = idx
                        break
                
                if not header_row:
                    logger.warning("Could not find header row with months")
                    continue
                
                # Find the months (skip first column which is usually the category)
                months = []
                month_abbr_map = {
                    'Jan': 'Jan', 'February': 'Feb', 'Feb': 'Feb', 'March': 'Mar', 'Mar': 'Mar',
                    'April': 'Apr', 'Apr': 'Apr', 'May': 'May', 'June': 'Jun', 'Jun': 'Jun',
                    'July': 'Jul', 'Jul': 'Jul', 'August': 'Aug', 'Aug': 'Aug',
                    'September': 'Sep', 'Sep': 'Sep', 'October': 'Oct', 'Oct': 'Oct',
                    'November': 'Nov', 'Nov': 'Nov', 'December': 'Dec', 'Dec': 'Dec'
                }
                
                for i, header in enumerate(header_row[1:], 1):
                    header_clean = header.strip()
                    # Handle formats like "Oct-24", "June-25", "July-25"
                    month_match = re.match(r'([A-Z][a-z]{2,4})-(\d{2})', header_clean)
                    if month_match:
                        month_name = month_match.group(1)
                        year = month_match.group(2)
                        # Normalize month name to 3-letter abbreviation
                        month_abbr = month_abbr_map.get(month_name, month_name[:3])
                        months.append(f"{month_abbr}-{year}")
                
                logger.info(f"Found months: {months}")
                
                # Parse data rows (skip header rows)
                # Track current main category for subcategory association
                current_main_category = None
                # Track which categories we've already found data for (for FY2025 URL)
                found_categories = set()
                
                for idx, row in enumerate(rows):
                    # Skip the header row itself
                    if idx == header_row_index:
                        continue
                    
                    cells = row.find_all(['th', 'td'])
                    if len(cells) < 2:
                        continue
                        
                    cell_texts = [cell.get_text().strip() for cell in cells]
                    category = cell_texts[0]
                    
                    # Skip header rows and empty rows
                    if not category or category in ['Monthly Totals', ''] or 'Monthly Totals' in category:
                        continue
                    
                    # Check if this is a main category (contains "Apprehensions" and not "At Large" or "At Entry")
                    is_main_category = 'Apprehensions' in category and category not in ['At Large', 'At Entry']
                    is_subcategory = category in ['At Large', 'At Entry']
                    
                    # For FY2025 URL, only extract the first row of data for each category
                    if is_fy2025_url:
                        if is_main_category:
                            # If we've already found data for this category, skip it
                            if category in found_categories:
                                logger.debug(f"Skipping duplicate row for {category} (FY2025 URL - only first row needed)")
                                continue
                        elif is_subcategory:
                            # For subcategories, check if we've already found this subcategory for the current main category
                            if current_main_category:
                                full_category_name = f"{current_main_category} - {category}"
                                if full_category_name in found_categories:
                                    logger.debug(f"Skipping duplicate subcategory row for {full_category_name} (FY2025 URL)")
                                    continue
                    
                    # Extract data for each month
                    monthly_data = {}
                    for i, month in enumerate(months):
                        if i + 1 < len(cell_texts):
                            value_text = cell_texts[i + 1].replace(',', '').strip()
                            # Handle empty cells or cells with dashes
                            if not value_text or value_text == '-' or value_text == '':
                                monthly_data[month] = None
                            else:
                                try:
                                    value = int(value_text) if value_text.replace(',', '').isdigit() else None
                                    monthly_data[month] = value
                                except (ValueError, IndexError):
                                    monthly_data[month] = None
                    
                    # Store the data if it has at least one non-null value
                    if monthly_data and any(v is not None for v in monthly_data.values()):
                        if is_main_category:
                            # This is a main category - store it and update current_main_category
                            # Only store if we haven't seen this category before (for FY2025 URL)
                            if not is_fy2025_url or category not in found_categories:
                                apprehensions_data[category] = monthly_data
                                found_categories.add(category)
                                current_main_category = category
                                logger.info(f"Parsed data for main category: {category}")
                        elif is_subcategory and current_main_category:
                            # This is a subcategory (At Large or At Entry) - store with parent context
                            full_category_name = f"{current_main_category} - {category}"
                            # Only store if we haven't seen this subcategory before (for FY2025 URL)
                            if not is_fy2025_url or full_category_name not in found_categories:
                                apprehensions_data[full_category_name] = monthly_data
                                found_categories.add(full_category_name)
                                logger.info(f"Parsed data for subcategory: {full_category_name}")
                
                break
        
        return apprehensions_data
    
    def structure_data(self, raw_data):
        """Structure the parsed data into a more organized format"""
        structured_data = {
            'metadata': {
                'source': 'U.S. Customs and Border Protection',
                'url': self.base_url,
                'scraped_at': datetime.now().isoformat(),
                'description': 'Monthly border apprehensions data by category and location'
            },
            'categories': {},
            'monthly_totals': {}
        }
        
        # Organize data by category
        # First pass: identify main categories and subcategories
        main_categories = {}
        subcategories = {}
        
        for category, monthly_data in raw_data.items():
            if ' - At Large' in category or ' - At Entry' in category:
                # This is a subcategory
                subcategories[category] = monthly_data
            elif 'Apprehensions' in category and category not in ['At Large', 'At Entry']:
                # This is a main category
                clean_category = self.clean_category_name(category)
                main_categories[clean_category] = {
                    'original_name': category,
                    'monthly_data': monthly_data,
                    'total': sum(v for v in monthly_data.values() if v is not None)
                }
        
        # Store main categories
        structured_data['categories'] = main_categories
        
        # Handle subcategories - we don't need to store them separately for now
        # since we only need the totals (main categories) for the chart
        
        # Create monthly totals summary
        if main_categories:
            # Get months from first main category
            first_category_data = next(iter(main_categories.values()))
            months = list(first_category_data['monthly_data'].keys())
            
            for month in months:
                structured_data['monthly_totals'][month] = {}
                for category_key, category_data in main_categories.items():
                    value = category_data['monthly_data'].get(month)
                    if value is not None:
                        structured_data['monthly_totals'][month][category_key] = value
        
        return structured_data
    
    def clean_category_name(self, category):
        """Clean up category names for consistency"""
        # Remove extra spaces and normalize
        cleaned = re.sub(r'\s+', ' ', category.strip())
        
        # Check if this is a subcategory (has " - At Large" or " - At Entry")
        is_subcategory = ' - At Large' in cleaned or ' - At Entry' in cleaned
        
        # Create simplified keys - prioritize main categories
        key_mappings = {
            'Nationwide Total Apprehensions': 'nationwide_total',
            'Southwest Border Total Apprehensions': 'southwest_total', 
            'Northern Border Total Apprehensions': 'northern_total'
        }
        
        # Check main categories first (but not if it's a subcategory)
        if not is_subcategory:
            for full_name, key in key_mappings.items():
                if full_name.lower() in cleaned.lower():
                    return key
        
        # Handle subcategories
        if ' - At Large' in cleaned:
            # Extract parent category
            parent = cleaned.split(' - At Large')[0].strip()
            for full_name, key in key_mappings.items():
                if full_name.lower() in parent.lower():
                    return 'at_large'  # We'll handle this separately in structure_data
        elif ' - At Entry' in cleaned:
            parent = cleaned.split(' - At Entry')[0].strip()
            for full_name, key in key_mappings.items():
                if full_name.lower() in parent.lower():
                    return 'at_entry'  # We'll handle this separately in structure_data
        
        # Default: create snake_case from the category name
        snake_case = re.sub(r'[^\w\s]', '', cleaned.lower())
        snake_case = re.sub(r'\s+', '_', snake_case)
        return snake_case
    
    def save_data(self, data):
        """Save the structured data to JSON files"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # Save main data file to public folder
        public_data_dir = Path(__file__).parent.parent.parent.parent / 'public' / 'data'
        main_file = public_data_dir / 'cbp_apprehensions_data.json'
        with open(main_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        logger.info(f"Saved main data to {main_file}")
        
        # Save timestamped backup
        backup_file = self.data_dir / f'cbp_apprehensions_{timestamp}.json'
        with open(backup_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        logger.info(f"Saved backup to {backup_file}")
        
        # Create simplified CSV for easy analysis
        self.create_csv_summary(data)
        
        return main_file
    
    def create_csv_summary(self, data):
        """Create CSV files for easy analysis"""
        if not data.get('monthly_totals'):
            return
        
        # DISABLED: No longer creating unused CSV files
        # Create monthly summary CSV
        # monthly_df = pd.DataFrame.from_dict(data['monthly_totals'], orient='index')
        # monthly_df.index.name = 'Month'
        # csv_file = self.data_dir / 'cbp_apprehensions_monthly.csv'
        # monthly_df.to_csv(csv_file)
        # logger.info(f"Saved monthly CSV to {csv_file}")
        
        # Create category trends CSV
        # categories_data = []
        # for month, month_data in data['monthly_totals'].items():
        #     for category, value in month_data.items():
        #         categories_data.append({
        #             'Month': month,
        #             'Category': category,
        #             'Apprehensions': value
        #         })
        # if categories_data:
        #     trends_df = pd.DataFrame(categories_data)
        #     trends_csv = self.data_dir / 'cbp_apprehensions_trends.csv'
        #     trends_df.to_csv(trends_csv, index=False)
        #     logger.info(f"Saved trends CSV to {trends_csv}")
    
    def merge_data(self, new_data, old_data):
        """Merge data from new URL (FY2025) with old URL (latest month), avoiding duplicates"""
        logger.info("Merging data from both URLs...")
        
        # Find the last month in new_data and first month in old_data
        new_data_months = {}
        old_data_months = {}
        
        # Get all months from new data
        for category, monthly_data in new_data.items():
            if isinstance(monthly_data, dict):
                for month, value in monthly_data.items():
                    if month not in new_data_months:
                        new_data_months[month] = []
                    new_data_months[month].append((category, value))
        
        # Get all months from old data
        for category, monthly_data in old_data.items():
            if isinstance(monthly_data, dict):
                for month, value in monthly_data.items():
                    if month not in old_data_months:
                        old_data_months[month] = []
                    old_data_months[month].append((category, value))
        
        # Sort months chronologically
        month_order = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        
        def sort_month(month_str):
            month, year = month_str.split('-')
            year_num = int('20' + year)
            month_idx = month_order.index(month)
            return (year_num, month_idx)
        
        new_sorted_months = sorted(new_data_months.keys(), key=sort_month) if new_data_months else []
        old_sorted_months = sorted(old_data_months.keys(), key=sort_month) if old_data_months else []
        
        last_new_month = new_sorted_months[-1] if new_sorted_months else None
        first_old_month = old_sorted_months[0] if old_sorted_months else None
        
        logger.info(f"New URL last month: {last_new_month}, Old URL first month: {first_old_month}")
        
        # Merge data
        merged_data = {}
        
        # Start with new data
        for category, monthly_data in new_data.items():
            if category not in merged_data:
                merged_data[category] = {}
            
            # Copy all months from new data
            for month, value in monthly_data.items():
                merged_data[category][month] = value
        
        # Add data from old URL, skipping duplicate months
        for category, monthly_data in old_data.items():
            if category not in merged_data:
                merged_data[category] = {}
            
            for month, value in monthly_data.items():
                # Only add if month doesn't exist in new data, or if it's different data
                if month not in merged_data[category] or merged_data[category][month] is None:
                    if value is not None:
                        merged_data[category][month] = value
                        logger.info(f"Added {month} data for {category} from old URL")
                elif month == last_new_month == first_old_month:
                    # Same month - prefer new data, but log if values differ
                    if merged_data[category][month] != value and value is not None:
                        logger.info(f"Duplicate month {month} for {category}: using new URL value ({merged_data[category][month]}), ignoring old URL value ({value})")
        
        return merged_data
    
    def run_scraper(self):
        """Main method to run the complete scraping process"""
        try:
            logger.info("Starting CBP apprehensions data scraper")
            
            # Fetch data from new URL (FY2025 page)
            logger.info("Fetching data from new URL (FY2025)...")
            new_html_content = self.fetch_page(self.new_url)
            new_raw_data = self.parse_apprehensions_table(new_html_content, url=self.new_url)
            
            if not new_raw_data:
                logger.warning("No apprehensions data found on new webpage")
                return False
            
            logger.info(f"Successfully parsed {len(new_raw_data)} categories from new URL")
            
            # Fetch data from old URL (latest month)
            logger.info("Fetching data from old URL (latest month)...")
            old_raw_data = {}
            try:
                old_html_content = self.fetch_page(self.old_url)
                old_raw_data = self.parse_apprehensions_table(old_html_content, url=self.old_url)
                
                if old_raw_data:
                    logger.info(f"Successfully parsed {len(old_raw_data)} categories from old URL")
                else:
                    logger.warning("No data found on old URL, continuing with new URL data only")
            except Exception as e:
                logger.warning(f"Could not fetch from old URL: {e}. Continuing with new URL data only.")
            
            # Merge data from both sources
            if old_raw_data:
                merged_raw_data = self.merge_data(new_raw_data, old_raw_data)
            else:
                merged_raw_data = new_raw_data
            
            # Structure the merged data
            structured_data = self.structure_data(merged_raw_data)
            
            # Save the data
            output_file = self.save_data(structured_data)
            
            logger.info(f"✅ CBP apprehensions data scraping completed successfully!")
            logger.info(f"📊 Data saved to: {output_file}")
            logger.info(f"📈 Total categories: {len(structured_data['categories'])}")
            logger.info(f"📅 Months covered: {len(structured_data['monthly_totals'])}")
            
            return True
            
        except Exception as e:
            logger.error(f"Error during scraping: {e}")
            import traceback
            logger.error(traceback.format_exc())
            return False

def main():
    """Run the CBP apprehensions scraper"""
    scraper = CBPApprehensionsScraper()
    success = scraper.run_scraper()
    
    if success:
        print("\n🎉 CBP apprehensions data scraping completed successfully!")
        print("📁 Check the 'data/' directory for output files:")
        print("   - cbp_apprehensions_data.json (main data - used by dashboard)")
    else:
        print("\n❌ Scraping failed. Check the logs for details.")
        exit(1)

if __name__ == "__main__":
    main()