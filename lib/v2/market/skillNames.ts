// CR-87: the standard skill names. The model is asked to use one of these when one fits (mapping.ts); CODE turns other spellings into the standard one (skillMap.ts), so that the counts add up.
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
