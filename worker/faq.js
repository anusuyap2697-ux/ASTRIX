// Approved support-desk guidance. Only complete, known questions can bypass staff review.
const faqArticles = [
 ['KB-01','How can I track my complaint?','என் புகாரின் நிலையை எப்படிப் பார்ப்பது?',
  'Open My requests and select the request to see its current status and staff updates.',
  'My requests பகுதியில் உங்கள் புகாரைத் தேர்ந்தெடுத்து நிலை மற்றும் பணியாளர் குறிப்புகளைப் பாருங்கள்.',
  /^(?:how (?:do|can) i|how to|where (?:can|do) i) (?:track|check|see) (?:my |the )?(?:complaint|report|ticket)(?: status)?$/u,
  ['complaint status epdi paakurathu','ticket status epdi check panrathu','என் புகாரின் நிலை என்ன']],
 ['KB-02','Where can I find my ticket reference?','என் டிக்கெட் எண் எங்கே?',
  'The reference appears after submission and at the top of the request history in My requests.',
  'சமர்ப்பித்ததும் குறிப்பு எண் தெரியும். My requests பகுதியில் புகார் வரலாற்றின் மேலேயும் பார்க்கலாம்.',
  /^(?:where (?:do|can) i find|how (?:do|can) i find|where is|how to find) (?:my |the )?(?:complaint|report|ticket) (?:number|id|reference)$/u,
  ['ticket number enga','complaint id enga irukku','புகார் எண் எங்கே']],
 ['KB-03','How do I submit a complaint?','புகார் எப்படி சமர்ப்பிப்பது?',
  'Open the Support desk, sign in, describe the problem, add the area or landmark if known, then select Submit request.',
  'Support desk-ல் உள்நுழைந்து பிரச்சினையை எழுதுங்கள். தெரிந்தால் பகுதி அல்லது அடையாள இடத்தையும் சேர்த்து Submit request அழுத்துங்கள்.',
  /^(?:how (?:do|can) i|how to) (?:submit|file|report|raise|create) (?:a |my )?(?:complaint|request|ticket|issue)$/u,
  ['complaint epdi submit panrathu','pugar eppadi submit panrathu','புகார் எப்படி கொடுப்பது']],
 ['KB-04','What details should I include?','புகாரில் என்ன விவரங்கள் சேர்க்க வேண்டும்?',
  'Say what happened, where it happened, and when you noticed it. A ward, street or landmark helps. Do not include passwords or sensitive personal details.',
  'என்ன நடந்தது, எங்கே நடந்தது, எப்போது கவனித்தீர்கள் என்பதை எழுதுங்கள். வார்டு, தெரு அல்லது அடையாள இடம் உதவும். கடவுச்சொல் அல்லது தனிப்பட்ட ரகசிய விவரங்களைச் சேர்க்க வேண்டாம்.',
  /^what (?:details|information) (?:should|do) i (?:include|add|provide)(?: in (?:a|my) (?:complaint|report))?$/u,
  ['complaint la enna details podanum','enna details add pannanum','புகாரில் என்ன எழுத வேண்டும்']],
 ['KB-05','Can I submit a complaint in Tamil?','தமிழில் புகார் கொடுக்கலாமா?',
  'Yes. You can describe the problem in Tamil, English, Tanglish or a mix. The staff can read the original message.',
  'ஆம். தமிழ், ஆங்கிலம், Tanglish அல்லது கலந்து எழுதலாம். பணியாளர்கள் நீங்கள் எழுதிய அசல் புகாரைப் பார்க்க முடியும்.',
  /^(?:what languages (?:are supported|can i use)|can i (?:submit|write|file) (?:a |my )?complaint in (?:tamil|english|tanglish))$/u,
  ['tamil la complaint podalama','tanglish la complaint anupalama','தமிழில் புகார் சமர்ப்பிக்கலாமா']],
 ['KB-06','What does “In review” mean?','In review என்றால் என்ன?',
  'A supervisor has started reviewing the report. It has not yet been verified as resolved. Check the case history for the latest note.',
  'மேற்பார்வையாளர் புகாரைப் பரிசீலிக்கத் தொடங்கியுள்ளார். பிரச்சினை தீர்ந்ததாக இன்னும் சரிபார்க்கப்படவில்லை. சமீபத்திய குறிப்பை புகார் வரலாற்றில் பாருங்கள்.',
  /^what does (?:in review|under review) mean$/u,
  ['in review na enna','review status na enna','பரிசீலனையில் என்றால் என்ன']],
 ['KB-07','What does “Verified & resolved” mean?','Verified & resolved என்றால் என்ன?',
  'A supervisor has marked the issue resolved and recorded a verification note. Open the case history to read the note.',
  'மேற்பார்வையாளர் பிரச்சினை தீர்ந்ததாகக் குறித்துச் சரிபார்ப்புக் குறிப்பைப் பதிவு செய்துள்ளார். அந்தக் குறிப்பைப் புகார் வரலாற்றில் படிக்கலாம்.',
  /^what does (?:verified (?:&|and) resolved|resolved) mean$/u,
  ['resolved na enna','verified resolved na enna','தீர்க்கப்பட்டது என்றால் என்ன']],
 ['KB-08','Where do I see staff updates?','பணியாளர் updates எங்கே பார்க்கலாம்?',
  'Open My requests and check the case history. Staff notes and status changes appear there. This workspace does not send SMS or email updates.',
  'My requests பகுதியில் புகார் வரலாற்றைப் பாருங்கள். பணியாளர் குறிப்புகளும் நிலை மாற்றங்களும் அங்கே தெரியும். SMS அல்லது மின்னஞ்சல் updates அனுப்பப்படாது.',
  /^(?:where (?:do|can) i (?:see|view) (?:staff |case |ticket )?updates|will i get (?:an? )?(?:sms|email|notification)(?: update| updates)?)$/u,
  ['staff update enga paakurathu','update sms varuma','புகார் புதுப்பிப்புகள் எங்கே']],
 ['KB-09','What if there is no FAQ answer?','FAQ பதில் இல்லையென்றால் என்ன நடக்கும்?',
  'If no approved answer matches your request, SEVA AI opens a ticket for workspace staff review. Track the ticket under My requests.',
  'உங்கள் கேள்விக்குப் பொருத்தமான பதில் இல்லையென்றால் பணியாளர் பரிசீலனைக்காக டிக்கெட் உருவாகும். அதை My requests பகுதியில் பார்க்கலாம்.',
  /^(?:what happens if there is no faq answer|what if (?:there is no faq answer|my question is not answered)|who reviews my complaint)$/u,
  ['faq answer illa na enna','complaint yar review pannuvanga','புகாரை யார் பரிசீலிப்பார்']],
 ['KB-10','Does SEVA AI send reports to the municipality?','புகார் நகராட்சிக்கு நேரடியாக அனுப்பப்படுமா?',
  'No. Reports go to this workspace’s supervisor queue, not directly to a municipality or emergency service.',
  'இல்லை. புகார்கள் இந்த workspace-ன் மேற்பார்வையாளரிடம் செல்கின்றன. நகராட்சி அல்லது அவசர சேவைக்கு நேரடியாக அனுப்பப்படாது.',
  /^(?:does (?:seva ai|this app) send (?:reports|complaints) to (?:the )?municipality|is my complaint sent to (?:the )?municipality)$/u,
  ['complaint municipality ku poguma','municipality ku direct ah poguma','நகராட்சிக்கு புகார் போகுமா']],
];

function faqQuestionKey(value) {
 return value.normalize('NFKC').toLowerCase().replace(/[“”"]/gu,'').trim().replace(/[?!.\s]+$/u,'').replace(/\s+/gu,' ');
}
function matchFaq(message) {
 const question = faqQuestionKey(message);
 for (const [id,en,ta,enAnswer,taAnswer,pattern,aliases] of faqArticles) {
  if (question === faqQuestionKey(ta) || aliases.some(alias => /[\u0B80-\u0BFF]/u.test(alias) && faqQuestionKey(alias) === question))
   return {id,title:ta,a:taAnswer,vector:false};
  if (question === faqQuestionKey(en) || pattern.test(question) || aliases.some(alias => faqQuestionKey(alias) === question))
   return {id,title:en,a:enAnswer,vector:id === 'KB-01' || id === 'KB-02'};
 }
 return null;
}
export {faqArticles};
