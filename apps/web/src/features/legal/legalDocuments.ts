import type { LegalDocId } from "./legalContext.ts";

export interface LegalDocument {
  id: LegalDocId;
  title: string;
  path: string;
  /** One line under the title. */
  lede: string;
  updated: string;
  /** ISO date for <time datetime>. */
  updatedIso: string;
  contact: string;
}

export const legalDocuments: Record<LegalDocId, LegalDocument> = {
  terms: {
    id: "terms",
    title: "Terms of Service",
    path: "/terms",
    lede: "The agreement between you and RideFolio when you use the app.",
    updated: "December 4, 2026",
    updatedIso: "2026-12-04",
    contact: "support@ridefolio.app",
  },
  privacy: {
    id: "privacy",
    title: "Privacy Policy",
    path: "/privacy",
    lede: "What we collect, why we collect it, and the control you have over it.",
    updated: "December 4, 2026",
    updatedIso: "2026-12-04",
    contact: "support@ridefolio.app",
  },
};

export const legalDocumentList = [legalDocuments.terms, legalDocuments.privacy];
