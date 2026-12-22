"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { routerStateOnly } from "@/components/shared/history-scroll";

/**
 * Les ancres natives (<a href="#projets">) créent des entrées d'historique sans
 * l'état du routeur Next, qui ignore ensuite le retour arrière vers elles
 * (`handlePopState` : `if (!state) return`) : l'URL redevenait /#projets mais la
 * fiche projet restait affichée.
 *
 * 1. Au saut d'ancre, la nouvelle entrée reçoit l'état du routeur de l'entrée
 *    quittée (même page) : Next la gère comme les autres, et la position du
 *    catalogue peut y être mémorisée.
 * 2. Filet pour une entrée restée sans état (ancre suivie avant l'hydratation) :
 *    l'URL atteinte est rendue par le routeur.
 */
export function NativeAnchorHistory() {
  const router = useRouter();
  const pathname = usePathname();
  const renderedPath = useRef(pathname);

  useEffect(() => {
    renderedPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let leftState: Record<string, unknown> | null = null;

    // Capture : relevé de l'état avant que le navigateur ne crée l'entrée.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href);
      const samePage =
        url.origin === window.location.origin &&
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      leftState =
        samePage && url.hash ? routerStateOnly(window.history.state) : null;
    };

    const onHashChange = () => {
      if (window.history.state === null && leftState) {
        window.history.replaceState(leftState, "");
      }
      leftState = null;
    };

    const onPopState = (event: PopStateEvent) => {
      if (event.state !== null) return;
      // Simple saut d'ancre dans la page affichée : comportement natif.
      if (window.location.pathname === renderedPath.current) return;
      const { pathname: path, search, hash } = window.location;
      router.replace(`${path}${search}${hash}`);
    };

    window.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onPopState);
    };
  }, [router]);

  return null;
}
