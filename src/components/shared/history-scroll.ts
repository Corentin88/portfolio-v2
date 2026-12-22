/**
 * Position de défilement mémorisée dans l'entrée d'historique courante
 * (history.state) : propre à l'onglet et à l'entrée, sans stockage persistant.
 */
const SCROLL_KEY = "portfolioScrollY";

type HistoryState = Record<string, unknown> | null;

/**
 * Signal entre la restauration (useLayoutEffect) et ScrollToHash (useEffect,
 * exécuté après dans le même rendu) : une position rétablie prime sur l'ancre.
 */
let restoredDuringRender = false;

export function markScrollRestored(): void {
  restoredDuringRender = true;
}

export function consumeScrollRestored(): boolean {
  const restored = restoredDuringRender;
  restoredDuringRender = false;
  return restored;
}

/** Position mémorisée dans l'état d'historique donné, sinon null. */
export function savedScrollY(state: unknown): number | null {
  const value = (state as HistoryState)?.[SCROLL_KEY];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Vrai si l'entrée est gérée par le routeur Next (sinon il recharge la page au retour). */
export function isRouterEntry(state: unknown): boolean {
  return (state as HistoryState)?.__NA === true;
}

/** État d'historique enrichi de la position, ou null si l'entrée n'est pas au routeur. */
export function withScrollY(
  state: unknown,
  y: number,
): Record<string, unknown> | null {
  if (!isRouterEntry(state)) return null;
  return { ...(state as Record<string, unknown>), [SCROLL_KEY]: Math.round(y) };
}

/** État d'historique sans la position mémorisée (consommée une fois rétablie). */
export function withoutScrollY(state: unknown): Record<string, unknown> | null {
  if (!isRouterEntry(state)) return null;
  const rest = { ...(state as Record<string, unknown>) };
  delete rest[SCROLL_KEY];
  return rest;
}

/**
 * Copie de l'état réduite aux clés du routeur Next (préfixe « __ ») : une entrée
 * créée par une ancre native en hérite, sans la position mémorisée de l'autre entrée.
 */
export function routerStateOnly(
  state: unknown,
): Record<string, unknown> | null {
  if (!isRouterEntry(state)) return null;
  return Object.fromEntries(
    Object.entries(state as Record<string, unknown>).filter(([key]) =>
      key.startsWith("__"),
    ),
  );
}
