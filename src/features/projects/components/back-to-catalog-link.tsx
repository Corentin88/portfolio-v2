"use client";

import { useEffect, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isRouterEntry } from "@/components/shared/history-scroll";
import {
  consumeCatalogDeparture,
  isFromCatalog,
  withFromCatalog,
} from "@/features/projects/catalog-return";

/**
 * « Tous les projets » : retour arrière vers la position exacte du catalogue
 * quand la fiche a été ouverte depuis celui-ci ; sinon (accès direct, lien
 * partagé) lien ordinaire vers la section des projets.
 */
export function BackToCatalogLink({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();

  // Montage ou réaffichage par <Activity> : marque l'entrée de la fiche.
  useEffect(() => {
    const { state } = window.history;
    if (
      consumeCatalogDeparture(window.location.pathname) &&
      isRouterEntry(state)
    ) {
      window.history.replaceState(withFromCatalog(state), "");
    }
  }, []);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
    if (event.shiftKey || event.altKey) return;
    if (!isFromCatalog(window.history.state)) return;
    event.preventDefault();
    router.back();
  };

  return (
    <Link href="/#projets" onClick={onClick} className={className}>
      {children}
    </Link>
  );
}
