// CR-87: the standard skill names. The model is asked to use one of these when one fits (mapping.ts); code turns the other spellings below into the standard one, so that the counts add up.
// A name that is not here is kept as the model wrote it, if it is short. DRAFT: the list is part of the new prompt, which the owner has not approved yet.

export const SKILL_NAMES: readonly string[] = [
  // tools
  "SQL", "Python", "R", "Excel", "Power BI", "Tableau", "Looker", "Google Analytics", "dbt", "Snowflake", "BigQuery", "Airflow", "Spark",
  "JavaScript", "TypeScript", "Java", "C#", "C++", "React", "Node.js", "HTML and CSS", "Git", "Docker", "Kubernetes", "Linux", "AWS", "Azure", "Google Cloud",
  "Jira", "Confluence", "Figma", "Notion", "Salesforce", "HubSpot", "SAP", "Microsoft Office", "PowerPoint", "Google Workspace",
  // kinds of work
  "Data analysis", "Data visualisation", "Reporting", "Statistics", "A/B testing", "Machine learning", "Data engineering", "Software development", "API integration", "Software testing",
  "Product management", "Product discovery", "Roadmap planning", "User research", "UX design", "Agile", "Scrum", "Project management", "Stakeholder management", "Requirements analysis",
  "Process improvement", "Documentation", "Presenting", "Customer service", "Sales", "Account management", "Marketing", "Content writing", "SEO", "Social media",
  "Budgeting", "Financial analysis", "Accounting", "Forecasting", "People management", "Recruiting", "Operations", "Supply chain", "Quality assurance",
  // education
  "University degree", "Master's degree", "Vocational training",
  // languages
  "English", "German", "French", "Spanish", "Italian", "Dutch", "Polish", "Portuguese",
];

// other spellings (lower case) of a name above
export const SKILL_ALIASES: Readonly<Record<string, string>> = {
  "ms excel": "Excel",
  "microsoft excel": "Excel",
  powerbi: "Power BI",
  "microsoft power bi": "Power BI",
  js: "JavaScript",
  nodejs: "Node.js",
  gcp: "Google Cloud",
  "google cloud platform": "Google Cloud",
  "amazon web services": "AWS",
  "microsoft azure": "Azure",
  "ms office": "Microsoft Office",
  "ms powerpoint": "PowerPoint",
  "microsoft powerpoint": "PowerPoint",
  "data analytics": "Data analysis",
  "data visualization": "Data visualisation",
  "ab testing": "A/B testing",
  "a/b tests": "A/B testing",
  "agile methodologies": "Agile",
  "customer support": "Customer service",
  "bachelor's degree": "University degree",
  "bachelor degree": "University degree",
  "masters degree": "Master's degree",
};
