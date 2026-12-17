// CR-42: the "Send feedback" link in the footer of every page (docs/rounds/CR-42.md part B, approved by the reviewer on 2026-12-06). A plain mailto link:
// it opens the person's own email app; nothing is sent until they send it themselves, and nothing leaves the page when the link is shown.
// The words and the address are here; app/SiteFooter.tsx only shows them.

export const FEEDBACK_ADDRESS = "chinmay@chinmaykashyap.com";
export const FEEDBACK_SUBJECT = "Career%20Co-pilot%20feedback";
export const FEEDBACK_HREF = `mailto:${FEEDBACK_ADDRESS}?subject=${FEEDBACK_SUBJECT}`;
export const LINK_FEEDBACK = "Send feedback";

// CR-126: the access-code sentence under every code box (lib/ai/accessMessages.ts ACCESS_NOTE) shows its address as a mailto link. The address is typed here, with the other one, so that no other file types "mailto:".
export const ACCESS_CONTACT_ADDRESS = "contact@chinmaykashyap.com";
export const ACCESS_CONTACT_HREF = `mailto:${ACCESS_CONTACT_ADDRESS}`;
