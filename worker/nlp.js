// Local, lexicon-based NLP. No raw complaint is sent to a model or translation API.
const triageGroups = [
 ['Streetlight', [
  [5, 'street light|street lights|streetlight|streetlights|street lamp|streetlamp|lamp post|theru vilakku|theruvilakku|theru light|தெரு விளக்கு|தெரு விளக்குகள்|தெரு விளக்கில்|தெருவிளக்கு|தெருவிளக்குகள்|தெருவிளக்கில்'],
 ]],
 ['Water', [
  [5, 'no water supply|water supply|drinking water|water line|water pipe|broken pipe|sewage overflow|kudineer|kudineer varala|thanni varala|thanni varla|thanni leak|thanneer varala|குடிநீர்|குடிநீரில்|தண்ணீர் வரவில்லை|தண்ணீர் வரல|கழிவுநீர்|கழிவு நீர்|குழாய் உடைப்பு'],
  [2, 'water|pipe|leak|leaking|sewage|drain|thanni|thanneer|saakkadai|sakkadai|தண்ணீர்|சாக்கடை|வடிகால்|குழாயில்|குழாய்'],
  [2, 'flooding|வெள்ளம்', true],
 ]],
 ['Waste', [
  [5, 'garbage collection|waste collection|garbage pile|garbage dump|missed bin collection|kuppai edukala|kuppai allala|குப்பை குவியல்|குப்பை எடுக்கவில்லை|குப்பை எடுக்கல|குப்பைத் தொட்டி|குப்பை தொட்டி'],
  [3, 'garbage|waste|rubbish|trash|bin|sanitation|kuppai|குப்பை|குப்பைகள்'],
 ]],
 ['Road', [
  [5, 'pothole|potholes|damaged road|broken footpath|road damage|road la pallam|roadla pallam|saalai pallam|சாலை பள்ளம்|சாலையில் பள்ளம்|சாலையில் குழி|நடைபாதை உடைப்பு'],
  [2, 'road|roads|footpath|pavement|saalai|pallam|சாலை|சாலையில்|பள்ளம்|நடைபாதை'],
 ]],
];
const triageHazards = 'sparks|sparking|exposed wire|exposed wires|live wire|live wires|flooding|major leak|danger|electric shock|open manhole|urgent|emergency|avasaram|aabathu|aabaththu|தீப்பொறி|மின்கசிவு|மின்சாரம் தாக்குகிறது|திறந்த பாதாள சாக்கடை|அவசரம்|ஆபத்து|அபாயம்';
const triageFailures = 'broken|damaged|blocked|outage|not working|not coming|no water|not collected|velai seyyala|velai seiyala|velai seyala|vela seyyala|eriyala|erila|varala|varla|udainjiduchu|சேதம்|வேலை செய்யவில்லை|எரியவில்லை|எரியல|வரவில்லை|வரல|உடைந்துள்ளது|உடைந்தது|அடைப்பு';
const triageFrustration = 'frustrated|frustrating|angry|fed up|again and again|veruppa irukku|kovama irukku|erichal|எரிச்சல்|கோபம்|அலுத்துவிட்டது|மீண்டும் மீண்டும்';
const triageTenglish = new Set('illa illai illainga iruku irukku varala varla pannunga pannala enna romba vela velai theru theruvilakku thanni thanneer kuppai pallam saalai kudineer saakkadai sakkadai avasaram aabathu eriyala erila erichal kovama udainjiduchu'.split(' '));
const triageNegBefore = new Set('no not without neither never இல்லை இல்ல இல்லாமல்'.split(' '));
const triageNegAfter = new Set('illa illai இல்லை இல்ல கிடையாது'.split(' '));
const triageWords = (s) => s.match(/[\p{L}\p{M}\p{N}]+/gu) || [];
const triagePhrases = (s) => s.split('|').map(triageWords);
const triageCompiledGroups = triageGroups.map(([name, levels]) => [name, levels.map(([weight, phrases, negated]) => [weight, triagePhrases(phrases), negated])]);
const triageSignals = [triageHazards, triageFailures, triageFrustration].map(triagePhrases);

function triageHas(clauses, phrases, honorNegation = false) {
 for (const words of clauses) {
  for (const phrase of phrases) {
   for (let start = 0; start <= words.length - phrase.length; start++) {
    if (!phrase.every((word, offset) => word === words[start + offset])) continue;
    if (honorNegation) {
     const end = start + phrase.length;
     const before = words.slice(Math.max(0, start - 3), start);
     if (before.some((word, offset) => triageNegBefore.has(word) && before[offset + 1] !== 'only') ||
         triageNegAfter.has(words[end]) ||
         (['is', 'are', 'was', 'were'].includes(words[end]) && ['not', 'never'].includes(words[end+1]))) continue;
    }
    return true;
   }
  }
 }
 return false;
}

function analyzeComplaint(message) {
 const normalized = message.normalize('NFKC').toLowerCase();
 const clauses = normalized.split(/[.,;!?\n।]+|\b(?:but|however|aana|anaal)\b|ஆனால்|ஆனா/u).map(triageWords);
 const words = clauses.flat();
 const tamil = words.some(word => /[\u0B80-\u0BFF]/u.test(word));
 const latin = words.some(word => /\p{Script=Latin}/u.test(word));
 const language = tamil ? (latin ? 'Tamil + English' : 'Tamil') :
  words.some(word => triageTenglish.has(word)) ? 'Tanglish' : 'English or other';
 let category = 'General', highest = 0;
 for (const [name, levels] of triageCompiledGroups) {
  // Use the strongest phrase per category; repetition cannot inflate a score.
  const score = Math.max(0, ...levels.filter(([, phrases, negated]) => triageHas(clauses, phrases, negated)).map(([weight]) => weight));
  if (score > highest) {category = name; highest = score;}
 }
 const [hazard, failure, frustration] = triageSignals;
 const priority = triageHas(clauses, hazard, true) ? 'High' :
  category !== 'General' || triageHas(clauses, failure) ? 'Medium' : 'Normal';
 return {category, priority, language, tone: triageHas(clauses, frustration, true) ? 'Frustration indicated' : 'No strong tone signal'};
}
