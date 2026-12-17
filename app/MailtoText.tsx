import { ACCESS_CONTACT_ADDRESS, ACCESS_CONTACT_HREF } from "@/lib/shell/feedback";

// CR-127: a sentence of the access-code wording with its address as a mailto link (CR-126 did it for the code box alone). The words are the sentence's own, cut at the address; the link is only around the address.
// The link is a 40 px target (the sweep's rule) without making its line taller: the padding is given back by the negative margin.
export default function MailtoText({ text, className }: { text: string; className?: string }) {
  const at = text.indexOf(ACCESS_CONTACT_ADDRESS);
  if (at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <a href={ACCESS_CONTACT_HREF} className={className ?? "link inline-block py-2.5 -my-2.5"}>
        {ACCESS_CONTACT_ADDRESS}
      </a>
      {text.slice(at + ACCESS_CONTACT_ADDRESS.length)}
    </>
  );
}
