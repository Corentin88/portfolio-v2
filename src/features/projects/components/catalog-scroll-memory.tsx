"use client";

import { useEffect, useLayoutEffect } from "react";
import {
  markScrollRestored,
  savedScrollY,
  withoutScrollY,
  withScrollY,
} from "@/components/shared/history-scroll";
import { markCatalogDeparture } from "@/features/projects/catalog-return";

function isPlainClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Retour exact au catalogue après une fiche projet.
 *
 * Avec cacheComponents, l'accueil quitté reste dans le DOM mais masqué
 * (<Activity>). Au retour arrière, la restauration native du navigateur a lieu
 * alors que l'accueil est encore masqué (page trop courte) et se rattrape en
 * défilement animé ; ScrollToHash renvoyait en haut de #projets ; « Tous les
 * projets » ouvrait /#projets. On mémorise donc la position dans l'entrée
 * d'historique de l'accueil au clic sur une carte, puis on la rétablit quand
 * l'accueil réapparaît, avant l'affichage (useLayoutEffect).
 */
export function CatalogScrollMemory() {
  // Montage ou réaffichage par <Activity> : rien à faire hors retour mémorisé.
  useLayoutEffect(() => {
    const { state } = window.history;
    const y = savedScrollY(state);
    if (y === null) return;
    window.scrollTo({ top: y, behavior: "instant" });
    markScrollRestored();
    // Position consommée : un aller-retour ultérieur (ancres, Suivant/Précédent)
    // relève de la restauration native, sans position périmée. Un nouveau clic
    // de carte la réarme.
    const rest = withoutScrollY(state);
    if (rest) window.history.replaceState(rest, "");
  }, []);

  // Écouteur actif seulement quand l'accueil est affiché (<Activity> le retire).
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin) return;
      if (!url.pathname.startsWith("/projets/")) return;

      const state = withScrollY(window.history.state, window.scrollY);
      // Entrée hors routeur (ancre suivie avant l'hydratation) : Next la
      // rechargerait au retour si on y écrivait ; retour natif dans ce cas.
      if (!state) return;
      // Sans l'ancre (/#projets → /) : au retour, le navigateur ferait défiler
      // jusqu'à la section après la position rétablie (constaté sous Chrome).
      const { pathname, search, hash } = window.location;
      window.history.replaceState(
        state,
        "",
        hash ? `${pathname}${search}` : undefined,
      );
      markCatalogDeparture(url.pathname);
    };
    // Phase de capture : avant que <Link> ne lance la navigation.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
