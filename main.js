/**
 * XPEL Installer Scraper
 * 
 * A professional web scraper that extracts XPEL installer data from the official
 * XPEL installer locator website. Features automatic pagination, geocoding,
 * and structured CSV export.
 * 
 * @author Abdallah Saber
 * @version 1.0.0
 * 2025-02-15
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const csvWriter = require('csv-writer').createObjectCsvWriter;
const coordinateToCountry = require('coordinate_to_country');
const countryLookup = require('country-code-lookup');

// Configuration
const CONFIG = {
    TARGET_URL: "https://www.xpel.com/installer-locator?srsltid=AfmBOoquw-8XwZFuZ2pE05Ir6DworTiMJBWwNmTi415uaxhkr3JhztxN",
    OUTPUT_FILE: 'xpel_installers_nodejs.csv',
    LOAD_MORE_TIMEOUT: 5000,
    PAGE_LOAD_DELAY: 2000
};

/**
 * Gets country name from coordinates using coordinate_to_country and country-code-lookup
 * @param {number} latitude - The latitude coordinate
 * @param {number} longitude - The longitude coordinate
 * @returns {string} The country name or 'N/A' if not found
 */
function getCountry(latitude, longitude) {
    console.log(`🌍 Getting country for coordinates: ${latitude}, ${longitude}`);
    
    try {
        // Get country code using coordinate_to_country
        const countryCode = String(coordinateToCountry(latitude, longitude));
        
        if (!countryCode) {
            console.log('❌ No country code found');
            return 'N/A';
        }
        
        // Get country name using country-code-lookup
        try {
            const countryInfo = countryLookup.byIso(countryCode);
            
            if (countryInfo) {
                console.log(`✅ Found country: ${countryInfo.country}`);
                return countryInfo.country;
            } else {
                console.log(`❌ No country information found for code: ${countryCode}`);
                return 'N/A';
            }
        } catch (lookupError) {
            console.error(`❌ Error in country lookup: ${lookupError.message}`);
            return 'N/A';
        }
    } catch (error) {
        console.error(`❌ Error in getCountry function: ${error.message}`);
        return 'N/A';
    }
}

/**
 * Clicks the "Load More" button until all entries are loaded
 * @param {Page} page - Puppeteer page object
 */
async function loadAllEntries(page) {
    console.log("🔄 Starting to load all installer entries...");
    let loadMoreVisible = true;
    let clickCount = 0;
    
    while (loadMoreVisible) {
        // Check if the button exists and is visible
        const loadMoreButton = await page.evaluate(() => {
            const button = document.querySelector('.btn.btn-tertiary.pagination-load-more');
            return button && button.offsetParent !== null;
        });
        
        if (loadMoreButton) {
            try {
                clickCount++;
                console.log(`🔄 Clicking 'Load More' button (${clickCount})...`);
                await page.click('.btn.btn-tertiary.pagination-load-more');
                
                // Wait for new content to load
                await page.waitForFunction(
                    `document.querySelectorAll('.installer-card').length > ${clickCount * 10}`,
                    { timeout: CONFIG.LOAD_MORE_TIMEOUT }
                ).catch(() => console.log('⏰ Timeout reached while waiting for new cards'));
                
                // Additional delay to ensure content is fully loaded
                await new Promise(resolve => setTimeout(resolve, CONFIG.PAGE_LOAD_DELAY));
                
            } catch (clickError) {
                console.log(`❌ Failed to click 'Load More' button: ${clickError.message}`);
                loadMoreVisible = false;
            }
        } else {
            console.log("✅ 'Load More' button is no longer visible. All entries loaded.");
            loadMoreVisible = false;
        }
    }
}

/**
 * Extracts installer data from the page
 * @param {Page} page - Puppeteer page object
 * @returns {Array} Array of installer data
 */
async function extractInstallerData(page) {
    return await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('.installer-card'));
        console.log(`Found ${cards.length} installer cards`);
        
        return cards.map((card) => {
            // Extract installer name
            const nameElement = card.querySelector('.location-name');
            const name = nameElement ? nameElement.textContent.trim() : 'N/A';

            // Extract address
            const addressElement = card.querySelector('.location-information > p');
            const address = addressElement ? addressElement.textContent.trim() : 'N/A';

            // Extract products offered
            let productsOffered = [];
            const productsCollapseButton = card.querySelector('.collapse-heading');
            if (productsCollapseButton) {
                // Trigger the collapse to show products
                productsCollapseButton.click();
                
                // Wait a moment for the content to expand
                setTimeout(() => {
                    const productsContent = card.querySelector('.collapse-content');
                    if (productsContent) {
                        const productTags = productsContent.querySelectorAll('.tag');
                        productsOffered = Array.from(productTags).map(tag => tag.textContent.trim());
                    }
                }, 100);
            }

            // Extract coordinates from Google Maps link
            let coordinates = null;
            const directionsLink = card.querySelector('a.btn.button[href*="google.com/maps/dir"]');
            if (directionsLink) {
                const href = directionsLink.getAttribute('href');
                const match = href.match(/destination=([\d\.-]+),([\d\.-]+)/);
                if (match) {
                    coordinates = {
                        latitude: parseFloat(match[1]),
                        longitude: parseFloat(match[2])
                    };
                }
            }

            return {
                name,
                address,
                products: productsOffered,
                country_coords: coordinates
            };
        });
    });
}

/**
 * Geocodes coordinates to country names for all installers
 * @param {Array} installers - Array of installer data
 * @returns {Array} Array of installers with country information
 */
async function geocodeCountries(installers) {
    console.log(`🌍 Starting geocoding for ${installers.length} installers...`);
    let completed = 0;
    
    for (const installer of installers) {
        if (installer.country_coords) {
            const { latitude, longitude } = installer.country_coords;
            installer.country = getCountry(latitude, longitude);
        } else {
            console.log(`❌ No coordinates available for "${installer.name}"`);
            installer.country = 'N/A';
        }
        
        delete installer.country_coords; // Remove coordinates as they are no longer needed
        completed++;
        console.log(`📊 Progress: ${completed}/${installers.length} (${Math.round(completed/installers.length*100)}%)`);
    }
    
    console.log("✅ Geocoding completed for all installers");
    return installers;
}

/**
 * Formats installer data for CSV export
 * @param {Array} installers - Array of installer data
 * @returns {Array} Array of formatted installer data
 */
function formatInstallerData(installers) {
    console.log("📋 Formatting installer data for CSV export...");
    const formattedData = installers.map(installer => ({
        'Name of installer': installer.name,
        'Address': installer.address,
        'Country': installer.country,
        'Ultimate Fusion Ceramic Coating': installer.products.includes('Ultimate Fusion™ Ceramic Coating') ? 'Yes' : 'No',
        'XPEL Paint Protection Film': installer.products.includes('XPEL Paint Protection Film') ? 'Yes' : 'No',
        'Prime Automotive Window Tint': installer.products.includes('Prime™ Automotive Window Tint') ? 'Yes' : 'No',
        'Vision Decorative Film': installer.products.includes('Vision Decorative Film') ? 'Yes' : 'No',
        'Vision Security Film': installer.products.includes('Vision Security Film') ? 'Yes' : 'No',
        'Vision Solar Film': installer.products.includes('Vision Solar Film') ? 'Yes' : 'No',
    }));
    console.log(`✅ Formatted ${formattedData.length} installer records`);
    return formattedData;
}

/**
 * Main scraping function that orchestrates the entire process
 * @returns {Array} Array of formatted installer data
 */
async function scrapeXPELInstallers() {
    console.log("🚀 Starting XPEL installer scraper...");
    const browser = await puppeteer.launch({ headless: "new" });
    console.log("✅ Browser launched");
    const page = await browser.newPage();
    console.log("✅ New page created");

    try {
        console.log(`🌐 Navigating to ${CONFIG.TARGET_URL}...`);
        await page.goto(CONFIG.TARGET_URL, { waitUntil: 'networkidle2' });
        console.log("✅ Page loaded successfully");

        console.log("⏳ Waiting for installer cards to load...");
        await page.waitForSelector('.installer-card');
        console.log("✅ Installer cards found");
        
        // Load all entries by clicking "Load More" button
        await loadAllEntries(page);
        
        console.log("📊 Extracting installer data from page...");
        const installersData = await extractInstallerData(page);

        console.log(`✅ Extracted data for ${installersData.length} installers`);
        await browser.close();
        console.log("✅ Browser closed");

        console.log("🌍 Starting geocoding process...");
        const geocodedInstallers = await geocodeCountries(installersData);
        console.log("✅ Geocoding completed");
        
        console.log("📋 Formatting installer data for CSV export...");
        const formattedInstallers = formatInstallerData(geocodedInstallers);
        console.log("✅ Data formatting completed");
        
        return formattedInstallers;

    } catch (error) {
        console.error("❌ Scraping failed:", error);
        await browser.close();
        console.log("🔄 Browser closed due to error");
        return [];
    }
}

/**
 * Saves data to CSV file
 * @param {Array} data - Array of installer data
 * @param {string} filename - Output filename
 */
async function saveToCSV(data, filename = CONFIG.OUTPUT_FILE) {
    if (!data || data.length === 0) {
        console.log("❌ No data to save to CSV.");
        return;
    }

    console.log(`💾 Saving ${data.length} records to CSV...`);
    const csvFields = Object.keys(data[0]);
    const csvOptions = {
        path: filename,
        header: csvFields.map(field => ({ id: field, title: field })),
    };
    const csv = csvWriter(csvOptions);

    try {
        await csv.writeRecords(data);
        console.log(`✅ Data successfully saved to ${filename}`);
    } catch (err) {
        console.error('❌ Error saving CSV:', err);
    }
}

/**
 * Main execution function
 */
async function main() {
    console.log("🎯 Starting XPEL installer scraping process");
    console.log("═".repeat(50));
    
    const startTime = Date.now();
    const installers = await scrapeXPELInstallers();
    const endTime = Date.now();
    
    console.log("═".repeat(50));
    console.log(`🎉 Scraping complete! Found ${installers.length} installers.`);
    console.log(`⏱️  Total execution time: ${Math.round((endTime - startTime) / 1000)}s`);
    
    if (installers.length > 0) {
        console.log("💾 Saving data to CSV...");
        await saveToCSV(installers);
        console.log("🎊 Process completed successfully!");
    } else {
        console.log("❌ No installer data scraped, skipping CSV export.");
    }
}

// Execute the main function
if (require.main === module) {
    main().catch(console.error);
}

module.exports = {
    scrapeXPELInstallers,
    saveToCSV,
    getCountry
};
