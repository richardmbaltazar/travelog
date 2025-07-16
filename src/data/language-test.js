const fs = require('fs');

const rawData = fs.readFileSync('./cities.json', 'utf-8');
const data = JSON.parse(rawData);
console.log(data);

let language = {}

for(const i of data.cities) {
    for(const lang of i.language)
        language[lang] = true;
}

console.log(language)

/*
Thai
English
French
Arabic
Mandarin Chinese
Malay
Turkish
Japanese
Korean
Cantonese Chinese
Spanish
Dutch
Italian
Taiwanese Mandarin
German
Czech
Hindi
Tamil
Portuguese
Zulu
Hungarian
Vietnamese
*/