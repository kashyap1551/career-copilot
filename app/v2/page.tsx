import type { Metadata } from "next";
import V2Flow from "./V2Flow";

export const metadata: Metadata = {
  title: "Career Co-pilot, version 2: your CV",
  description: "The CV step of version 2.",
};

// CR-45 part 4: step 1 of the three-step flow of version 2. The live pages of version 1 are unchanged.
export default function V2Page() {
  return (
    <main className="flex flex-1 flex-col">
      <V2Flow />
    </main>
  );
}
