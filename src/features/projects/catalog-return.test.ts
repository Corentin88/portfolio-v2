import { describe, expect, it } from "vitest";
import {
  consumeCatalogDeparture,
  isFromCatalog,
  markCatalogDeparture,
  withFromCatalog,
} from "@/features/projects/catalog-return";

describe("retour vers le catalogue", () => {
  it("reconnaît une seule fois la fiche ouverte depuis le catalogue", () => {
    markCatalogDeparture("/projets/atlas");
    expect(consumeCatalogDeparture("/projets/atlas")).toBe(true);
    expect(consumeCatalogDeparture("/projets/atlas")).toBe(false);
  });

  it("ignore une autre fiche que celle cliquée", () => {
    markCatalogDeparture("/projets/atlas");
    expect(consumeCatalogDeparture("/projets/borealis")).toBe(false);
    // Marque effacée : un accès ultérieur à la fiche cliquée n'en hérite pas.
    expect(consumeCatalogDeparture("/projets/atlas")).toBe(false);
  });

  it("marque l'entrée de la fiche en conservant l'état du routeur", () => {
    const state = withFromCatalog({ __NA: true, tree: 1 });
    expect(state).toMatchObject({ __NA: true, tree: 1 });
    expect(isFromCatalog(state)).toBe(true);
    expect(isFromCatalog({ __NA: true })).toBe(false);
    expect(isFromCatalog(null)).toBe(false);
  });
});
