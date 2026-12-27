import { config } from "zod/v4/core";

// CR-139: the checking library (zod) may build its checks as code made from text (new Function) to be faster. The site's content policy forbids that, and
// GitHub's Firefox reported it as an error (EN-1, EN-2). This file runs before the page's own code, and so before the first schema is built: the library's
// mode without generated code is switched on here, once, for the whole site. The content policy stays as it is.
config({ jitless: true });
