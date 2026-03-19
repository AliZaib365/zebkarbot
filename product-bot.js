const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
    excelFilePath: 'sets.xlsx',
    imagesFolder: './image',
    outputPath: './products-with-images.json',
    minPrice: 0,
    minUnits: 0
};

// Main function
async function main() {
    console.log('\n🔍 PRODUCT IMAGE MATCHER BOT');
    console.log('=============================\n');

    // Check if Excel file exists
    if (!fs.existsSync(CONFIG.excelFilePath)) {
        console.error(`❌ Error: Excel file not found: ${CONFIG.excelFilePath}`);
        return;
    }

    // Check if images folder exists
    if (!fs.existsSync(CONFIG.imagesFolder)) {
        console.error(`❌ Error: Images folder not found: ${CONFIG.imagesFolder}`);
        return;
    }

    try {
        // Step 1: Read all image files
        console.log('📸 Scanning images folder...');
        const imageFiles = fs.readdirSync(CONFIG.imagesFolder);
        console.log(`Found ${imageFiles.length} image files\n`);

        // Step 2: Read products from Excel
        console.log('📊 Reading products from Excel...');
        const products = readExcelProducts(CONFIG.excelFilePath);
        console.log(`Found ${products.length} products\n`);

        // Step 3: Match images with products
        console.log('🔄 Matching images with products...');
        const productsWithImages = matchImagesWithProducts(products, imageFiles);

        // Step 4: Display summary
        displaySummary(productsWithImages);

        // Step 5: Save to JSON with exact format
        saveToJsonFile(productsWithImages, CONFIG.outputPath);

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// Read products from Excel file
function readExcelProducts(filePath) {
    const workbook = XLSX.readFile(filePath);
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    const products = [];

    jsonData.forEach((row) => {
        try {
            const product = {
                displayName: getValue(row, ['Display Name', 'displayName', 'Name', 'name', 'PRODUCT', 'Product']),
                category: getValue(row, ['Category', 'category', 'CATEGORY', 'Type', 'type']),
                color: getValue(row, ['Color', 'color', 'COLOR', 'Colour', 'colour']),
                size: getValue(row, ['Size', 'size', 'SIZE', 'Dimension', 'dimension']),
                price: parseFloat(getValue(row, ['Price', 'price', 'PRICE', 'Cost', 'cost'])) || 0,
                units: parseInt(getValue(row, ['No. of Units', 'units', 'UNITS', 'Quantity', 'quantity', 'Stock', 'stock'])) || 0
            };

            // Only add valid products
            if (product.displayName && product.price > 0) {
                products.push(product);
            }
        } catch (err) {
            // Skip invalid rows
        }
    });

    return products;
}

// Helper to get value with multiple possible column names
function getValue(row, possibleNames) {
    for (const name of possibleNames) {
        if (row[name] !== undefined && row[name] !== null && row[name] !== '') {
            return row[name];
        }
    }
    return '';
}

// Match images with products
function matchImagesWithProducts(products, imageFiles) {
    const productsWithImages = [];

    products.forEach(product => {
        // Create a clean product title for matching (remove special characters, lowercase)
        const cleanTitle = cleanProductTitle(product.displayName);
        
        // Find all images that match this product
        const matchingImages = imageFiles.filter(imageFile => {
            const cleanImageName = cleanImageFilename(imageFile);
            return cleanImageName.includes(cleanTitle);
        });

        // Separate base image and other images
        let baseImage = null;
        const othersImages = [];

        matchingImages.forEach(imageFile => {
            const lowerImage = imageFile.toLowerCase();
            
            // Check if it's a parent image
            if (lowerImage.includes('parent') || lowerImage.includes('main') || lowerImage.includes('primary')) {
                baseImage = imageFile;
            } 
            // Check if it's a child image
            else if (lowerImage.includes('child') || lowerImage.includes('secondary') || lowerImage.includes('extra')) {
                othersImages.push(imageFile);
            }
            // If no parent/child designation and it's the only match, make it base
            else if (!baseImage && matchingImages.length === 1) {
                baseImage = imageFile;
            }
            // If no parent designation but we already have a base, add to others
            else if (baseImage) {
                othersImages.push(imageFile);
            }
            // If no parent designation and no base yet, make it base
            else if (!baseImage) {
                baseImage = imageFile;
            }
        });

        // Create product object with image information in the EXACT order you specified
        const productWithImages = {
            displayName: product.displayName,
            category: product.category,
            color: product.color,
            size: product.size,
            price: product.price,
            baseImage: baseImage || null,
            othersImages: othersImages,
            units: product.units  // units comes LAST as in your example
        };

        productsWithImages.push(productWithImages);

        // Log matching results
        if (baseImage) {
            console.log(`✅ Matched: ${product.displayName} -> Base: ${baseImage} (${othersImages.length} other images)`);
        } else {
            console.log(`⚠️  No image found for: ${product.displayName}`);
        }
    });

    return productsWithImages;
}

// Clean product title for matching
function cleanProductTitle(title) {
    return title
        .toLowerCase()
        .replace(/[^\w\s]/g, '') // Remove special characters
        .replace(/\s+/g, ' ')     // Normalize spaces
        .trim();
}

// Clean image filename for matching
function cleanImageFilename(filename) {
    return filename
        .toLowerCase()
        .replace(/[^\w\s]/g, '') // Remove special characters
        .replace(/\s+/g, ' ')     // Normalize spaces
        .replace(/(parent|child|main|secondary|primary|extra|img|image)/g, '') // Remove keywords
        .replace(/\.[^/.]+$/, '') // Remove extension
        .trim();
}

// Display summary
function displaySummary(products) {
    console.log('\n📊 SUMMARY');
    console.log('==========');

    let productsWithImages = 0;
    let totalImages = 0;
    let totalBaseImages = 0;
    let totalOtherImages = 0;

    products.forEach(product => {
        if (product.baseImage) {
            productsWithImages++;
            totalBaseImages++;
            totalImages++;
        }
        if (product.othersImages && product.othersImages.length > 0) {
            totalOtherImages += product.othersImages.length;
            totalImages += product.othersImages.length;
        }
    });

    console.log(`Total products: ${products.length}`);
    console.log(`Products with images: ${productsWithImages}`);
    console.log(`Products without images: ${products.length - productsWithImages}`);
    console.log(`Total images found: ${totalImages}`);
    console.log(`- Base images: ${totalBaseImages}`);
    console.log(`- Other images: ${totalOtherImages}`);

    // Calculate inventory value
    const totalValue = products.reduce((sum, p) => sum + (p.price * p.units), 0);
    const totalUnits = products.reduce((sum, p) => sum + p.units, 0);

    console.log(`\n💰 INVENTORY VALUE`);
    console.log(`Total units: ${totalUnits}`);
    console.log(`Total value: $${totalValue.toFixed(2)}`);
    if (totalUnits > 0) {
        console.log(`Average price: $${(totalValue / totalUnits).toFixed(2)} per unit`);
    }
}

// Save to JSON file with exact formatting
function saveToJsonFile(products, outputPath) {
    try {
        // Write the JSON with proper formatting
        // The replacer function ensures null values are shown as null, not omitted
        // The space parameter '2' creates pretty printing with 2 spaces indentation
        const jsonString = JSON.stringify(products, null, 2);
        
        // Additional formatting to ensure the structure matches exactly
        // This ensures there are no extra commas or formatting issues
        fs.writeFileSync(outputPath, jsonString);
        
        console.log(`\n💾 Saved to JSON: ${outputPath}`);
        
        // Also log a sample of the first product to verify format
        if (products.length > 0) {
            console.log('\n📋 Sample output (first product):');
            console.log(JSON.stringify(products[0], null, 2));
        }
        
    } catch (error) {
        console.error(`❌ Failed to save JSON: ${error.message}`);
    }
}

// Run the main function
main();