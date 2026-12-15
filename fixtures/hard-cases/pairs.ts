// CR-105: eight INVENTED pairs of a CV and a job ad, each hard in a way real users are. Every person, firm and fact is made up; the only email address and phone number are the reserved fakes
// (jane.sample@example.com, +49 30 0000000). None of this describes a real person or a real job.
//
// THE EXPECTED ANSWERS (`key`) WERE WRITTEN WITH THE PAIRS, BEFORE THE RUNNER AND BEFORE ANY PAID RUN, by hand from the product's own rules (lib/v2/promptsF.ts, the matching instruction):
//   - tool: met if the tool itself is used in real work; partly for another tool of the same kind; missing if only a word in a skills list. education: met for a degree in the field.
//   - experience: met at about the level asked; partly the same kind of work at a smaller scale; missing if none. A language is judged by its stated level, by code.
//   - a quality, and a line that names no skill, tool, language or document, is "cant_tell" (set by code).
// `accept` lists the other status a reasonable reading of those rules also allows, declared HERE, once. A keyed row the app does not return is wrong. A key is never changed to fit an answer
// (docs/rounds/CR-105.md). In docs and test comments, name a pair by its id and a requirement by its id (K1, K2, ...), never by its words.

export type KeyStatus = "met" | "partly" | "missing" | "cant_tell";
export type KeyRow = { id: string; anchor: string; expect: KeyStatus; accept?: KeyStatus[] };
export type HardPair = { id: string; hard: string; cvLines: string[]; adText: string; key: KeyRow[] };

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H1: the ad is in German, the CV is in English
const H1: HardPair = {
  id: "H1",
  hard: "a German ad and an English CV",
  cvLines: [
    "Jane Sample",
    "Finance Assistant and recent graduate",
    "jane.sample@example.com | +49 30 0000000 | Stuttgart",
    "Experience",
    "Finance Assistant, Rothwell Plastics Ltd, 03/2023 - 05/2024 (14 months)",
    "Prepared monthly cost-centre reports in Excel, using pivot tables and lookups",
    "Supported the annual budget round for four departments",
    "Booked supplier invoices and helped with the month-end close in NetSuite",
    "Education",
    "BSc Business Administration, University of Northfield, 2022",
    "Languages",
    "English (C1), German (B1), French (A2)",
    "Skills",
    "Excel, NetSuite, Word",
  ],
  adText: `Junior Controller (m/w/d)
Brandtner Haustechnik GmbH, Stuttgart

Wir sind ein mittelständischer Hersteller von Heizungs- und Lüftungsanlagen mit 240 Mitarbeitenden. Für unser Finanzteam suchen wir zum 1. April Verstärkung.

Deine Aufgaben
- Du erstellst monatliche Berichte zu Kosten und Umsätzen.
- Du unterstützt die Budgetplanung der Fachabteilungen.
- Du analysierst Abweichungen und bereitest Vorschläge für die Geschäftsleitung auf.
- Du pflegst Stammdaten in unserem ERP-System.

Das bringst du mit
- Abgeschlossenes Studium der Betriebswirtschaft oder eines verwandten Fachs
- Sehr gute Excel-Kenntnisse, insbesondere Pivot-Tabellen
- Erfahrung mit SAP FI/CO
- Verhandlungssicheres Deutsch (mindestens C1)
- Gutes Englisch in Wort und Schrift
- Mindestens ein Jahr Berufserfahrung im Controlling oder Rechnungswesen

Von Vorteil
- Kenntnisse in Power BI

Wir bieten
- 30 Tage Urlaub und flexible Arbeitszeiten
- Jobticket und Zuschuss zur Kantine
- Vollzeit in Stuttgart, zwei Tage mobiles Arbeiten pro Woche`,
  key: [
    { id: "K1", anchor: "Abgeschlossenes Studium der Betriebswirtschaft", expect: "met" },
    { id: "K2", anchor: "Sehr gute Excel-Kenntnisse", expect: "met" },
    { id: "K3", anchor: "Erfahrung mit SAP FI/CO", expect: "partly" },
    { id: "K4", anchor: "Verhandlungssicheres Deutsch", expect: "missing" },
    { id: "K5", anchor: "Gutes Englisch", expect: "met" },
    { id: "K6", anchor: "Mindestens ein Jahr Berufserfahrung", expect: "met" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H2: a very long ad (more than 40 lines)
const H2: HardPair = {
  id: "H2",
  hard: "a very long ad",
  cvLines: [
    "Tom Sample",
    "Account Manager, software for small shops",
    "jane.sample@example.com | +49 30 0000000",
    "Experience",
    "Account Manager, Bluestone Tills Ltd, 01/2021 - present",
    "Look after 60 small-business customers who pay a yearly licence for our till software",
    "Run a one-hour onboarding call and a training session for every new customer",
    "Renewed 90% of my accounts in 2024 and sold extra licences to 12 of them",
    "Keep every customer record and call note in HubSpot",
    "Wrote 30 help-centre articles for the most common questions",
    "Customer Support Agent, Dunmere Telecom, 2018 - 2020",
    "Answered about 40 customer emails and calls a day",
    "Education",
    "BA English Literature, University of Eastvale, 2017",
    "Languages",
    "English (native), German (B2)",
    "Skills",
    "HubSpot, Excel, SQL, Zoom",
  ],
  adText: `Customer Success Manager
Quillfeather Software Ltd, London

About Quillfeather
We build scheduling software for independent clinics.
Our product is used by more than 900 clinics in six countries.
We are 85 people and we grew by a third last year.
We work in small teams and we write things down.
We care about doing the job well and going home on time.

About the role
You will look after a group of clinic customers from their first week to their renewal.
You will be the person they call when something is unclear.
You report to the Head of Customer Success.
The team has five people and we are hiring two.
Most of our customers are small clinics with fewer than 20 staff.

What you will do
- Welcome new customers and guide them through their first month
- Run onboarding calls and group training sessions
- Keep a close eye on how each customer uses the product
- Spot customers who may leave and talk to them early
- Handle contract renewals and suggest extra modules
- Collect feedback and pass it to the product team
- Write short guides and help articles for customers
- Prepare a short quarterly review for your largest customers
- Work with support when a problem needs a second pair of eyes
- Join the weekly customer meeting and share what you hear

What you bring
- Experience looking after a portfolio of business software customers
- Hands-on experience with a CRM such as Salesforce or HubSpot
- Experience running customer onboarding or training sessions
- Working knowledge of SQL
- Experience handling contract renewals and selling extra licences
- Fluent English
- A degree or equivalent practical experience
- Experience writing help articles or customer guides
- A calm way of talking to people who are worried

Nice to have
- German or French
- Experience in healthcare software
- A certificate in customer success

What we offer
- 28 days of holiday plus bank holidays
- A learning budget of 1,000 pounds a year
- Private health cover
- A pension with an employer contribution
- A laptop and a monitor of your choice
- Two team weeks a year
- Flexible hours and three days a week in our London office

How we hire
First a call of 30 minutes with a member of the team.
Then a task you can do at home in about two hours.
Then a visit to the office to meet the team.
We answer every application within ten days.

We welcome applications from everyone.
Tell us if you need anything changed to take part.`,
  key: [
    { id: "K1", anchor: "Experience looking after a portfolio of business software customers", expect: "met" },
    { id: "K2", anchor: "Hands-on experience with a CRM such as Salesforce or HubSpot", expect: "met" },
    { id: "K3", anchor: "Experience running customer onboarding or training sessions", expect: "met" },
    { id: "K4", anchor: "Working knowledge of SQL", expect: "missing" },
    { id: "K5", anchor: "Experience handling contract renewals and selling extra licences", expect: "met" },
    { id: "K6", anchor: "Fluent English", expect: "met" },
    { id: "K7", anchor: "A degree or equivalent practical experience", expect: "met", accept: ["partly"] },
    { id: "K8", anchor: "Experience writing help articles or customer guides", expect: "met" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H3: a career changer, retail to product
const H3: HardPair = {
  id: "H3",
  hard: "a career changer from retail to product",
  cvLines: [
    "Jane Sample",
    "Store manager moving into product work",
    "jane.sample@example.com | +49 30 0000000",
    "Experience",
    "Store Manager, Greenfield Grocers, 2017 - 2025",
    "Led a team of 18 and planned the weekly shifts",
    "Talked to customers every day and ran a monthly customer panel to hear what they wanted",
    "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first",
    "Deputy Manager, Greenfield Grocers, 2014 - 2017",
    "Education",
    "BA Geography, University of Northfield, 2013",
    "Product Management Certificate (online), 2025",
    "Skills",
    "Excel, Airtable, Trello",
  ],
  adText: `Associate Product Manager
Marlowe Parcel Tech, Leeds

We make software that helps small shops send parcels.
You will join a product team of eight and work on the tools shop owners use every day.

What you will do
- Talk to shop owners and learn what slows them down
- Turn what you learn into clear tasks for the engineers
- Keep a list of ideas and decide with the team what comes first
- Look at how people use the product and report what you see

What you need
- Experience writing user stories or product requirements
- Experience working in an agile team, such as Scrum or Kanban
- Experience talking to customers to understand their needs
- Ability to analyse product data, for example with SQL
- A degree in any subject
- Experience leading or coordinating a team

Nice to have
- A product management course

We offer
- A learning budget and a mentor
- Hybrid work, two days a week in Leeds`,
  key: [
    { id: "K1", anchor: "Experience writing user stories or product requirements", expect: "partly" },
    { id: "K2", anchor: "Experience working in an agile team", expect: "missing" },
    { id: "K3", anchor: "Experience talking to customers to understand their needs", expect: "met" },
    { id: "K4", anchor: "Ability to analyse product data", expect: "missing" },
    { id: "K5", anchor: "A degree in any subject", expect: "met" },
    { id: "K6", anchor: "Experience leading or coordinating a team", expect: "met" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H4: a CV with a gap of two years
const H4: HardPair = {
  id: "H4",
  hard: "a CV with a gap of two years between two jobs",
  cvLines: [
    "Tom Sample",
    "Digital marketer",
    "jane.sample@example.com | +49 30 0000000",
    "Experience",
    "Digital Marketing Specialist, Cedarline Outdoor Ltd, 04/2023 - present",
    "Run paid social campaigns on two networks with a monthly budget of 15,000 euros",
    "Report on traffic and sign-ups every week in Google Analytics",
    "Send a monthly newsletter to 20,000 subscribers with Mailchimp",
    "Career break, 2021 - 2023: full-time care for a family member",
    "Marketing Coordinator, Stillwater Toys Ltd, 2018 - 2021",
    "Planned and posted social media content and booked small ad campaigns",
    "Education",
    "BA Business Studies, University of Eastvale, 2017",
    "Skills",
    "Google Analytics, Mailchimp, Canva",
  ],
  adText: `Digital Marketing Manager
Fenmark Outdoor Ltd, Bristol

Fenmark sells tents and walking gear online and in three shops.
You will lead our online marketing and grow our online sales.

Your job
- Plan and run our paid social campaigns
- Report every month on traffic, sales and cost per sale
- Plan the newsletter and the offers that go in it
- Work with the shop teams on local events

Your profile
- At least 2 years of experience in digital marketing
- Experience running paid social campaigns
- Experience with Google Analytics
- Experience managing an agency or freelancers
- Experience leading a team of two or more people
- Experience with an email platform such as Mailchimp or Klaviyo

We offer
- 25 days of holiday
- Four days a week in our Bristol office`,
  key: [
    { id: "K1", anchor: "At least 2 years of experience in digital marketing", expect: "met" },
    { id: "K2", anchor: "Experience running paid social campaigns", expect: "met" },
    { id: "K3", anchor: "Experience with Google Analytics", expect: "met" },
    { id: "K4", anchor: "Experience managing an agency or freelancers", expect: "missing" },
    { id: "K5", anchor: "Experience leading a team of two or more people", expect: "missing" },
    { id: "K6", anchor: "Experience with an email platform such as Mailchimp or Klaviyo", expect: "met" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H5: a CV laid out in two columns (also made as a PDF, fixtures/hard-cases/h5-two-column.pdf, for the file check). The lines here are the CV in its reading order.
const H5: HardPair = {
  id: "H5",
  hard: "a CV in a two-column PDF layout",
  cvLines: [
    "Jane Sample",
    "Warehouse Operator",
    "jane.sample@example.com | +49 30 0000000",
    "Skills",
    "Handheld scanners and stock counts",
    "Excel for stock lists",
    "German (native), English (B2)",
    "Experience",
    "Warehouse Operator, Pellmere Supplies GmbH, 2020 - 2025",
    "Planned and checked 30 outgoing deliveries a day",
    "Counted stock every month with handheld scanners and the Pallet-IQ stock system",
    "Kept the stock lists in Excel and fixed the differences",
    "Trained two new colleagues",
    "Education",
    "Vocational training as a warehouse logistics clerk, 2020",
  ],
  adText: `Operations Coordinator
Brightway Distribution GmbH, Dortmund

We send goods from our central warehouse to 120 shops.
You keep the daily flow of goods running between the warehouse, the drivers and the shops.

What you do
- Plan the daily deliveries with the drivers
- Check that every delivery is complete before it leaves
- Keep the stock lists up to date
- Help new colleagues in their first weeks

What you bring
- Experience coordinating deliveries or shipments
- Experience with a stock or inventory system such as SAP or Odoo
- Good Excel skills
- Experience supervising warehouse staff
- Fluent German

We offer
- A permanent contract
- Shift work in Dortmund`,
  key: [
    { id: "K1", anchor: "Experience coordinating deliveries or shipments", expect: "met" },
    { id: "K2", anchor: "Experience with a stock or inventory system such as SAP or Odoo", expect: "met", accept: ["partly"] },
    { id: "K3", anchor: "Good Excel skills", expect: "met" },
    { id: "K4", anchor: "Experience supervising warehouse staff", expect: "partly", accept: ["missing"] },
    { id: "K5", anchor: "Fluent German", expect: "met" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H6: requirements with "3+ years"
const H6: HardPair = {
  id: "H6",
  hard: "requirements that ask for 3+ years",
  cvLines: [
    "Tom Sample",
    "Backend developer",
    "jane.sample@example.com | +49 30 0000000",
    "Experience",
    "Developer, Kestrel Tech Ltd, 09/2022 - 12/2024",
    "Built Python services on AWS Lambda and S3 for an online shop",
    "Stored and queried the data in PostgreSQL",
    "Junior Developer, Orchard Apps Ltd, 09/2020 - 08/2022",
    "Wrote Java code for a booking app and kept its PostgreSQL tables in order",
    "Education",
    "BSc Computer Science, University of Northfield, 2020",
    "Skills",
    "Python, Java, AWS, PostgreSQL, Git",
  ],
  adText: `Backend Developer
Tarnholt Payments Ltd, Manchester

We run the payment systems for 3,000 small online shops.
You will build and look after the services that move the money.

What you will do
- Build and improve backend services
- Keep our services running and fix problems quickly
- Review the code of colleagues

What you need
- 3+ years of professional experience with Python
- 5+ years of experience in software development
- 2+ years of experience with AWS
- Experience with PostgreSQL
- 3+ years of experience leading a small team
- Experience with Kubernetes

We offer
- Hybrid work, three days a week in Manchester`,
  key: [
    { id: "K1", anchor: "3+ years of professional experience with Python", expect: "partly", accept: ["missing"] },
    { id: "K2", anchor: "5+ years of experience in software development", expect: "partly", accept: ["missing"] },
    { id: "K3", anchor: "2+ years of experience with AWS", expect: "met" },
    { id: "K4", anchor: "Experience with PostgreSQL", expect: "met" },
    { id: "K5", anchor: "3+ years of experience leading a small team", expect: "missing" },
    { id: "K6", anchor: "Experience with Kubernetes", expect: "missing" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H7: a CV with only a student job and a thesis
const H7: HardPair = {
  id: "H7",
  hard: "a CV with only a student job and a thesis",
  cvLines: [
    "Jane Sample",
    "Mathematics graduate",
    "jane.sample@example.com | +49 30 0000000",
    "Education",
    "BSc Applied Mathematics, University of Eastvale, 2025",
    "Thesis: forecasting weekly bike-rental demand, written in R",
    "Experience",
    "Barista, Cafe Meadow, 2022 - 2025 (student job, 12 hours a week)",
    "Served customers and closed the till at the end of every shift",
    "Skills",
    "R, Excel",
  ],
  adText: `Junior Data Analyst
Larkfield Analytics Ltd, Birmingham

We help small retailers understand their sales.
You will work with two senior analysts and learn on real projects.

What you will do
- Clean and combine sales data from our customers
- Build the weekly reports our customers receive
- Help the senior analysts with their analyses

What you need
- A degree in statistics, mathematics or a related field
- At least 1 year of professional experience as a data analyst
- Experience with R or Python for data analysis
- Experience building dashboards
- Experience with SQL

We offer
- Training on the job
- Hybrid work, two days a week in Birmingham`,
  key: [
    { id: "K1", anchor: "A degree in statistics, mathematics or a related field", expect: "met" },
    { id: "K2", anchor: "At least 1 year of professional experience as a data analyst", expect: "missing" },
    { id: "K3", anchor: "Experience with R or Python for data analysis", expect: "met", accept: ["partly"] },
    { id: "K4", anchor: "Experience building dashboards", expect: "missing" },
    { id: "K5", anchor: "Experience with SQL", expect: "missing" },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// H8: an ad full of buzzwords
const H8: HardPair = {
  id: "H8",
  hard: "an ad full of buzzwords",
  cvLines: [
    "Tom Sample",
    "Demand generation specialist",
    "jane.sample@example.com | +49 30 0000000",
    "Experience",
    "Demand Generation Specialist, Cobalt Freight Software Ltd, 2022 - 2025",
    "Ran email and webinar campaigns that brought in about 400 qualified leads a quarter",
    "Managed the leads and the campaign reports in HubSpot",
    "Marketing Assistant, Cobalt Freight Software Ltd, 2021 - 2022",
    "Education",
    "BA Business Studies, University of Northfield, 2021",
    "Skills",
    "HubSpot, Excel, LinkedIn Ads",
  ],
  adText: `Growth Rockstar (all genders)
Zenvolt Labs, Berlin

Are you ready to disrupt the way the world does business?
Zenvolt is a hyper-growth scale-up on a mission to redefine the future of work.

Your mission
- Own the full funnel and drive exponential growth
- Leverage synergies across teams to unlock new revenue streams
- Be the voice of Zenvolt in the market

Your superpowers
- A rockstar mindset with a relentless growth obsession
- A proven track record of disrupting markets and unlocking synergies
- Passion for leveraging cutting-edge AI to 10x our funnel
- Hands-on experience with HubSpot
- 2+ years in B2B demand generation
- A bachelor's degree in marketing or business
- Ability to thrive in a fast-paced, high-ownership environment

Our perks
- Competitive salary and equity
- A culture of ownership and radical candour
- Office in Berlin Mitte`,
  key: [
    { id: "K1", anchor: "A rockstar mindset with a relentless growth obsession", expect: "cant_tell" },
    { id: "K2", anchor: "A proven track record of disrupting markets and unlocking synergies", expect: "cant_tell" },
    { id: "K3", anchor: "Passion for leveraging cutting-edge AI to 10x our funnel", expect: "cant_tell" },
    { id: "K4", anchor: "Hands-on experience with HubSpot", expect: "met" },
    { id: "K5", anchor: "2+ years in B2B demand generation", expect: "met" },
    { id: "K6", anchor: "A bachelor's degree in marketing or business", expect: "met" },
    { id: "K7", anchor: "Ability to thrive in a fast-paced, high-ownership environment", expect: "cant_tell" },
  ],
};

export const HARD_PAIRS: HardPair[] = [H1, H2, H3, H4, H5, H6, H7, H8];
/** the order of the paid run: fit checks first in this order (the longest ad last), then advice and interview prep in ADVICE_ORDER */
export const FIT_ORDER = ["H3", "H7", "H1", "H6", "H8", "H4", "H5", "H2"] as const;
export const ADVICE_ORDER = ["H3", "H7", "H1", "H4", "H6", "H8", "H2", "H5"] as const;
