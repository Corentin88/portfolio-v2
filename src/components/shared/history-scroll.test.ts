import { describe, expect, it } from "vitest";
import {
  consumeScrollRestored,
  isRouterEntry,
  markScrollRestored,
  routerStateOnly,
  savedScrollY,
  withoutScrollY,
  withScrollY,
} from "@/components/shared/history-scroll";

const routerState = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { t: 1 } };

describe("position mémorisée dans l'historique", () => {
  it("n'écrit que dans une entrée du routeur (sinon Next rechargerait la page)", () => {
    expect(withScrollY(null, 120)).toBeNull();
    expect(withScrollY({ autre: 1 }, 120)).toBeNull();
    expect(isRouterEntry(routerState)).toBe(true);
  });

  it("conserve l'état du routeur et arrondit la position", () => {
    const state = withScrollY(routerState, 1234.6);
    expect(state).toMatchObject(routerState);
    expect(savedScrollY(state)).toBe(1235);
  });

  it("ignore une valeur absente ou invalide", () => {
    expect(savedScrollY(null)).toBeNull();
    expect(savedScrollY(routerState)).toBeNull();
    expect(savedScrollY({ ...routerState, portfolioScrollY: "12" })).toBeNull();
    expect(savedScrollY({ ...routerState, portfolioScrollY: NaN })).toBeNull();
  });

  it("consomme la position sans toucher à l'état du routeur", () => {
    const rest = withoutScrollY(withScrollY(routerState, 500));
    expect(rest).toEqual(routerState);
    expect(savedScrollY(rest)).toBeNull();
  });

  it("transmet à une entrée d'ancre l'état du routeur, sans la position", () => {
    const copy = routerStateOnly({
      ...routerState,
      portfolioScrollY: 900,
      portfolioFromCatalog: true,
    });
    expect(copy).toEqual(routerState);
    expect(routerStateOnly(null)).toBeNull();
  });

  it("signale une seule fois une position rétablie", () => {
    expect(consumeScrollRestored()).toBe(false);
    markScrollRestored();
    expect(consumeScrollRestored()).toBe(true);
    expect(consumeScrollRestored()).toBe(false);
  });
});
