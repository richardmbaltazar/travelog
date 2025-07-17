/**
 * This file is used to update the JSON files to the correct format.
 */

// Import modules
const fs = require('fs')
const path = require('path')

// Read the md
const text = fs
    .readFileSync(path.join(__dirname, '../documentsExplaination.md'))
    .toString('utf-8');

// Find each country pair
var textWithCountry = text.split('## ')
// Remove everything before the first text
textWithCountry.shift()

// For loop through all the countries/docs pair
for(i in textWithCountry) {

    // Get the country as it is the first thing after the ##
    var spl = textWithCountry[i].split('\n')
    var country = spl.shift()

    // Find the documentation information
    var description = spl.join('\n')

    // Format the result in the correct format
    var result = {
        country: country,
        documentation: description
    }

    // Write it to every json file.
    fs.writeFile(path.join(__dirname, '../' + country + '.json'), 
        JSON.stringify(result, undefined, 2), err => {
        if (err) {
            console.error(err);
        } else {
            print('Successfully Writen Data for ' + country)
        }
    });
}

// Helper functions

/**
 * Print the given text to console
 * @param {any} text The content to print to console
 */
function print(text) {
    console.log(text)
}