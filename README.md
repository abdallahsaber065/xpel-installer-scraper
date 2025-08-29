# XPEL Installer Scraper

A Node.js web scraper that extracts XPEL installer data from the official XPEL installer locator website. The scraper automatically loads all installer entries and exports the data to a structured CSV format with location and service information.

## 🚀 Features

- **Complete Data Extraction**: Automatically clicks "Load More" to retrieve all installer entries
- **Geocoding**: Converts coordinates to country names for accurate location data
- **Service Mapping**: Extracts all available services for each installer
- **CSV Export**: Outputs clean, structured data ready for analysis
- **Error Handling**: Robust error handling with detailed logging
- **Professional Output**: Clean, emoji-enhanced console logging

## 🛠️ Technologies Used

- **Puppeteer**: Web scraping and browser automation
- **Node.js**: Runtime environment
- **CSV Writer**: Structured data export
- **Coordinate-to-Country**: Geographic data resolution
- **Country Code Lookup**: Country name standardization

## 📦 Installation

1. Clone the repository:

    ```bash
    git clone <repository-url>
    cd xpel-installer-scraper
    ```

2. Install dependencies:

    ```bash
    npm install
    ```

## 🚀 Usage

Run the scraper:

```bash
npm start
```

The scraper will:

1. Navigate to the XPEL installer locator
2. Load all installer entries by clicking "Load More"
3. Extract installer details and coordinates
4. Resolve countries from geographic coordinates
5. Export data to `xpel_installers_nodejs.csv`

## 📊 Output Format

The CSV output includes the following columns:

- **Name of installer**: Business name
- **Address**: Full address
- **Country**: Resolved country name
- **Ultimate Fusion Ceramic Coating**: Service availability (Yes/No)
- **XPEL Paint Protection Film**: Service availability (Yes/No)
- **Prime Automotive Window Tint**: Service availability (Yes/No)
- **Vision Decorative Film**: Service availability (Yes/No)
- **Vision Security Film**: Service availability (Yes/No)
- **Vision Solar Film**: Service availability (Yes/No)

## 📈 Sample Results

The scraper successfully extracted data for 100+ installers across multiple countries including:

- United States
- Canada
- United Kingdom
- Germany
- Israel
- Netherlands
- Switzerland
- And more...

See `sample_output.csv` for an example of the output format.

## 🔧 Configuration

The scraper can be configured by modifying the `CONFIG` object in `main.js`:

```javascript
const CONFIG = {
    TARGET_URL: "https://www.xpel.com/installer-locator...",
    OUTPUT_FILE: 'xpel_installers_nodejs.csv',
    LOAD_MORE_TIMEOUT: 5000,
    PAGE_LOAD_DELAY: 2000
};
```

## 📋 Development Notes

- The scraper handles dynamic content loading
- Implements rate limiting for geocoding requests
- Uses headless Chrome for reliability
- Includes comprehensive logging for debugging
- Modular code structure for easy maintenance

## 🤝 API

The main module exports the following functions:

- `scrapeXPELInstallers()`: Main scraping function
- `saveToCSV(data, filename)`: CSV export function
- `getCountry(latitude, longitude)`: Geocoding function

## 📄 License

MIT License

## 👨‍💻 Author

**Abdallah Saber**  
Professional web scraping solution developed for data extraction and analysis purposes.

## 🔗 Portfolio

This project demonstrates:

- Advanced web scraping techniques
- Dynamic content handling
- Data processing and transformation
- Geocoding and geographic data resolution
- Professional code structure and documentation
