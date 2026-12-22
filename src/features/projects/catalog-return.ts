/**
 * Parcours accueil → fiche → retour. Le clic sur une carte note la fiche ouverte
 * (en mémoire, le temps de la navigation) ; la fiche marque alors sa propre entrée
 * d'historique, ce qui survit à un rechargement. « Tous les projets » revient
 * ainsi en arrière vers la position exacte du catalogue au lieu d'ouvrir /#projets.
 */
const FROM_CATALOG_KEY = "portfolioFromCatalog";

let pendingProjectPath: string | null = null;

export function markCatalogDeparture(projectPath: string): void {
  pendingProjectPath = projectPath;
}

/** Vrai une seule fois si la fiche affichée vient d'être ouverte depuis le catalogue. */
export function consumeCatalogDeparture(projectPath: string): boolean {
  const matches = pendingProjectPath === projectPath;
  pendingProjectPath = null;
  return matches;
}

export function withFromCatalog(state: unknown): Record<string, unknown> {
  return {
    ...(state as Record<string, unknown> | null),
    [FROM_CATALOG_KEY]: true,
  };
}

export function isFromCatalog(state: unknown): boolean {
  return (state as Record<string, unknown> | null)?.[FROM_CATALOG_KEY] === true;
}
