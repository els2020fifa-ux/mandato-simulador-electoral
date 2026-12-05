import { describe, expect, it } from "vitest";
import {
  getPartyLogoCoverage,
  getPartyLogoFile,
  getPartyLogoUrl,
  hasPartyLogoReference,
} from "./party-identity";

describe("party identity logo registry", () => {
  it("resolves official logo references by stable party id", () => {
    expect(getPartyLogoFile("PP", "pp")).toBe("Logo del PP (2022).svg");
    expect(getPartyLogoFile("EAJ-PNV", "pnv")).toBe("Icono EAJ-PNV 2025.svg");
    expect(getPartyLogoFile("MÉS", "mes-per-mallorca")).toBe("Més per Mallorca logo.svg");
  });

  it("resolves known 2026 candidacies by acronym when ids are source-generated", () => {
    expect(getPartyLogoFile("PSOE", "ge2026-source-psoe")).toBe("Logotipo del PSOE.svg");
    expect(getPartyLogoFile("EH BILDU")).toBe("Icono de EH Bildu (2023).svg");
  });

  it("does not pretend unknown parties have an official logo", () => {
    expect(getPartyLogoFile("AGRUPACIÓN LOCAL X", "agrupacion-local-x")).toBeUndefined();
    expect(hasPartyLogoReference("AGRUPACIÓN LOCAL X")).toBe(false);
  });

  it("builds a Wikimedia Commons file URL only for mapped logos", () => {
    expect(getPartyLogoUrl("PP")).toContain("commons.wikimedia.org/wiki/Special:FilePath/");
    expect(getPartyLogoUrl("PARTIDO INVENTADO")).toBeUndefined();
  });

  it("keeps a reusable, data-driven registry", () => {
    const coverage = getPartyLogoCoverage();
    expect(coverage.mappedPartyIds.length).toBeGreaterThanOrEqual(20);
    expect(coverage.mappedAcronyms).toContain("PSOE");
  });
});
