/**
 * This file is used to update the JSON files to the correct format.
 */

// Import modules
import fs from 'fs';
import path from 'path';

const __dirname = import.meta.dirname;

// Read the md
const text = fs
  .readFileSync(path.join(__dirname, './documentsExplaination.md'))
  .toString('utf-8');

// Find each country pair
var textWithCountry = text.split('## ');
// Remove everything before the first text
textWithCountry.shift();
const results = []

// For loop through all the countries/docs pair
for (let i in textWithCountry) {
  // Get the country as it is the first thing after the ##
  var spl = textWithCountry[i].split('\n');
  var country = spl.shift();

  // Find the documentation information
  var description = spl.join('\n');

  // Format the result in the correct format
  var result = {
    destinationId: country,
    requirements: parseMarkdownToJson(description),
  };

  // Add the result to the results array
  results.push(result);
}


  // Write it to documents.json
  fs.writeFile(
    path.join(__dirname, '../documents.json'),
    JSON.stringify(results, undefined, 2),
    (err) => {
      if (err) {
        console.error(err);
      } else {
        console.log('Successfully Writen Data!');
      }
    }
  );

// Helper functions
/**
 * Parse the given markdown text into a JSON format.
 * @param {string} markdown The markdown text to parse
 * @returns {Array} An array of objects containing the requirement and 
 * description
 */
export function parseMarkdownToJson(markdown) {
  // Split the markdown text into lines
  // and parse each line to extract the requirement and description
  const lines = markdown.split('\n');
  lines.shift()
  let result = [];
  let curr = -1;

  // Loop through each line and parse the requirement and description
  // If the line starts with a space, it is a description of the previous 
  // requirement
  for ( let i = 0; i < lines.length; i++ ) {
    const line = lines[i];
    // Skip empty lines
    if (line.substring(4).length === 0) continue;
    // If the line starts with a space, it is a description of the previous
    // requirement, so we add it to the description array of the last
    // requirement
    if (startsWithSpace(line)) {
      if (curr === -1) {
        console.error('Error: No requirement found before description');
      }
      result[curr].description.push(line.substring(4));
    // If the line does not start with a space, it is a new requirement
    } else {
      let req = line.substring(2, line.length - 1);
      if (req.length === 0)continue;

      // If the requirement starts with [source], remove it
      // and trim the requirement
      if (req.toLowerCase().startsWith('[source]')) {
        req = req.substring(9).trim(); // Remove [source] prefix
      }
      result.push({
        requirement: req,
        description: [],
      })
      curr += 1;
    }
  }
  return result;
}

/**
 * Check if the given string starts with a space.
 * @param {string} string The string
 * @returns {boolean} Whether the string starts with a space
 */
function startsWithSpace(string) {
  return string.indexOf(string.trim()) != 0;
};
