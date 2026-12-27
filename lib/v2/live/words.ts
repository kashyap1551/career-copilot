// CR-140 and CR-141: the words of a text that say what it is about, and whether two texts share one. A word list, not a proof. Pure.

const LITTLE = new Set(
  ("a an the and or of in as with on at to for by from is are be you your have has had bring brings some good strong solid proven relevant professional practical hands work working experience experienced years year months month yrs " +
    "least minimum plus more than related similar comparable preferred ideally role position field area previous confident knowledge skills skill use using daily everyday every " +
    "ein eine einer einem einen der die das und oder mit von im in an als bei für zu du sie ihr haben hat mindestens jahre jahr jahren monate monat berufserfahrung erfahrung erfahrungen praxis praktische relevante einschlägige gute sehr ersten erste kenntnisse sicher sicherer").split(" "),
);

export const tokens = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter(Boolean);
export const subjectWords = (text: string) => tokens(text).filter((w) => w.length >= 2 && !/^\d/.test(w) && !LITTLE.has(w));
const sameWord = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) || (a.length >= 6 && b.length >= 6 && a.slice(0, 5) === b.slice(0, 5));
export const sharesWord = (words: string[], text: string) => tokens(text).some((t) => words.some((w) => sameWord(w, t)));
