import { defineMessages } from "../core";

/**
 * Form validation messages. Schemas hold these keys (via `messageRef` when a value is
 * needed); forms translate them when shown. Each entry: [English, Amharic, Afaan
 * Oromoo, Tigrinya].
 */
export const validation = defineMessages({
  "validation.maxChars": ["Use at most {max} characters.", "ቢበዛ {max} ፊደላት ይጠቀሙ።", "Qubee {max} hin caalle fayyadami.", "እንተበዝሐ {max} ፊደላት ተጠቐሙ።"],
  "validation.required": ["This field is required.", "ይህ መስክ ያስፈልጋል።", "Iddoon kun barbaachisaa dha.", "እዚ ቦታ የድሊ እዩ።"],
  "validation.emailRequired": ["Enter your email address.", "የኢሜይል አድራሻዎን ያስገቡ።", "Teessoo imeelii kee galchi.", "ኣድራሻ ኢመይልኩም ኣእትዉ።"],
  "validation.emailTooLong": ["Use a shorter email address.", "አጭር የኢሜይል አድራሻ ይጠቀሙ።", "Teessoo imeelii gabaabaa fayyadami.", "ሓጺር ኣድራሻ ኢመይል ተጠቐሙ።"],
  "validation.emailInvalid": ["Enter a valid email address.", "ትክክለኛ የኢሜይል አድራሻ ያስገቡ።", "Teessoo imeelii sirrii galchi.", "ቅኑዕ ኣድራሻ ኢመይል ኣእትዉ።"],
  "validation.passwordRequired": ["Enter your password.", "የይለፍ ቃልዎን ያስገቡ።", "Jecha darbii kee galchi.", "ቃል-ምሕላፍኩም ኣእትዉ።"],
  "validation.passwordTooLong": ["Your password is too long.", "የይለፍ ቃልዎ በጣም ረጅም ነው።", "Jechi darbii kee baay'ee dheeraa dha.", "ቃል-ምሕላፍኩም ኣዝዩ ነዊሕ እዩ።"],
  "validation.staffEmailRequired": ["Enter the account's email address.", "የመለያውን የኢሜይል አድራሻ ያስገቡ።", "Teessoo imeelii herregaa galchi.", "ኣድራሻ ኢመይል ናይቲ ሕሳብ ኣእትዉ።"],
  "validation.mobileInvalid": ["Enter a valid mobile number.", "ትክክለኛ የሞባይል ቁጥር ያስገቡ።", "Lakkoofsa moobaayilii sirrii galchi.", "ቅኑዕ ቁጽሪ ሞባይል ኣእትዉ።"],
  "validation.phoneInvalid": ["Enter a valid phone number, e.g. 0911 234 567.", "ትክክለኛ ስልክ ቁጥር ያስገቡ፣ ለምሳሌ 0911 234 567።", "Lakkoofsa bilbilaa sirrii galchi, fkn. 0911 234 567.", "ቅኑዕ ቁጽሪ ተሌፎን ኣእትዉ፣ ንኣብነት 0911 234 567።"],
  "validation.codeInvalid": ["Enter the 6-digit code.", "ባለ 6 አሃዝ ኮዱን ያስገቡ።", "Koodii lakkoofsa 6 qabu galchi.", "ናይ 6 ኣሃዝ ኮድ ኣእትዉ።"],
  "validation.pinInvalid": ["Enter a 6-digit PIN.", "ባለ 6 አሃዝ ፒን ያስገቡ።", "PIN lakkoofsa 6 qabu galchi.", "ናይ 6 ኣሃዝ PIN ኣእትዉ።"],
  "validation.pinMismatch": ["The two PINs do not match.", "ሁለቱ ፒኖች አይመሳሰሉም።", "PIN lamaan wal hin simne.", "እቶም ክልተ PIN ኣይሰማምዑን።"],
  "validation.traderNameRequired": ["Enter the trader's name.", "የነጋዴውን ስም ያስገቡ።", "Maqaa daldalaa galchi.", "ስም ነጋዳይ ኣእትዉ።"],
  "validation.nameRequired": ["Enter your name.", "ስምዎን ያስገቡ።", "Maqaa kee galchi.", "ስምኩም ኣእትዉ።"],
  "validation.businessNameRequired": ["Enter your name or business name.", "ስምዎን ወይም የንግድ ስምዎን ያስገቡ።", "Maqaa kee ykn maqaa daldalaa kee galchi.", "ስምኩም ወይ ስም ትካልኩም ኣእትዉ።"],
  "validation.cityRequired": ["Enter your city.", "ከተማዎን ያስገቡ።", "Magaalaa kee galchi.", "ከተማኹም ኣእትዉ።"],
  "validation.checkProfile": ["Check your profile details.", "የመገለጫ ዝርዝሮችዎን ያረጋግጡ።", "Bal'ina piroofaayilii kee mirkaneessi.", "ዝርዝራት መግለጺኹም ኣረጋግጹ።"],
  "validation.inquiryMessageRequired": ["Write a message to the trader.", "ለነጋዴው መልዕክት ይጻፉ።", "Daldalaaf ergaa barreessi.", "ነቲ ነጋዳይ መልእኽቲ ጸሓፉ።"],
  "validation.messageRequired": ["Write your message.", "መልዕክትዎን ይጻፉ።", "Ergaa kee barreessi.", "መልእኽትኹም ጸሓፉ።"],
  "validation.subjectRequired": ["Enter a subject.", "ርዕስ ያስገቡ።", "Mata-duree galchi.", "ኣርእስቲ ኣእትዉ።"],
  "validation.titleRequired": ["Enter a title.", "ርዕስ ያስገቡ።", "Mata-duree galchi.", "ኣርእስቲ ኣእትዉ።"],
  "validation.chooseIntent": ["Choose Buy or Sell to continue.", "ለመቀጠል ግዢ ወይም ሽያጭ ይምረጡ።", "Itti fufuuf Bitaa ykn Gurgurtaa filadhu.", "ንምቕጻል ዕድጊ ወይ መሸጣ ምረጹ።"],
  "validation.chooseCategory": ["Choose a category.", "ምድብ ይምረጡ።", "Ramaddii filadhu.", "ምድብ ምረጹ።"],
  "validation.chooseProduct": ["Choose a product.", "ምርት ይምረጡ።", "Oomisha filadhu.", "ፍርያት ምረጹ።"],
  "validation.chooseUnit": ["Choose a unit.", "መለኪያ ይምረጡ።", "Safartuu filadhu.", "መለክዒ ምረጹ።"],
  "validation.quantityPositive": ["Enter the quantity as a number greater than 0.", "መጠኑን ከ0 በላይ በሆነ ቁጥር ያስገቡ።", "Hamma lakkoofsa 0 caaluun galchi.", "ብዝሒ ብካብ 0 ዝዓቢ ቁጽሪ ኣእትዉ።"],
  "validation.priceNonNegative": ["Enter a price of 0 or more.", "0 ወይም ከዚያ በላይ ዋጋ ያስገቡ።", "Gatii 0 ykn isaa ol galchi.", "0 ወይ ካብኡ ንላዕሊ ዋጋ ኣእትዉ።"],
  "validation.expiryRequired": ["Choose when the post expires.", "ልጥፉ የሚያበቃበትን ቀን ይምረጡ።", "Yeroo maxxansi xumuramu filadhu.", "ልጥፍ ዝውድኣሉ ዕለት ምረጹ።"],
  "validation.expiryPast": ["The expiration date cannot be in the past.", "የማብቂያ ቀኑ ያለፈ ሊሆን አይችልም።", "Guyyaan xumuraa kan darbe ta'uu hin danda'u.", "ዕለት ምውዳእ ዝሓለፈ ክኸውን ኣይክእልን።"],
  "validation.expiryTooFar": ["Choose an expiration date within one year.", "በአንድ ዓመት ውስጥ የሚያበቃበትን ቀን ይምረጡ።", "Guyyaa xumuraa waggaa tokko keessatti filadhu.", "ኣብ ውሽጢ ሓደ ዓመት ዝውድኣሉ ዕለት ምረጹ።"],
  "validation.dateInvalid": ["Enter a valid date.", "ትክክለኛ ቀን ያስገቡ።", "Guyyaa sirrii galchi.", "ቅኑዕ ዕለት ኣእትዉ።"],
  "validation.imageLink": ["Use a full image link starting with https://.", "በ https:// የሚጀምር ሙሉ የምስል ሊንክ ይጠቀሙ።", "Liinkii suuraa guutuu https:// jalqabu fayyadami.", "ብ https:// ዝጅምር ምሉእ ሊንክ ስእሊ ተጠቐሙ።"],
  "validation.linkInvalid": ["Use a full link starting with https://.", "በ https:// የሚጀምር ሙሉ ሊንክ ይጠቀሙ።", "Liinkii guutuu https:// jalqabu fayyadami.", "ብ https:// ዝጅምር ምሉእ ሊንክ ተጠቐሙ።"],
  "validation.duplicateProduct": ["Products {first} and {second} are the same. Choose a different grade or detail, or remove one.", "ምርት {first} እና {second} አንድ ናቸው። ሌላ ደረጃ ወይም ዝርዝር ይምረጡ፣ ወይም አንዱን ያስወግዱ።", "Oomishni {first} fi {second} tokkuma. Sadarkaa ykn bal'ina biraa filadhu, ykn tokko haqi.", "ፍርያት {first} ን {second} ን ሓደ እዮም። ካልእ ደረጃ ወይ ዝርዝር ምረጹ፣ ወይ ሓደ ኣልግሱ።"],
  "validation.gradeRequired": ["Choose a grade: this coffee is posted more than once.", "ደረጃ ይምረጡ፤ ይህ ቡና ከአንድ ጊዜ በላይ ተለጥፏል።", "Sadarkaa filadhu: bunni kun si'a tokkoo ol maxxanfameera.", "ደረጃ ምረጹ፤ እዚ ቡን ካብ ሓደ ግዜ ንላዕሊ ተለጢፉ ኣሎ።"],
  "validation.productProblem": ["Product {index}: {problem}", "ምርት {index}፦ {problem}", "Oomisha {index}: {problem}", "ፍርያት {index}፦ {problem}"],
  "validation.numberInvalid": ["Enter a number.", "ቁጥር ያስገቡ።", "Lakkoofsa galchi.", "ቁጽሪ ኣእትዉ።"],
  "validation.reasonRequired": ["Give a reason of 3 to 500 characters.", "ከ3 እስከ 500 ፊደላት ያለው ምክንያት ይስጡ።", "Sababa qubee 3 hanga 500 qabu kenni.", "ካብ 3 ክሳብ 500 ፊደላት ዘለዎ ምኽንያት ሃቡ።"],
});
