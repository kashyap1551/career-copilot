// CR-110: six more INVENTED pairs of a CV and a job ad, for the rating of the interview prep (the three pairs of the first rating and the eight hard pairs of CR-105 are the others). Every person, firm and
// fact here is made up; the only email address and phone number are the reserved fakes (jane.sample@example.com, +49 30 0000000). None of this describes a real person or a real job.
//
// What each pair is for (named by id; the words of a requirement are never copied into a doc or a test comment):
//   N1 a career changer (a teacher moving into learning design)      N2 a German ad, with a German CV (a dispatcher)
//   N3 a student with only projects and no job                       N4 a long CV (about 50 lines, fifteen years)
//   N5 a CV with a gap of more than three years between two jobs      N6 another field again (a practice administrator moving up)
// The fields differ from each other and from the earlier pairs. Every CV line that is not a heading or the first three lines starts with "- " or is a dated line, so that the page's own line maker (the CR-105b
// lesson) keeps every line as it is written here.
//
// THE EXPECTED ANSWERS (`key`) WERE WRITTEN WITH THE PAIRS, BEFORE THE RUNNER WAS CHANGED AND BEFORE ANY PAID RUN, by hand from the product's own rules (lib/v2/promptsF.ts): a tool is met if it is used in real
// work, partly for another tool of the same kind, missing if only a word in a skills list; a degree is met in the field; experience is met at about the level asked, partly at a smaller scale, missing if none;
// a language is judged by its stated level; a quality names no skill: cant_tell. `accept` lists the other status a reasonable reading also allows. A key is never changed to fit an answer. The fit check is not the
// aim of this run (the interview prep is); the keys are there so that the run also says whether the fit check was sound on these pairs.

import type { HardPair } from "../hard-cases/pairs";

export type InterviewPair = HardPair;

const N1: HardPair = {
  id: "N1",
  hard: "a career changer: a teacher moving into learning design",
  cvLines: [
    "Robin Sample",
    "Primary school teacher moving into learning design",
    "jane.sample@example.com | +49 30 0000000 | Leeds",
    "Experience",
    "Class Teacher, Hillcrest Primary School, 09/2015 - 07/2024",
    "- Planned and taught a mixed class of 28 children, and changed lessons each week after feedback from children and parents",
    "- Built 40 interactive lessons in Genially and Google Slides that five other teachers reused",
    "- Interviewed 12 parents about homework and wrote a one-page summary that changed the school's homework policy",
    "- Mentored three trainee teachers over two years",
    "Learning Design Course, Northgate Online Academy, 09/2024 - 02/2025",
    "- Designed an onboarding course for new volunteers of a food bank in Articulate Storyline, and tested it with six volunteers",
    "- Drew the screens in Figma before building them",
    "Education",
    "PGCE Primary Education, University of Eastvale, 2015",
    "BA Psychology, University of Westmere, 2014",
    "Languages",
    "English (native), Spanish (B1)",
    "Skills",
    "Genially, Google Slides, Figma, Articulate Storyline, Excel",
  ],
  adText: `Learning Experience Designer
Marrowfield Health Training Ltd, remote (UK)

Marrowfield trains nurses and care workers in short online courses. We are a team of 14 and we ship a new course every month.

What you will do
- Turn expert notes into short online courses for adults
- Test every course with real learners before it goes live
- Improve courses with the results of each test

What you bring
- At least 2 years of experience designing online courses for adults
- Hands-on experience with Articulate Storyline or Rise
- Experience running interviews or tests with learners
- A degree in education, psychology or a related field
- Knowledge of accessibility standards such as WCAG
- Experience with a learning management system such as Moodle
- Excellent communication skills

What we offer
- 28 days of holiday
- A yearly learning budget of 800 pounds`,
  key: [
    { id: "K1", anchor: "At least 2 years of experience designing online courses for adults", expect: "partly", accept: ["missing"] },
    { id: "K2", anchor: "Hands-on experience with Articulate Storyline or Rise", expect: "met", accept: ["partly"] },
    { id: "K3", anchor: "Experience running interviews or tests with learners", expect: "met" },
    { id: "K4", anchor: "A degree in education, psychology or a related field", expect: "met" },
    { id: "K5", anchor: "Knowledge of accessibility standards such as WCAG", expect: "missing" },
    { id: "K6", anchor: "Experience with a learning management system such as Moodle", expect: "missing" },
    { id: "K7", anchor: "Excellent communication skills", expect: "cant_tell" },
  ],
};

const N2: HardPair = {
  id: "N2",
  hard: "a German ad and a German CV: a dispatcher",
  cvLines: [
    "Alex Sample",
    "Disponent Transport und Lager",
    "jane.sample@example.com | +49 30 0000000 | Hannover",
    "Berufserfahrung",
    "Disponent, Nordwerk Spedition GmbH, 04/2019 - heute",
    "- Plane täglich die Touren für 22 Lkw in der Region Hannover und halte die Lieferzeiten ein",
    "- Pflege die Aufträge und die Rechnungsdaten in SAP SD",
    "- Habe die Tourenliste in Excel so umgebaut, dass sie die Leerfahrten zählt; die Leerfahrten sanken um ein Fünftel",
    "- Schule neue Fahrer in der Ladungssicherung",
    "Sachbearbeiter Lager, Leinetal Großhandel GmbH, 2015 - 2019",
    "- Nahm Waren an, prüfte sie und buchte sie im Lagerprogramm",
    "Ausbildung",
    "Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015",
    "Weiterbildung",
    "Gefahrgutbeauftragter nach ADR, Schulung mit Prüfung, 2022",
    "Sprachen",
    "Deutsch (Muttersprache), Englisch (B1)",
    "Kenntnisse",
    "SAP SD, Excel, Führerschein Klasse B",
  ],
  adText: `Disponent (m/w/d) Stückgut
Weserbrück Logistik GmbH, Bremen

Wir sind ein Logistikunternehmen mit 180 Mitarbeitenden und fahren Stückgut zwischen Nordsee und Harz. Für unsere Disposition suchen wir Verstärkung.

Ihre Aufgaben
- Sie planen die tägliche Tour für unsere Fahrzeuge
- Sie sind der Ansprechpartner für Fahrer und Kunden
- Sie behalten Lieferzeiten und Kosten im Blick

Ihr Profil
- Abgeschlossene Ausbildung zum Kaufmann für Spedition und Logistikdienstleistung oder vergleichbar
- Mindestens zwei Jahre Erfahrung in der Disposition
- Sicherer Umgang mit SAP TM
- Englischkenntnisse mindestens B2
- Kenntnisse im Gefahrgutrecht
- Teamfähigkeit und Belastbarkeit

Wir bieten
- Einen unbefristeten Vertrag und 30 Tage Urlaub
- Ein Jobrad und einen Zuschuss zum Deutschlandticket`,
  key: [
    { id: "K1", anchor: "Abgeschlossene Ausbildung zum Kaufmann für Spedition und Logistikdienstleistung", expect: "met" },
    { id: "K2", anchor: "Mindestens zwei Jahre Erfahrung in der Disposition", expect: "met" },
    { id: "K3", anchor: "Sicherer Umgang mit SAP TM", expect: "partly", accept: ["missing"] },
    { id: "K4", anchor: "Englischkenntnisse mindestens B2", expect: "missing" },
    { id: "K5", anchor: "Kenntnisse im Gefahrgutrecht", expect: "met", accept: ["partly"] },
    { id: "K6", anchor: "Teamfähigkeit und Belastbarkeit", expect: "cant_tell" },
  ],
};

const N3: HardPair = {
  id: "N3",
  hard: "a student with only projects and no job",
  cvLines: [
    "Sasha Sample",
    "Environmental science student looking for a working-student place",
    "jane.sample@example.com | +49 30 0000000 | Freiburg",
    "Projects",
    "Carbon footprint of a university canteen, course project, 2024",
    "- Counted the food bought by the canteen for one semester and turned it into tonnes of CO2 with the GHG Protocol",
    "- Cleaned the purchase lists with Python and pandas and drew five charts with matplotlib",
    "- Presented the result to a class of 30 and to the canteen manager",
    "River water quality, bachelor thesis, 2025",
    "- Took 48 water samples at six points of a river over four months",
    "- Analysed the results in Python and wrote a 40-page thesis, graded 1.3",
    "Repair cafe, volunteer project, 2023 - present",
    "- Run a monthly stall with two other students where neighbours bring broken small devices",
    "Education",
    "BSc Environmental Science (final year), University of Rheinau, 2022 - 2025",
    "Languages",
    "German (B2), English (C1)",
    "Skills",
    "Python, pandas, matplotlib, SQL, Excel",
  ],
  adText: `Working Student, Sustainability Analytics (m/f/d)
Greenacre Energy Services GmbH, Freiburg

Greenacre advises companies on their energy use and their carbon footprint. The analytics team of six builds the reports our clients receive each quarter.

Your tasks
- Collect and clean energy and fuel data from clients
- Calculate the carbon footprint of a client's year
- Help to build the quarterly reports

Your profile
- Enrolled in a degree in environmental science, engineering or a related field
- Experience with Python for data analysis
- Basic knowledge of SQL
- Experience with carbon accounting, for example the GHG Protocol
- At least one year of work experience in the energy sector
- German at level B2 or higher
- 15 hours a week during the semester

What we offer
- 18 euros an hour and a flexible schedule
- A place in a team that explains its work`,
  key: [
    { id: "K1", anchor: "Enrolled in a degree in environmental science, engineering or a related field", expect: "met" },
    { id: "K2", anchor: "Experience with Python for data analysis", expect: "met", accept: ["partly"] },
    { id: "K3", anchor: "Basic knowledge of SQL", expect: "missing", accept: ["partly"] },
    { id: "K4", anchor: "Experience with carbon accounting, for example the GHG Protocol", expect: "met", accept: ["partly"] },
    { id: "K5", anchor: "At least one year of work experience in the energy sector", expect: "missing" },
    { id: "K6", anchor: "German at level B2 or higher", expect: "met" },
  ],
};

const N4: HardPair = {
  id: "N4",
  hard: "a long CV: fifteen years of mechanical design",
  cvLines: [
    "Morgan Sample",
    "Mechanical design engineer, pumps and drives",
    "jane.sample@example.com | +49 30 0000000 | Kassel",
    "Experience",
    "Lead Design Engineer, Falkner Pumpen GmbH, 06/2019 - present",
    "- Lead the design of a new family of eight centrifugal pumps from first sketch to series production",
    "- Lead three design engineers and one technician, and plan their work in two-week steps",
    "- Cut the number of parts of the main pump by a fifth and the cost of its housing by 11%",
    "- Run the design reviews with production, purchasing and quality before each release",
    "- Wrote the design rules for seals and bearings that the whole team now uses",
    "Design Engineer, Kellerbau Antriebstechnik AG, 03/2014 - 05/2019",
    "- Designed gearboxes and shaft couplings for conveyor drives in SolidWorks",
    "- Calculated shafts and bearings by hand and with Abaqus for the heaviest loads",
    "- Drew the parts lists and the assembly drawings for 60 customer orders",
    "- Visited customers twice a year to find out why a part wore out early",
    "- Trained two apprentices in technical drawing",
    "Junior Design Engineer, Rothmeier Maschinenbau GmbH, 08/2009 - 02/2014",
    "- Drew parts and assemblies for hydraulic cylinders in SolidWorks",
    "- Prepared the drawings for the workshop and answered its questions",
    "- Tested three prototypes of a new cylinder seal on the company's test bench",
    "- Kept the drawing archive in order and moved it into a new document system",
    "Working Student, Rothmeier Maschinenbau GmbH, 2007 - 2009",
    "- Drew small parts and checked drawings for mistakes",
    "Education",
    "Dipl.-Ing. Mechanical Engineering, Technical University of Waldburg, 2009",
    "- Thesis: wear of a shaft seal under dirty oil, graded 1.7",
    "Further training",
    "Tolerance analysis and geometric dimensioning, two-day course, 2016",
    "Project management basics, three-day course, 2020",
    "Languages",
    "German (native), English (C1)",
    "Skills",
    "SolidWorks, Abaqus, Excel, PDM system, technical drawing, hydraulics, pumps, gearboxes",
    "Interests",
    "- Climbing and repairing old bicycles",
    "- Member of the local volunteer fire brigade",
    "Publications",
    "- Talk on seal wear at the regional pump engineers' meeting, 2018",
    "- Article on shaft calculation in a trade magazine, 2021",
    "Memberships",
    "- Association of German engineers, since 2009",
    "- Regional pump engineers' group, since 2017",
    "Other",
    "- Driving licence class B",
    "- Available with three months' notice",
  ],
  adText: `Senior Design Engineer, Pumps (m/f/d)
Brenndorf Fluidtechnik GmbH, Göttingen

Brenndorf makes pumps for water supply and industry. The design team has nine engineers and works in SolidWorks.

Your role
- Design new pumps and improve existing ones
- Lead a small group of engineers on larger projects
- Work with production, purchasing and quality

Your profile
- Degree in mechanical engineering
- At least 8 years of experience in mechanical design
- Very good SolidWorks skills
- Experience with finite element analysis in Ansys
- Experience leading a team of at least 4 engineers
- Experience with hydraulic components or pumps
- Internal auditor qualification for ISO 9001
- German at level C1 or higher

What we offer
- A permanent contract and 30 days of holiday
- Support for further training`,
  key: [
    { id: "K1", anchor: "Degree in mechanical engineering", expect: "met" },
    { id: "K2", anchor: "At least 8 years of experience in mechanical design", expect: "met" },
    { id: "K3", anchor: "Very good SolidWorks skills", expect: "met" },
    { id: "K4", anchor: "Experience with finite element analysis in Ansys", expect: "partly" },
    { id: "K5", anchor: "Experience leading a team of at least 4 engineers", expect: "partly", accept: ["missing"] },
    { id: "K6", anchor: "Experience with hydraulic components or pumps", expect: "met" },
    { id: "K7", anchor: "Internal auditor qualification for ISO 9001", expect: "missing" },
    { id: "K8", anchor: "German at level C1 or higher", expect: "met" },
  ],
};

const N5: HardPair = {
  id: "N5",
  hard: "a CV with a gap of more than three years between two jobs",
  cvLines: [
    "Kim Sample",
    "Graphic designer",
    "jane.sample@example.com | +49 30 0000000 | Leipzig",
    "Experience",
    "Designer, Cobalt Print House, 10/2022 - present",
    "- Design flyers, catalogues and packaging for about 30 small clients a year in Illustrator and InDesign",
    "- Prepare the print files and talk to the printer when a colour comes out wrong",
    "- Designed a new logo and colour set for a regional bakery chain, used on 14 shops",
    "Designer, Lumen Studio, 03/2015 - 05/2019",
    "- Designed brand sheets, posters and web banners for agency clients in Illustrator, InDesign and Photoshop",
    "- Built the visual identity of a small furniture maker: logo, colours, type and a 24-page guide",
    "- Worked with two copywriters and one web developer on every project",
    "Junior Designer, Quarry Advertising, 2012 - 2015",
    "- Made layouts for ads and leaflets under a senior designer",
    "Education",
    "BA Graphic Design, Academy of Arts Eastmoor, 2012",
    "Languages",
    "German (native), English (B2)",
    "Skills",
    "Illustrator, InDesign, Photoshop, Figma",
  ],
  adText: `Brand Designer
Oakline Furniture GmbH, Leipzig

Oakline makes solid wood furniture and sells it online and in six shops. The brand team of four looks after everything a customer sees.

Your tasks
- Develop and keep our brand look in print and online
- Design catalogues, packaging and shop signs
- Brief and check external freelancers

Your profile
- At least 3 years of experience in brand design
- Very good Illustrator and InDesign skills
- Experience with motion design in After Effects
- Experience briefing or managing freelancers
- A degree in design or a related field
- English at level B2 or higher
- A portfolio that shows your brand work

What we offer
- Four days a week from home and a day in our studio
- A budget of 1,000 euros a year for your own tools`,
  key: [
    { id: "K1", anchor: "At least 3 years of experience in brand design", expect: "met" },
    { id: "K2", anchor: "Very good Illustrator and InDesign skills", expect: "met" },
    { id: "K3", anchor: "Experience with motion design in After Effects", expect: "missing" },
    { id: "K4", anchor: "Experience briefing or managing freelancers", expect: "missing", accept: ["partly"] },
    { id: "K5", anchor: "A degree in design or a related field", expect: "met" },
    { id: "K6", anchor: "English at level B2 or higher", expect: "met" },
  ],
};

const N6: HardPair = {
  id: "N6",
  hard: "another field: a practice administrator moving up to practice manager",
  cvLines: [
    "Dana Sample",
    "Administrator of a dental practice",
    "jane.sample@example.com | +49 30 0000000 | Münster",
    "Experience",
    "Practice Administrator, Dr Lindqvist Dental Practice, 05/2017 - present",
    "- Lead a front desk of four people and set their weekly rota",
    "- Book about 60 appointments a day in PraxisPlan and send the bills for private patients",
    "- Order supplies with a yearly budget of 60,000 euros and cut the cost of gloves and masks by 9% with a new supplier",
    "- Wrote the practice's data protection rules and trained all 12 staff on them",
    "- Prepared the practice for the yearly hygiene inspection, which it passed without findings",
    "Medical Receptionist, Sonnenhof Medical Centre, 2013 - 2017",
    "- Received 80 patients a day and answered the phone",
    "- Booked appointments and kept the patients' files in order",
    "Education",
    "Training as a dental assistant, Chamber of Dentists, 2013",
    "Further training",
    "Data protection in the practice, one-day course, 2019",
    "Languages",
    "German (native), English (B2), Turkish (B1)",
    "Skills",
    "PraxisPlan, Word, Excel",
  ],
  adText: `Practice Manager (m/f/d)
Riverside Physio Group, Münster

Riverside runs five physiotherapy practices with 38 staff. Our practice manager keeps the business side running so that the therapists can look after patients.

Your tasks
- Lead the administration team of the main practice
- Look after the budget, the bills and the supplies
- Hire and train new administration staff

Your profile
- Three or more years in the administration of a healthcare practice
- Experience leading a team of 5 or more people
- Experience with practice management software
- Experience with a yearly budget of 200,000 euros or more
- Good knowledge of data protection in healthcare
- Experience hiring staff
- Calm manner under pressure

What we offer
- A permanent job with 30 days of holiday
- A paid course in practice management in your first year`,
  key: [
    { id: "K1", anchor: "Three or more years in the administration of a healthcare practice", expect: "met" },
    { id: "K2", anchor: "Experience leading a team of 5 or more people", expect: "partly", accept: ["missing"] },
    { id: "K3", anchor: "Experience with practice management software", expect: "met" },
    { id: "K4", anchor: "Experience with a yearly budget of 200,000 euros or more", expect: "partly", accept: ["missing"] },
    { id: "K5", anchor: "Good knowledge of data protection in healthcare", expect: "met" },
    { id: "K6", anchor: "Experience hiring staff", expect: "missing" },
    { id: "K7", anchor: "Calm manner under pressure", expect: "cant_tell" },
  ],
};

export const INTERVIEW_PAIRS: HardPair[] = [N1, N2, N3, N4, N5, N6];
/** the order of the paid run: the fit checks (the longest CV last), then the interview prep */
export const INTERVIEW_FIT_ORDER = ["N1", "N2", "N3", "N5", "N6", "N4"] as const;
export const INTERVIEW_PREP_ORDER = ["N1", "N2", "N3", "N5", "N6", "N4"] as const;
