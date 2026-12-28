// CR-149: 26 invented ads from twelve fields, 13 English and 13 German, with the right answer written down BEFORE lib/v2/decides was written. Every company, place of work and person is made up.
// A condition: what ends an application before the rest is read. Its kind, how strict the ad's own words make it, and a piece of the ad's sentence.
//   language: a language at a level. enrolment: being enrolled as a student. licence: a driving licence. years: a number of years of experience. degree: a degree or a completed training of a certain kind.
//   office: fixed days or presence in one place. tool: a tool the ad says is used every day. permit: the right to work (the page never judges it).
//   strict: "must" the ad's words say it is needed; "nice" the ad calls it a plus; "unsaid" the ad does not say.
export type Kind = "language" | "enrolment" | "licence" | "years" | "degree" | "office" | "tool" | "permit";
export type Strict = "must" | "nice" | "unsaid";
export type Expected = [kind: Kind, strict: Strict, piece: string];
export type InventedAd = { id: string; field: string; german: boolean; text: string; expected: Expected[] };

const ad = (id: string, field: string, german: boolean, lines: string[], expected: Expected[]): InventedAd => ({ id, field, german, text: lines.join("\n"), expected });

export const ADS: InventedAd[] = [
  ad("E1", "office", false, [
    "Office Coordinator, Sample Media Ltd, Leeds",
    "We have been serving local businesses for 25 years.",
    "What you will do",
    "Keep the diary and order supplies",
    "Requirements",
    "At least 2 years of office experience",
    "Fluent English, written and spoken",
    "Confident with email and spreadsheets",
    "A driving licence is a plus",
    "What we offer",
    "German classes paid by the company",
    "25 days of holiday",
  ], [["years", "must", "2 years of office experience"], ["language", "must", "Fluent English"], ["licence", "nice", "driving licence"]]),

  ad("E2", "software", false, [
    "Junior Developer, Example Apps GmbH",
    "Our office is in Hamburg, but the team works fully remote.",
    "You have built something with TypeScript.",
    "No degree required.",
    "You write clear English.",
    "Nice to have: a degree in computer science",
    "We offer flexible hours and a learning budget of 1,000 euros a year.",
  ], [["degree", "nice", "degree in computer science"]]),

  ad("E3", "nursing", false, [
    "Registered Nurse, Sample Care Home, Bristol",
    "Essential",
    "A nursing degree or diploma",
    "A full UK driving licence is required, as you will visit residents' families.",
    "You must have the right to work in the UK.",
    "Desirable",
    "Two years of experience in elderly care",
  ], [["degree", "must", "nursing degree"], ["licence", "must", "driving licence"], ["permit", "must", "right to work"], ["years", "nice", "Two years of experience"]]),

  ad("E4", "warehouse", false, [
    "Warehouse Operative, Example Logistics",
    "Shifts start at 6 am. The site is in Swindon.",
    "You will use a handheld scanner every day.",
    "Forklift licence preferred.",
    "No experience needed, we train you.",
    "Safety shoes are provided.",
  ], [["tool", "unsaid", "handheld scanner every day"], ["licence", "nice", "Forklift licence"]]),

  ad("E5", "marketing", false, [
    "Marketing Working Student, Sample Brands AG",
    "You must be enrolled at a university in Berlin for the whole contract.",
    "You are in the office in Berlin three days a week.",
    "Good German (B2 or better) and very good English",
    "First experience with social media is a bonus.",
  ], [["enrolment", "must", "enrolled at a university"], ["office", "unsaid", "three days a week"], ["language", "unsaid", "Good German (B2"]]),

  ad("E6", "finance", false, [
    "Accountant, Example Finance Ltd",
    "You bring a minimum of five years in accounting.",
    "A degree in finance or a completed accounting qualification is required.",
    "You work in SAP daily.",
    "We are an equal opportunities employer and have grown for 10 years in a row.",
    "Hybrid working: two days per week at our Manchester office.",
  ], [["years", "must", "five years in accounting"], ["degree", "must", "degree in finance"], ["tool", "unsaid", "SAP daily"], ["office", "unsaid", "two days per week"]]),

  ad("E7", "retail", false, [
    "Shop Assistant, Sample Corner Store",
    "We look for friendly people who like talking to customers.",
    "Weekend work now and then.",
    "Experience is helpful but not necessary.",
    "You do not need a driving licence.",
    "Staff discount and free coffee.",
  ], []),

  ad("E8", "hospitality", false, [
    "Front Desk Agent, Example Hotel Vienna",
    "Must have: fluent German and English",
    "Previous reception experience is an advantage",
    "You are happy to work shifts.",
    "We offer: meals on duty, a language course, 30 days off",
  ], [["language", "must", "fluent German and English"]]),

  ad("E9", "education", false, [
    "Teaching Assistant, Sample Primary School",
    "A clean background check is required before your first day.",
    "You hold a Level 3 childcare qualification.",
    "You have the right to work in Ireland.",
    "Experience with children is desirable.",
  ], [["degree", "unsaid", "childcare qualification"], ["permit", "unsaid", "right to work"]]),

  ad("E10", "customer service", false, [
    "Support Agent (remote), Example Software",
    "Native-level French is essential, as you will answer French customers.",
    "3+ years in customer support required.",
    "Zendesk is what you will live in every day.",
    "Visa sponsorship is not available for this role.",
    "Our company was founded 8 years ago.",
  ], [["language", "must", "Native-level French"], ["years", "must", "3+ years in customer support"], ["tool", "unsaid", "every day"], ["permit", "unsaid", "Visa sponsorship"]]),

  ad("E11", "engineering", false, [
    "Mechanical Design Engineer, Sample Motion Ltd",
    "Requirements:",
    "Bachelor's degree in mechanical engineering",
    "CAD experience, ideally SolidWorks",
    "Based on site in Coventry, Monday to Friday",
    "A Master's degree would be a plus",
  ], [["degree", "must", "Bachelor's degree"], ["office", "must", "on site in Coventry"], ["degree", "nice", "Master's degree"]]),

  ad("E12", "data", false, [
    "Data Intern, Example Analytics",
    "You are currently studying statistics, maths or a related field.",
    "Python or R; SQL is a plus",
    "Interns get a mentor and a monthly team day.",
  ], [["enrolment", "unsaid", "currently studying"]]),

  ad("E13", "care", false, [
    "Care Worker, Sample Homecare",
    "You will drive between clients, so a driving licence and your own car are essential.",
    "You speak English well enough to write care notes.",
    "No qualifications needed: we pay for your care certificate.",
    "Twelve weeks of paid training.",
  ], [["licence", "must", "driving licence"], ["language", "unsaid", "speak English well"]]),

  ad("G1", "office", true, [
    "Sachbearbeiter (m/w/d), Muster Handel GmbH, Köln",
    "Seit 40 Jahren sind wir für unsere Kunden da.",
    "Dein Profil",
    "Eine abgeschlossene kaufmännische Ausbildung",
    "Mindestens 2 Jahre Berufserfahrung im Büro",
    "Sehr gute Deutschkenntnisse in Wort und Schrift",
    "SAP-Kenntnisse sind von Vorteil",
    "Wir bieten",
    "30 Tage Urlaub und Zuschuss zum Führerschein",
  ], [["degree", "unsaid", "kaufmännische Ausbildung"], ["years", "must", "2 Jahre Berufserfahrung"], ["language", "unsaid", "Deutschkenntnisse"]]),

  ad("G2", "software", true, [
    "Werkstudent Softwareentwicklung, Beispiel Systeme AG",
    "Voraussetzung ist eine Immatrikulation an einer Hochschule in München.",
    "Du arbeitest an zwei festen Tagen pro Woche in unserem Büro in München.",
    "Erste Erfahrung mit Java ist wünschenswert.",
    "Gute Englischkenntnisse",
  ], [["enrolment", "must", "Immatrikulation"], ["office", "unsaid", "zwei festen Tagen"], ["language", "unsaid", "Englischkenntnisse"]]),

  ad("G3", "nursing", true, [
    "Pflegefachkraft (m/w/d), Seniorenheim Musterhof",
    "Zwingend erforderlich: abgeschlossene Ausbildung als Pflegefachfrau oder Pflegefachmann",
    "Deutsch auf B2-Niveau ist Voraussetzung.",
    "Ein Führerschein ist nicht erforderlich.",
    "Wir übernehmen die Kosten für deine Weiterbildung.",
  ], [["degree", "must", "abgeschlossene Ausbildung"], ["language", "must", "Deutsch auf B2"]]),

  ad("G4", "logistics", true, [
    "Fahrer im Nahverkehr, Beispiel Transporte GmbH",
    "Führerschein Klasse CE zwingend",
    "Berufserfahrung als Fahrer von Vorteil",
    "Du arbeitest täglich mit dem digitalen Fahrtenschreiber.",
    "Arbeitsbeginn ab 5 Uhr in Dortmund.",
  ], [["licence", "must", "Führerschein Klasse CE"], ["tool", "unsaid", "täglich mit dem digitalen"]]),

  ad("G5", "marketing", true, [
    "Marketing Manager (m/w/d), Muster Marken SE",
    "Abgeschlossenes Studium im Bereich Marketing oder Vergleichbares",
    "Mindestens fünf Jahre Erfahrung im Markenmanagement",
    "Verhandlungssicheres Deutsch und Englisch",
    "3 Tage Präsenz in Frankfurt, 2 Tage mobil",
  ], [["degree", "unsaid", "Abgeschlossenes Studium"], ["years", "must", "fünf Jahre Erfahrung"], ["language", "unsaid", "Verhandlungssicheres Deutsch"], ["office", "unsaid", "3 Tage Präsenz"]]),

  ad("G6", "finance", true, [
    "Buchhalter (m/w/d), Beispiel Finanz GmbH",
    "Unverzichtbar sind 3 Jahre Berufserfahrung in der Buchhaltung.",
    "DATEV ist dein tägliches Werkzeug.",
    "Ein Studium der BWL ist ein Plus.",
    "Französischkenntnisse sind von Vorteil.",
    "Homeoffice ist bei uns frei wählbar.",
  ], [["years", "must", "3 Jahre Berufserfahrung"], ["tool", "unsaid", "tägliches Werkzeug"], ["degree", "nice", "Studium der BWL"], ["language", "nice", "Französischkenntnisse"]]),

  ad("G7", "retail", true, [
    "Aushilfe im Verkauf, Muster Markt",
    "Du bist freundlich und packst gern mit an.",
    "Keine Vorkenntnisse nötig.",
    "Flexible Einsätze auch am Samstag.",
    "Wir bieten Mitarbeiterrabatt und ein nettes Team.",
  ], []),

  ad("G8", "hospitality", true, [
    "Servicekraft, Gasthaus Beispiel, Salzburg",
    "Du sprichst fließend Deutsch.",
    "Italienisch ist von Vorteil, aber kein Muss.",
    "Eine Ausbildung in der Gastronomie ist wünschenswert.",
    "Du hast eine gültige Arbeitserlaubnis für Österreich.",
  ], [["language", "unsaid", "fließend Deutsch"], ["language", "nice", "Italienisch"], ["degree", "nice", "Ausbildung in der Gastronomie"], ["permit", "unsaid", "Arbeitserlaubnis"]]),

  ad("G9", "education", true, [
    "Erzieher (m/w/d), Kita Sonnenblume",
    "Du hast eine abgeschlossene Ausbildung als Erzieher.",
    "Ein Masernschutz ist gesetzlich vorgeschrieben.",
    "Unsere Kita gibt es seit 12 Jahren.",
    "Wir bieten 2 Tage Fortbildung im Jahr.",
  ], [["degree", "unsaid", "abgeschlossene Ausbildung"]]),

  ad("G10", "customer service", true, [
    "Mitarbeiter Kundenservice, Beispiel Versicherung",
    "Das musst du mitbringen",
    "Deutsch als Muttersprache oder auf C1-Niveau",
    "Anwesenheit an mindestens 4 Tagen pro Woche im Büro in Nürnberg",
    "Das wäre schön",
    "Erfahrung im Versicherungswesen",
  ], [["language", "must", "Deutsch als Muttersprache"], ["office", "must", "4 Tagen pro Woche"]]),

  ad("G11", "engineering", true, [
    "Bauleiter (m/w/d), Muster Bau AG",
    "Abgeschlossenes Studium des Bauingenieurwesens ist Voraussetzung",
    "Führerschein Klasse B erforderlich",
    "Du hast idealerweise 3 Jahre Erfahrung auf Baustellen.",
    "Sicherer Umgang mit MS Office",
    "Wir stellen dir einen Firmenwagen.",
  ], [["degree", "must", "Studium des Bauingenieurwesens"], ["licence", "must", "Führerschein Klasse B"], ["years", "nice", "3 Jahre Erfahrung"]]),

  ad("G12", "data", true, [
    "Praktikum Datenanalyse, Beispiel Daten GmbH",
    "Du bist für die gesamte Dauer als Student eingeschrieben.",
    "Du arbeitest jeden Tag mit Excel und Power BI.",
    "Englisch ist unsere Teamsprache.",
    "Start ab März, Dauer 6 Monate.",
  ], [["enrolment", "unsaid", "eingeschrieben"], ["tool", "unsaid", "jeden Tag mit Excel"], ["language", "unsaid", "Englisch ist unsere Teamsprache"]]),

  ad("G13", "care", true, [
    "Alltagsbegleiter (m/w/d), Pflegedienst Musterweg",
    "Du brauchst einen Führerschein, denn du fährst zu unseren Kunden.",
    "Gute Deutschkenntnisse sind erforderlich.",
    "Ein Abschluss ist nicht nötig, wir schulen dich.",
    "Deine Vorteile: Tankgutschein und Jobrad",
  ], [["licence", "must", "Führerschein"], ["language", "must", "Deutschkenntnisse"]]),
];
