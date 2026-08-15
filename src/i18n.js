// Core UI strings translated for all 5 languages named in the spec.
// Pidgin, Hausa, Yoruba, Igbo translations cover the everyday screens a
// seller uses constantly (home, add sale/expense, nav, reports headers).
// Longer explanatory text (About Us, spec legalese) stays in English for
// now — those are read once, not daily-use strings.

export const LANGS = [
  { code: "en", label: "English" },
  { code: "ha", label: "Hausa" },
  { code: "pcm", label: "Pidgin" },
  { code: "yo", label: "Yoruba" },
  { code: "ig", label: "Igbo" },
];

const STRINGS = {
  chooseLanguage: { en: "Choose your language", ha: "Zaɓi yaren ku", pcm: "Choose your language", yo: "Yan èdè rẹ", ig: "Họrọ asụsụ gị" },
  tagline: { en: "Your sales. Your record. Your credit.", ha: "Tallace-tallacenku. Rikodinku. Bashinku.", pcm: "Your sales. Your record. Your credit.", yo: "Títà rẹ. Àkọsílẹ̀ rẹ. Kírẹ́dítì rẹ.", ig: "Ire ere gị. Ndekọ gị. Kredit gị." },
  changeAnytime: { en: "You can change this anytime in Settings.", ha: "Kuna iya canza wannan a kowane lokaci a Saitunan.", pcm: "You fit change am anytime for Settings.", yo: "O lè yí èyí padà nígbàkigbà nínú Ètò.", ig: "Ị nwere ike ịgbanwe nke a mgbe ọ bụla na Ntọala." },
  continue: { en: "Continue", ha: "Ci gaba", pcm: "Continue", yo: "Tẹsiwaju", ig: "Gaa n'ihu" },
  createAccount: { en: "Create your account", ha: "Ƙirƙiri asusun ku", pcm: "Create your account", yo: "Ṣẹ̀dá àkántì rẹ", ig: "Mepụta akaụntụ gị" },
  justNamePhoneEmail: { en: "Just your name, phone and email — no codes, no passwords.", ha: "Sunanka, lambar waya da imel kawai — babu lambar tabbatarwa, babu kalmar sirri.", pcm: "Just your name, phone and email — no code, no password.", yo: "Orúkọ rẹ, nọ́mbà fóònù àti ímeèlì nìkan — kò sí kóòdù, kò sí ọ̀rọ̀ìgbaniwọlé.", ig: "Naanị aha gị, nọmba ekwentị na email — enweghị koodu, enweghị okwuntughe." },
  fullName: { en: "Full name", ha: "Cikakken suna", pcm: "Full name", yo: "Orúkọ kíkún", ig: "Aha zuru ezu" },
  phoneNumber: { en: "Phone number", ha: "Lambar waya", pcm: "Phone number", yo: "Nọ́mbà fóònù", ig: "Nọmba ekwentị" },
  emailAddress: { en: "Email address", ha: "Adireshin imel", pcm: "Email address", yo: "Àdírẹ́sì ímeèlì", ig: "Adreesị email" },
  tellUsBusiness: { en: "Tell us about your business", ha: "Gaya mana game da kasuwancin ku", pcm: "Tell us about your business", yo: "Sọ fún wa nípa iṣòwò rẹ", ig: "Gwa anyị maka azụmahịa gị" },
  businessName: { en: "Business name", ha: "Sunan kasuwanci", pcm: "Business name", yo: "Orúkọ iṣòwò", ig: "Aha azụmahịa" },
  businessType: { en: "Business type", ha: "Nau'in kasuwanci", pcm: "Business type", yo: "Irú iṣòwò", ig: "Ụdị azụmahịa" },
  state: { en: "State", ha: "Jiha", pcm: "State", yo: "Ìpínlẹ̀", ig: "Steeti" },
  town: { en: "Town", ha: "Gari", pcm: "Town", yo: "Ìlú", ig: "Obodo" },
  finishSetup: { en: "Finish setup", ha: "Kammala saitin", pcm: "Finish setup", yo: "Parí ìṣètò", ig: "Mechaa ntọala" },
  goodMorning: { en: "Good morning", ha: "Barka da safiya", pcm: "Good morning", yo: "Ẹ káàrọ̀", ig: "Ụtụtụ ọma" },
  goodAfternoon: { en: "Good afternoon", ha: "Barka da rana", pcm: "Good afternoon", yo: "Ẹ káàsán", ig: "Ehihie ọma" },
  goodEvening: { en: "Good evening", ha: "Barka da yamma", pcm: "Good evening", yo: "Ẹ káalẹ́", ig: "Mgbede ọma" },
  todaysSummary: { en: "Today's summary", ha: "Takaitawar yau", pcm: "Today summary", yo: "Àkótán òní", ig: "Nchịkọta taa" },
  sales: { en: "Sales", ha: "Tallace-tallace", pcm: "Sales", yo: "Títà", ig: "Ire ere" },
  expenses: { en: "Expenses", ha: "Kashe kuɗi", pcm: "Expenses", yo: "Ìnáwó", ig: "Mmefu" },
  profitToday: { en: "Profit today", ha: "Riba yau", pcm: "Profit today", yo: "Èrè òní", ig: "Uru taa" },
  addSale: { en: "Add Sale", ha: "Ƙara Tallace-tallace", pcm: "Add Sale", yo: "Fi Títà Kún", ig: "Tinye Ire ere" },
  addExpense: { en: "Add Expense", ha: "Ƙara Kashewa", pcm: "Add Expense", yo: "Fi Ìnáwó Kún", ig: "Tinye Mmefu" },
  recentEntries: { en: "Recent entries", ha: "Sabbin bayanai", pcm: "Recent entries", yo: "Àwọn ìtẹ̀wọlé àìpẹ́", ig: "Ndenye ọhụrụ" },
  seeAll: { en: "See all", ha: "Duba duka", pcm: "See all", yo: "Wo gbogbo rẹ̀", ig: "Lee ihe niile" },
  noEntriesYet: { en: "No entries yet. Tap “Add Sale” or “Add Expense” to start your record.", ha: "Babu bayanai tukuna. Danna “Ƙara Tallace-tallace” ko “Ƙara Kashewa” don fara rikodinku.", pcm: "No entry yet. Click “Add Sale” or “Add Expense” to start your record.", yo: "Kò sí àkọlé kankan síbẹ̀. Tẹ “Fi Títà Kún” tàbí “Fi Ìnáwó Kún” láti bẹ̀rẹ̀ àkọsílẹ̀ rẹ.", ig: "Enwebeghị ndenye. Pịa “Tinye Ire ere” ma ọ bụ “Tinye Mmefu” ka ị malite ndekọ gị." },
  home: { en: "Home", ha: "Gida", pcm: "Home", yo: "Ilé", ig: "Ụlọ" },
  reports: { en: "Reports", ha: "Rahotanni", pcm: "Reports", yo: "Ìjábọ̀", ig: "Akụkọ" },
  debt: { en: "Debt", ha: "Bashi", pcm: "Debt", yo: "Gbèsè", ig: "Ụgwọ" },
  profile: { en: "Profile", ha: "Bayanan martaba", pcm: "Profile", yo: "Ìpèlé", ig: "Profaịlụ" },
  save: { en: "Save", ha: "Ajiye", pcm: "Save", yo: "Fi pamọ́", ig: "Chekwaa" },
  saving: { en: "Saving…", ha: "Ana ajiyewa…", pcm: "Dey save…", yo: "Ń fi pamọ́…", ig: "Na-echekwa…" },
  singleItem: { en: "Single Item", ha: "Abu Ɗaya", pcm: "Single Item", yo: "Ohun Kan Ṣoṣo", ig: "Otu Ihe" },
  dayTotal: { en: "Day Total", ha: "Jimillar Rana", pcm: "Day Total", yo: "Àpapọ̀ Ọjọ́", ig: "Mkpokọta Ụbọchị" },
  amount: { en: "Amount", ha: "Adadi", pcm: "Amount", yo: "Iye owó", ig: "Ego ole" },

  // Profile / settings
  profileSettings: { en: "Profile & Settings", ha: "Bayani da Saituna", pcm: "Profile & Settings", yo: "Ìpèlé àti Ètò", ig: "Profaịlụ na Ntọala" },
  editBusinessInfo: { en: "Edit business info", ha: "Gyara bayanan kasuwanci", pcm: "Edit business info", yo: "Ṣàtúnṣe àlàyé iṣòwò", ig: "Dezie ozi azụmahịa" },
  changeLanguage: { en: "Change language", ha: "Canza yare", pcm: "Change language", yo: "Yí èdè padà", ig: "Gbanwee asụsụ" },
  notificationSettings: { en: "Notification settings", ha: "Saitunan sanarwa", pcm: "Notification settings", yo: "Ètò ìfitónilétí", ig: "Ntọala mgbaama" },
  privacyTerms: { en: "Privacy Policy & Terms", ha: "Manufar Sirri da Sharuɗɗa", pcm: "Privacy Policy & Terms", yo: "Òfin Àṣírí àti Àwọn Òfin", ig: "Amụma Nzuzo na Usoro" },
  aboutUs: { en: "About Us", ha: "Game da Mu", pcm: "About Us", yo: "Nípa Wa", ig: "Maka Anyị" },
  logOut: { en: "Log out", ha: "Fita", pcm: "Log out", yo: "Jáde", ig: "Pụọ" },

  // Add sale/expense screen extras
  noNeedListItem: { en: "No need to list every item — just type today's total", ha: "Babu buƙatar rubuta kowane kaya — kawai rubuta jimillar yau", pcm: "No need list every item — just type today total", yo: "Kò yẹ kí o kọ gbogbo ohun kọ̀ọ̀kan — kàn kọ àpapọ̀ òní", ig: "Ị chọghị idepụta ihe ọ bụla — dee mkpokọta taa" },
  logThisTransaction: { en: "Log this one transaction as it happens.", ha: "Rubuta wannan ma'amala guda ɗaya yayin da take faruwa.", pcm: "Log this one transaction as e dey happen.", yo: "Ṣàkọsílẹ̀ ìtàjà kan ṣoṣo yìí bí ó ṣe ń ṣẹlẹ̀.", ig: "Dekọọ azụmahịa a naanị otu mgbe ọ na-eme." },
  whatDidYouSell: { en: "What did you sell? (optional)", ha: "Me kuka sayar? (na zaɓi)", pcm: "Wetin you sell? (optional)", yo: "Kí ni o tà? (yíyàn)", ig: "Gịnị ka ị rere? (nhọrọ)" },
  whatWasThisFor: { en: "What was this for? (optional)", ha: "Menene wannan don? (na zaɓi)", pcm: "Wetin be dis for? (optional)", yo: "Kí ni èyí fún? (yíyàn)", ig: "Gịnị ka nke a bụ? (nhọrọ)" },
  category: { en: "Category", ha: "Rukuni", pcm: "Category", yo: "Ẹ̀ka", ig: "Ụdị" },

  // Reports
  daily: { en: "Daily", ha: "Kullum", pcm: "Daily", yo: "Ojoojúmọ́", ig: "Kwa ụbọchị" },
  weekly: { en: "Weekly", ha: "Mako-mako", pcm: "Weekly", yo: "Ọ̀sọ̀sẹ̀", ig: "Kwa izu" },
  monthly: { en: "Monthly", ha: "Wata-wata", pcm: "Monthly", yo: "Oṣooṣù", ig: "Kwa ọnwa" },
  totalSales: { en: "Total sales", ha: "Jimillar tallace-tallace", pcm: "Total sales", yo: "Àpapọ̀ títà", ig: "Mkpokọta ire ere" },
  totalExpenses: { en: "Total expenses", ha: "Jimillar kashewa", pcm: "Total expenses", yo: "Àpapọ̀ ìnáwó", ig: "Mkpokọta mmefu" },
  profit: { en: "Profit", ha: "Riba", pcm: "Profit", yo: "Èrè", ig: "Uru" },
  allTransactions: { en: "All transactions", ha: "Duk ma'amaloli", pcm: "All transactions", yo: "Gbogbo ìtàjà", ig: "Azụmahịa niile" },
  exportPDF: { en: "Export PDF", ha: "Fitar da PDF", pcm: "Export PDF", yo: "Yọ PDF jáde", ig: "Wepụta PDF" },
  nothingRecorded: { en: "Nothing recorded yet.", ha: "Babu abin da aka rubuta tukuna.", pcm: "Nothing record yet.", yo: "Kò sí ohunkóhun tí a kọsílẹ̀ síbẹ̀.", ig: "Ọ dịbeghị ihe edekọrọ." },

  // Debt tracker
  debtTracker: { en: "Debt Tracker", ha: "Bin Bashi", pcm: "Debt Tracker", yo: "Olùtọ́jú Gbèsè", ig: "Ndeba Ụgwọ" },
  owedToMe: { en: "Owed to me", ha: "Ana bin ni bashi", pcm: "Owed to me", yo: "Tí wọ́n jẹ mí", ig: "Ndị ji m ụgwọ" },
  iOwe: { en: "I owe", ha: "Ina bin bashi", pcm: "I owe", yo: "Tí mo jẹ", ig: "M ji ụgwọ" },
  outstandingUnpaid: { en: "Outstanding, unpaid", ha: "Sauran, ba a biya ba", pcm: "Outstanding, unpaid", yo: "Tí ó ṣẹ́kù, tí a kò tí ì sanwó", ig: "Fọdụrụ, akwụghị ụgwọ" },
  add: { en: "Add", ha: "Ƙara", pcm: "Add", yo: "Fi kún", ig: "Tinye" },
  noRecordsYet: { en: "No records yet in this list.", ha: "Babu bayanai a wannan jerin tukuna.", pcm: "No record yet for dis list.", yo: "Kò sí àkọsílẹ̀ kankan nínú àtòjọ yìí síbẹ̀.", ig: "Enweghị ndekọ na ndepụta a." },
  paid: { en: "Paid", ha: "An biya", pcm: "Paid", yo: "Ó sanwó", ig: "Akwụọla" },
  unpaid: { en: "Unpaid", ha: "Ba a biya ba", pcm: "Unpaid", yo: "Kò sanwó", ig: "Akwụghị ụgwọ" },
  name: { en: "Name", ha: "Suna", pcm: "Name", yo: "Orúkọ", ig: "Aha" },
  reason: { en: "Reason (optional)", ha: "Dalili (na zaɓi)", pcm: "Reason (optional)", yo: "Ìdí (yíyàn)", ig: "Ihe kpatara ya (nhọrọ)" },
  saveRecord: { en: "Save record", ha: "Ajiye bayani", pcm: "Save record", yo: "Fi àkọsílẹ̀ pamọ́", ig: "Chekwaa ndekọ" },

  // Health / loan
  businessHealthScore: { en: "Business Health Score", ha: "Makin Lafiyar Kasuwanci", pcm: "Business Health Score", yo: "Àmì Ìlera Iṣòwò", ig: "Akara Ahụike Azụmahịa" },
  loanReadiness: { en: "Loan-Readiness", ha: "Shirye don Bashi", pcm: "Loan-Readiness", yo: "Ìmúrasílẹ̀ fún Awin", ig: "Njikere Mbinye Ego" },
  daysLogged: { en: "Days logged", ha: "Kwanakin da aka rubuta", pcm: "Days log", yo: "Àwọn ọjọ́ tí a kọsílẹ̀", ig: "Ụbọchị edekọrọ" },
  score: { en: "Score", ha: "Maki", pcm: "Score", yo: "Àmì", ig: "Akara" },

  // Signup extras
  alreadyHaveAccount: { en: "Already have an account? Log in", ha: "Kuna da asusun tuni? Shiga", pcm: "You get account already? Log in", yo: "Ǹjẹ́ o ti ní àkántì? Wọlé", ig: "Ị nwerelarị akaụntụ? Banye" },
  logIn: { en: "Log in", ha: "Shiga", pcm: "Log in", yo: "Wọlé", ig: "Banye" },
  newHere: { en: "New here? Create an account", ha: "Sabo ne a nan? Ƙirƙiri asusu", pcm: "New here? Create account", yo: "Ṣé o ṣẹ̀ṣẹ̀ dé níhìn-ín? Ṣẹ̀dá àkántì", ig: "Ị bụ ọhụrụ ebe a? Mepụta akaụntụ" },
  loginPrompt: { en: "Enter the phone number and email you signed up with — no code needed.", ha: "Shigar da lambar waya da imel da kuka yi rajista da su — babu buƙatar lamba.", pcm: "Enter di phone number and email wey you use register — no code need.", yo: "Tẹ nọ́mbà fóònù àti ímeèlì tí o fi forúkọsílẹ̀ sí — kò sí kóòdù tí a nílò.", ig: "Tinye nọmba ekwentị na email i ji debanye aha — enweghị koodu achọrọ." },
};

export function t(lang, key) {
  const entry = STRINGS[key];
  if (!entry) return key;
  return entry[lang] || entry.en;
}
