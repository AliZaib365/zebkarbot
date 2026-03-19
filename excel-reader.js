const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
//   "type": "module",
// Configuration - CHANGE THESE VALUES AS NEEDED
const CONFIG = {
    // Path to your Excel file
    excelFilePath: 'sets.xlsx',
    
    // Output options
    saveToJson: true,
    jsonOutputPath: './products-output.json',
    
    // Validation options
    validateData: true,
    minPrice: 0,
    minUnits: 0,
    
    // Display options
    showAllProducts: true,
    showSummary: true
};

// Main function
async function main() {
    console.log('\n🔍 EXCEL PRODUCT READER');
    console.log('=======================\n');

    // Check if file exists
    if (!fs.existsSync(CONFIG.excelFilePath)) {
        console.error(`❌ Error: File not found: ${CONFIG.excelFilePath}`);
        console.log('\n📝 Please make sure:');
        console.log('1. Your Excel file exists at the specified path');
        console.log('2. Update the excelFilePath in CONFIG if needed');
        console.log('3. Run the script again\n');
        return;
    }

    try {
        // Read and process the Excel file
        const result = await processExcelFile(CONFIG.excelFilePath);
        
        // Display results
        displayResults(result);
        
        // Save to JSON if configured
        if (CONFIG.saveToJson) {
            saveToJsonFile(result.products, CONFIG.jsonOutputPath);
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('\n💡 Troubleshooting tips:');
        console.log('1. Make sure the Excel file is not open in another program');
        console.log('2. Check that the file is a valid .xlsx or .xls file');
        console.log('3. Verify the file has the expected column headers\n');
    }
}

// Process Excel file
async function processExcelFile(filePath) {
    console.log(`📂 Reading file: ${path.basename(filePath)}\n`);
    
    // Read the Excel file
    const workbook = XLSX.readFile(filePath);
    
    // Get the first sheet
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    // Convert to JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    
    console.log(`📊 Found ${jsonData.length} rows in sheet: "${firstSheetName}"`);
    console.log(`📋 Column headers: ${Object.keys(jsonData[0] || {}).join(', ')}\n`);
    
    // Process each row
    const products = [];
    const invalidRows = [];
    
    jsonData.forEach((row, index) => {
        try {
            // Extract fields with flexible column name matching
            const product = {
                displayName: getValue(row, ['Display Name', 'displayName', 'Name', 'name', 'PRODUCT', 'Product']),
                category: getValue(row, ['Category', 'category', 'CATEGORY', 'Type', 'type']),
                color: getValue(row, ['Color', 'color', 'COLOR', 'Colour', 'colour']),
                size: getValue(row, ['Size', 'size', 'SIZE', 'Dimension', 'dimension']),
                price: parseFloat(getValue(row, ['Price', 'price', 'PRICE', 'Cost', 'cost', 'Amount', 'amount'])) || 0,
                units: parseInt(getValue(row, ['No. of Units', 'units', 'UNITS', 'Quantity', 'quantity', 'Stock', 'stock', 'No of Units'])) || 0
            };
            
            // Validate
            const errors = [];
            if (!product.displayName) errors.push('Display Name is missing');
            if (product.price <= 0) errors.push('Invalid price');
            if (product.units < 0) errors.push('Invalid units');
            
            if (CONFIG.validateData && errors.length > 0) {
                invalidRows.push({
                    row: index + 2, // +2 because Excel rows start at 1 and header is row 1
                    data: row,
                    errors: errors
                });
            } else {
                products.push(product);
            }
            
        } catch (err) {
            invalidRows.push({
                row: index + 2,
                data: row,
                errors: [err.message]
            });
        }
    });
    
    return {
        products,
        invalidRows,
        summary: {
            totalRows: jsonData.length,
            validRows: products.length,
            invalidRows: invalidRows.length,
            sheetName: firstSheetName
        }
    };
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

// Display results
function displayResults(result) {
    console.log('📊 RESULTS SUMMARY');
    console.log('==================');
    console.log(`Total rows:      ${result.summary.totalRows}`);
    console.log(`Valid products:  ${result.summary.validRows}`);
    console.log(`Invalid rows:    ${result.summary.invalidRows}`);
    console.log('');
    
    // Show invalid rows if any
    if (result.invalidRows.length > 0) {
        console.log('⚠️  INVALID ROWS:');
        console.log('----------------');
        result.invalidRows.forEach(item => {
            console.log(`Row ${item.row}: ${item.errors.join(', ')}`);
        });
        console.log('');
    }
    
    // Show products
    if (CONFIG.showAllProducts && result.products.length > 0) {
        console.log('✅ VALID PRODUCTS:');
        console.log('-----------------');
        
        result.products.forEach((product, index) => {
            console.log(`\n📦 Product #${index + 1}:`);
            console.log(`   Display Name: ${product.displayName || 'N/A'}`);
            console.log(`   Category:     ${product.category || 'N/A'}`);
            console.log(`   Color:        ${product.color || 'N/A'}`);
            console.log(`   Size:         ${product.size || 'N/A'}`);
            console.log(`   Price:        $${product.price.toFixed(2)}`);
            console.log(`   Units:        ${product.units}`);
        });
        
        console.log('');
    }
    
    // Show totals
    if (result.products.length > 0) {
        const totalValue = result.products.reduce((sum, p) => sum + (p.price * p.units), 0);
        const totalUnits = result.products.reduce((sum, p) => sum + p.units, 0);
        
        console.log('💰 TOTALS:');
        console.log('---------');
        console.log(`Total products:    ${result.products.length}`);
        console.log(`Total units:       ${totalUnits}`);
        console.log(`Total inventory value: $${totalValue.toFixed(2)}`);
        console.log(`Average price:     $${(totalValue / totalUnits).toFixed(2)} per unit`);
        console.log('');
    }
}

// Save to JSON file
function saveToJsonFile(products, outputPath) {
    try {
        const output = {
            generatedAt: new Date().toISOString(),
            totalProducts: products.length,
            products: products
        };
        
        fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
        console.log(`💾 Saved to JSON: ${outputPath}\n`);
    } catch (error) {
        console.error(`❌ Failed to save JSON: ${error.message}\n`);
    }
}

// Generate a sample Excel file for testing
function createSampleExcelFile() {
    console.log('📝 Creating sample Excel file...');
    
    const sampleData = [
        ['Display Name', 'Category', 'Color', 'Size', 'Price', 'No. of Units'],
        ['Diamond Eternity Ring', 'Rings', 'Gold', '7', 2999, 10],
        ['Pearl Drop Earrings', 'Earrings', 'White', 'One Size', 899, 25],
        ['Gold Chain Necklace', 'Necklaces', 'Yellow', '18 inch', 1499, 15],
        ['Sapphire Cocktail Ring', 'Rings', 'Blue', '8', 2499, 5],
        ['Diamond Tennis Bracelet', 'Bracelets', 'Silver', '7.5 inch', 3999, 8],
        ['Rose Gold Hoop Earrings', 'Earrings', 'Rose Gold', 'Medium', 599, 30],
        ['Emerald Pendant', 'Necklaces', 'Green', '16 inch', 1899, 12],
        ['Men\'s Gold Bracelet', 'Bracelets', 'Gold', '8 inch', 1299, 20]
    ];
    
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(sampleData);
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    
    const filePath = './sample-products.xlsx';
    XLSX.writeFile(wb, filePath);
    
    console.log(`✅ Sample Excel file created: ${filePath}\n`);
    return filePath;
}

// Interactive mode
function interactiveMode() {
    console.log('\n📋 INTERACTIVE MODE');
    console.log('===================\n');
    console.log('Choose an option:');
    console.log('1. Use my own Excel file');
    console.log('2. Create a sample Excel file to test');
    console.log('3. Exit\n');
    
    const readline = require('readline').createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    readline.question('Enter your choice (1-3): ', (choice) => {
        if (choice === '1') {
            readline.question('Enter the path to your Excel file: ', (filePath) => {
                readline.close();
                CONFIG.excelFilePath = filePath;
                main();
            });
        } else if (choice === '2') {
            readline.close();
            CONFIG.excelFilePath = createSampleExcelFile();
            main();
        } else {
            console.log('Goodbye! 👋');
            readline.close();
            process.exit(0);
        }
    });
}

// Check if running directly
if (require.main === module) {
    // Check if xlsx is installed
    try {
        require.resolve('xlsx');
    } catch (e) {
        console.error('\n❌ Missing required package: xlsx');
        console.log('\n📦 Please install it by running:');
        console.log('   npm install xlsx\n');
        process.exit(1);
    }
    
    // Check command line arguments
    const args = process.argv.slice(2);
    
    if (args.includes('--interactive') || args.includes('-i')) {
        interactiveMode();
    } else if (args.length > 0 && !args[0].startsWith('--')) {
        // Use file path from command line
        CONFIG.excelFilePath = args[0];
        main();
    } else {
        // Run with default config
        main();
    }
}

// Export functions for use in other scripts
module.exports = {
    processExcelFile,
    readExcelProducts: processExcelFile
};