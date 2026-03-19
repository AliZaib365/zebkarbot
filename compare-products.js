const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Configuration
const CONFIG = {
    excelFilePath: 'sets.xlsx',
    imagesFolder: './image',
    productsApiUrl: 'https://zebkar.com/api/products',
    categoriesApiUrl: 'http://127.0.0.1:8000/api/all-categories',
    outputPath: './products-to-create-sets.json',
    targetCategory: 'Sets' // We only want products from this category
};

// Main function
async function main() {
    console.log('\n🔍 SETS PRODUCT COMPARISON BOT');
    console.log('================================\n');

    try {
        // Step 1: Fetch products from API
        console.log('🌐 Fetching products from API...');
        const apiResponse = await axios.get(CONFIG.productsApiUrl);
        const apiProducts = apiResponse.data;
        console.log(`Found ${apiProducts.length} products in API\n`);

        // Step 2: Get categories (optional - for verification)
        try {
            const categoriesResponse = await axios.get(CONFIG.categoriesApiUrl);
            console.log('📊 Categories API accessible\n');
        } catch (error) {
            console.log('⚠️  Categories API not accessible, continuing anyway\n');
        }

        // Step 3: Read local products from Excel
        console.log('📊 Reading products from Excel...');
        const localProducts = readExcelProducts(CONFIG.excelFilePath);
        console.log(`Found ${localProducts.length} products in Excel\n`);

        // Step 4: Filter only "Sets" category products
        const setsProducts = localProducts.filter(p => 
            p.category && p.category.toLowerCase() === CONFIG.targetCategory.toLowerCase()
        );
        console.log(`🎯 Found ${setsProducts.length} products in "${CONFIG.targetCategory}" category\n`);

        // Step 5: Get all image files
        console.log('📸 Scanning images folder...');
        const imageFiles = fs.existsSync(CONFIG.imagesFolder) 
            ? fs.readdirSync(CONFIG.imagesFolder)
            : [];
        console.log(`Found ${imageFiles.length} image files\n`);

        // Step 6: Match images with sets products
        console.log('🔄 Matching images with sets products...');
        const setsProductsWithImages = matchImagesWithProducts(setsProducts, imageFiles);

        // Step 7: Extract API product titles for comparison
        const apiTitles = new Set(
            apiProducts.map(p => {
                // Handle different possible title fields
                const title = p.title || p['product-title'] || p.displayName || p.name;
                return title ? title.toString().toLowerCase().trim() : '';
            }).filter(t => t.length > 0)
        );

        console.log('API Products Sample:', Array.from(apiTitles).slice(0, 5));

        // Step 8: Find sets products that are NOT in API
        const productsToCreate = setsProductsWithImages.filter(local => {
            const localTitle = local.displayName.toLowerCase().trim();
            return !apiTitles.has(localTitle);
        });

        const existingProducts = setsProductsWithImages.filter(local => {
            const localTitle = local.displayName.toLowerCase().trim();
            return apiTitles.has(localTitle);
        });

        // Step 9: Display results
        displayResults(setsProductsWithImages, productsToCreate, existingProducts, apiTitles);

        // Step 10: Save products to create to JSON
        if (productsToCreate.length > 0) {
            saveToJsonFile(productsToCreate, CONFIG.outputPath);
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.response) {
            console.error('API Response Status:', error.response.status);
            console.error('API Response Data:', error.response.data);
        }
    }
}

// Read products from Excel file
function readExcelProducts(filePath) {
    if (!fs.existsSync(filePath)) {
        console.error(`❌ Excel file not found: ${filePath}`);
        return [];
    }

    const workbook = XLSX.readFile(filePath);
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    const products = [];

    jsonData.forEach((row, index) => {
        try {
            const product = {
                displayName: getValue(row, ['Display Name', 'displayName', 'Name', 'name', 'PRODUCT', 'Product']),
                category: getValue(row, ['Category', 'category', 'CATEGORY', 'Type', 'type']),
                color: getValue(row, ['Color', 'color', 'COLOR', 'Colour', 'colour']),
                size: getValue(row, ['Size', 'size', 'SIZE', 'Dimension', 'dimension']),
                price: parseFloat(getValue(row, ['Price', 'price', 'PRICE', 'Cost', 'cost'])) || 0,
                units: parseInt(getValue(row, ['No. of Units', 'units', 'UNITS', 'Quantity', 'quantity', 'Stock', 'stock'])) || 0
            };

            // Only add products with required fields
            if (product.displayName && product.price > 0) {
                products.push(product);
            }
        } catch (err) {
            console.log(`⚠️  Skipping row ${index + 2}: ${err.message}`);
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
    return products.map(product => {
        // Clean product title for matching
        const cleanTitle = product.displayName
            .toLowerCase()
            .replace(/[^\w\s]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        
        // Find all images that match this product
        const matchingImages = imageFiles.filter(imageFile => {
            const cleanImageName = imageFile
                .toLowerCase()
                .replace(/[^\w\s]/g, '')
                .replace(/\s+/g, ' ')
                .replace(/(parent|child|main|secondary|primary|extra|img|image)/g, '')
                .replace(/\.[^/.]+$/, '')
                .trim();
            
            return cleanImageName.includes(cleanTitle) || cleanTitle.includes(cleanImageName);
        });

        // Separate base image and other images
        let baseImage = null;
        const othersImages = [];

        matchingImages.forEach(imageFile => {
            const lowerImage = imageFile.toLowerCase();
            
            if (lowerImage.includes('parent') || lowerImage.includes('main') || lowerImage.includes('primary')) {
                baseImage = imageFile;
            } 
            else if (lowerImage.includes('child') || lowerImage.includes('secondary') || lowerImage.includes('extra')) {
                othersImages.push(imageFile);
            }
            else if (!baseImage && matchingImages.length === 1) {
                baseImage = imageFile;
            }
            else if (baseImage) {
                othersImages.push(imageFile);
            }
            else if (!baseImage) {
                baseImage = imageFile;
            }
        });

        return {
            displayName: product.displayName,
            category: product.category,
            color: product.color,
            size: product.size,
            price: product.price,
            baseImage: baseImage,
            othersImages: othersImages,
            units: product.units,
            imageMatchCount: matchingImages.length
        };
    });
}

// Display results
function displayResults(allSets, toCreate, existing, apiTitles) {
    console.log('\n📊 RESULTS SUMMARY');
    console.log('===================');
    console.log(`Total Sets products in Excel: ${allSets.length}`);
    console.log(`Products already in API: ${existing.length}`);
    console.log(`Products to create: ${toCreate.length}`);
    
    if (existing.length > 0) {
        console.log('\n✅ PRODUCTS ALREADY IN API:');
        existing.forEach((p, i) => {
            console.log(`   ${i + 1}. ${p.displayName} ${p.imageMatchCount > 0 ? '📸' : '❌ No image'}`);
        });
    }
    
    if (toCreate.length > 0) {
        console.log('\n🆕 PRODUCTS TO CREATE IN API:');
        toCreate.forEach((p, i) => {
            console.log(`   ${i + 1}. ${p.displayName}`);
            console.log(`      Category: ${p.category || 'N/A'}`);
            console.log(`      Price: $${p.price}`);
            console.log(`      Units: ${p.units}`);
            console.log(`      Base Image: ${p.baseImage || 'No base image'}`);
            console.log(`      Other Images: ${p.othersImages.length}`);
            console.log('');
        });
    }
    
    // Summary statistics
    const totalValue = toCreate.reduce((sum, p) => sum + (p.price * p.units), 0);
    const totalUnits = toCreate.reduce((sum, p) => sum + p.units, 0);
    
    console.log('💰 INVENTORY VALUE FOR NEW PRODUCTS:');
    console.log(`   Total units: ${totalUnits}`);
    console.log(`   Total value: $${totalValue.toFixed(2)}`);
    
    // Image statistics
    const productsWithImages = toCreate.filter(p => p.baseImage).length;
    console.log(`\n📸 IMAGE STATISTICS:`);
    console.log(`   Products with base images: ${productsWithImages}/${toCreate.length}`);
    console.log(`   Products without images: ${toCreate.length - productsWithImages}`);
}

// Save to JSON file
function saveToJsonFile(products, outputPath) {
    try {
        const output = {
            generatedAt: new Date().toISOString(),
            category: CONFIG.targetCategory,
            totalProducts: products.length,
            products: products
        };
        
        fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
        console.log(`\n💾 Saved to JSON: ${outputPath}`);
        
        // Also save a clean array version
        const arrayPath = outputPath.replace('.json', '-array.json');
        fs.writeFileSync(arrayPath, JSON.stringify(products, null, 2));
        console.log(`💾 Saved array version: ${arrayPath}`);
        
    } catch (error) {
        console.error(`❌ Failed to save JSON: ${error.message}`);
    }
}

// Run the main function
main();