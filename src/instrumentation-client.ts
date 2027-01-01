import { watchForPageErrors } from "@/shared/errors/report-page-error";

// Next runs this before the page's own code, so that code failing is heard.
watchForPageErrors();
