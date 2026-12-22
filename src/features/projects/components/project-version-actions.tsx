import { ExternalLink } from "lucide-react";
import { GithubIcon } from "@/components/shared/brand-icons";
import type { PublicVersion } from "@/features/projects/public-view";
import { cn } from "@/lib/utils";

const techBadgeClass =
  "rounded-full border border-foreground/15 bg-foreground/5 px-2.5 py-0.5 font-mono text-[11px] text-sky-soft/90";

// Zone tactile de 44 px sur mobile, hauteur d'origine (40 px) ensuite.
const linkBaseClass =
  "inline-flex h-11 items-center rounded-full px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none sm:h-10";

function TechnologyList({
  technologies,
  label,
}: {
  technologies: string[];
  label: string;
}) {
  return (
    <ul aria-label={label} className="flex min-w-0 flex-wrap gap-1.5">
      {technologies.map((technology) => (
        <li key={technology} className={techBadgeClass}>
          {technology}
        </li>
      ))}
    </ul>
  );
}

function VersionLinks({ version }: { version: PublicVersion }) {
  return (
    <div className="flex shrink-0 flex-wrap gap-3">
      {version.sourceUrl ? (
        <a
          href={version.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            linkBaseClass,
            "border border-border bg-foreground/5 font-medium text-foreground hover:border-foreground/40 hover:bg-foreground/10 focus-visible:ring-amber-brand",
          )}
        >
          <GithubIcon className="mr-1.5 size-4" />
          Code source
          <span className="sr-only"> (nouvel onglet)</span>
        </a>
      ) : null}
      {version.demoUrl ? (
        <a
          href={version.demoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            linkBaseClass,
            "bg-amber-vivid font-semibold text-amber-ink hover:bg-amber-vivid/90 focus-visible:ring-white",
          )}
        >
          <ExternalLink className="mr-1.5 size-4" aria-hidden="true" />
          Voir la démo
          <span className="sr-only"> (nouvel onglet)</span>
        </a>
      ) : null}
    </div>
  );
}

/**
 * Liens (code, démo) et technologies de la version affichée. Liens en premier :
 * c'est l'ordre de lecture voulu sur mobile ; sur grand écran, la ligne est
 * inversée pour garder les technologies à gauche et les boutons à droite.
 */
export function ProjectVersionActions({
  projectTitle,
  version,
  className,
}: {
  projectTitle: string;
  version: PublicVersion;
  className?: string;
}) {
  const hasLinks = Boolean(version.sourceUrl || version.demoUrl);
  if (version.technologies.length === 0 && !hasLinks) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-6",
        className,
      )}
    >
      {hasLinks ? <VersionLinks version={version} /> : null}
      {version.technologies.length > 0 ? (
        <TechnologyList
          technologies={version.technologies}
          label={`Technologies de ${projectTitle} — ${version.label}`}
        />
      ) : null}
    </div>
  );
}
