"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Maximize2,
  Plus,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { ProjectBadge } from "@/features/projects/components/project-badge";
import { GeneratedCover } from "@/features/projects/components/project-cover";
import { ProjectVersionActions } from "@/features/projects/components/project-version-actions";
import { useModalDialog } from "@/components/shared/use-modal-dialog";
import {
  comparePair,
  pickVersion,
  type GalleryImage,
  type PublicProjectDetail,
  type PublicVersion,
} from "@/features/projects/public-view";
import { cn } from "@/lib/utils";

// min-h-11 : zone tactile de 44 px sur mobile.
const pillClass =
  "min-h-11 shrink-0 rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-all focus-visible:ring-2 focus-visible:ring-amber-brand focus-visible:outline-none sm:min-h-0 sm:text-[13px]";

const kickerClass =
  "font-mono text-[11px] tracking-widest text-amber-brand uppercase";

const categoryClass =
  "font-mono text-[11px] tracking-wider text-muted-foreground uppercase";

const roundButtonClass =
  "flex size-9 items-center justify-center rounded-full bg-panel-dark/70 text-white backdrop-blur-sm transition-colors hover:bg-panel-dark focus-visible:ring-2 focus-visible:ring-amber-vivid focus-visible:outline-none";

function cycle(index: number, delta: number, length: number): number {
  return (index + delta + length) % length;
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className={kickerClass}>{children}</p>;
}

function versionCaption(version: PublicVersion): string {
  return version.period
    ? `${version.label} · ${version.period}`
    : version.label;
}

function NavButton({
  direction,
  label,
  onClick,
}: {
  direction: "prev" | "next";
  label: string;
  onClick: () => void;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        roundButtonClass,
        "absolute top-1/2 z-10 -translate-y-1/2",
        direction === "prev" ? "left-3" : "right-3",
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}

function Shot({
  image,
  priority,
}: {
  image: GalleryImage;
  priority?: boolean;
}) {
  return (
    <Image
      src={image.src}
      width={image.width}
      height={image.height}
      alt={image.alt}
      unoptimized
      priority={priority}
      // contain : ratio naturel conservé, rien n'est rogné (captures verticales,
      // panoramiques ou pages longues) ; le détail se consulte en plein écran.
      className="absolute inset-0 size-full object-contain"
    />
  );
}

/** Repli sans capture : couverture de version ou du projet, sinon couverture générée. */
function VersionFallback({
  project,
  version,
}: {
  project: PublicProjectDetail;
  version: PublicVersion;
}) {
  if (version.cover) {
    return (
      <Image
        src={version.cover.src}
        width={version.cover.width}
        height={version.cover.height}
        alt={version.cover.alt}
        unoptimized
        className="absolute inset-0 size-full object-cover object-top"
      />
    );
  }
  return (
    <GeneratedCover
      slug={project.slug}
      iconKey={project.iconKey}
      iconImage={project.iconImage}
      monogram={project.monogram}
      label={version.label}
      className="absolute inset-0"
    />
  );
}

function Gallery({
  project,
  version,
  index,
  setIndex,
  onZoom,
}: {
  project: PublicProjectDetail;
  version: PublicVersion;
  index: number;
  setIndex: (index: number) => void;
  onZoom: () => void;
}) {
  const shots = version.screenshots;
  const current = shots[Math.min(index, shots.length - 1)];

  // Largeur plafonnée pour que le cadre 16/9 tienne dans la hauteur de l'écran
  // (portable 1366 × 768), tout en occupant la largeur sur grand écran.
  return (
    <figure className="mx-auto max-w-[min(100%,calc((100dvh-11rem)*16/9))]">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-muted shadow-lg shadow-royal/10">
        {current ? (
          <>
            <Shot image={current} priority />
            {shots.length > 1 ? (
              <>
                <NavButton
                  direction="prev"
                  label="Capture précédente"
                  onClick={() => setIndex(cycle(index, -1, shots.length))}
                />
                <NavButton
                  direction="next"
                  label="Capture suivante"
                  onClick={() => setIndex(cycle(index, 1, shots.length))}
                />
                <span
                  aria-hidden="true"
                  className="absolute right-3 bottom-3 rounded-full bg-panel-dark/85 px-2.5 py-1 font-mono text-[11px] text-white backdrop-blur-sm"
                >
                  {index + 1} / {shots.length}
                </span>
              </>
            ) : null}
            <button
              type="button"
              onClick={onZoom}
              aria-label="Agrandir la capture"
              aria-haspopup="dialog"
              className={cn(roundButtonClass, "absolute top-3 right-3 z-10")}
            >
              <Maximize2 className="size-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <VersionFallback project={project} version={version} />
        )}
      </div>

      {shots.length > 1 ? (
        <div
          role="group"
          aria-label={`Miniatures des captures — ${version.label}`}
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {shots.map((shot, shotIndex) => (
            <button
              key={shot.src}
              type="button"
              onClick={() => setIndex(shotIndex)}
              aria-label={`Afficher la capture ${shotIndex + 1}`}
              aria-current={shotIndex === index ? "true" : undefined}
              className={cn(
                "relative size-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all focus-visible:ring-2 focus-visible:ring-amber-brand focus-visible:outline-none",
                shotIndex === index
                  ? "border-amber-brand"
                  : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <Image
                src={shot.thumbnailSrc}
                width={80}
                height={80}
                alt=""
                unoptimized
                loading="lazy"
                className="absolute inset-0 size-full object-cover object-top"
              />
            </button>
          ))}
        </div>
      ) : null}

      <figcaption className="mt-2.5 font-mono text-[11px] text-muted-foreground">
        {current?.caption ? `${current.caption} — ` : null}
        {versionCaption(version)}
      </figcaption>
    </figure>
  );
}

function CompareView({
  from,
  to,
  pairIndex,
  setPairIndex,
}: {
  from: PublicVersion;
  to: PublicVersion;
  pairIndex: number;
  setPairIndex: (index: number) => void;
}) {
  const pairCount = Math.min(from.screenshots.length, to.screenshots.length);

  return (
    <figure aria-label={`Comparaison entre ${from.label} et ${to.label}`}>
      <div className="grid gap-4 lg:grid-cols-2">
        {[from, to].map((version) => {
          const shot =
            version.screenshots[
              Math.min(pairIndex, version.screenshots.length - 1)
            ]!;
          return (
            <div key={version.slug}>
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-muted shadow-lg shadow-royal/10">
                <Shot image={shot} />
                <span className="absolute top-3 left-3 rounded-full bg-panel-dark/90 px-3 py-1 font-mono text-[11px] font-bold text-amber-vivid backdrop-blur-sm">
                  {version.label}
                </span>
              </div>
              <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                {versionCaption(version)}
              </p>
            </div>
          );
        })}
      </div>

      {pairCount > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-3">
          {(["prev", "next"] as const).map((direction) => {
            const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
            return (
              <button
                key={direction}
                type="button"
                onClick={() =>
                  setPairIndex(
                    cycle(pairIndex, direction === "prev" ? -1 : 1, pairCount),
                  )
                }
                aria-label={
                  direction === "prev"
                    ? "Paire de captures précédente"
                    : "Paire de captures suivante"
                }
                className={cn(
                  "flex size-8 items-center justify-center rounded-full border border-border bg-foreground/5 text-foreground transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-amber-brand focus-visible:outline-none",
                  direction === "next" && "order-last",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            );
          })}
          <span
            aria-live="polite"
            className="font-mono text-xs text-muted-foreground"
          >
            Paire {pairIndex + 1} / {pairCount}
          </span>
        </div>
      ) : null}
    </figure>
  );
}

/** Agrandissement plein écran (dialogue natif : focus piégé, Échap pour fermer). */
function Lightbox({
  project,
  version,
  index,
  setIndex,
  onClose,
}: {
  project: PublicProjectDetail;
  version: PublicVersion;
  index: number;
  setIndex: (index: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const shots = version.screenshots;
  const shot = shots[Math.min(index, shots.length - 1)];

  // Fond inerte (dialogue modal) : inutile de bloquer aussi le défilement de la page.
  useModalDialog(ref, { lockScroll: false });

  if (!shot) return null;
  // Capture verticale ou page longue : pleine largeur et défilement vertical,
  // plutôt qu'une miniature illisible réduite à la hauteur de l'écran.
  const tall = shot.height > shot.width * 1.2;

  return (
    <dialog
      ref={ref}
      aria-label={`Capture agrandie — ${project.title}, ${version.label}`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
      onKeyDown={(event) => {
        if (shots.length < 2) return;
        if (event.key === "ArrowLeft") setIndex(cycle(index, -1, shots.length));
        if (event.key === "ArrowRight") setIndex(cycle(index, 1, shots.length));
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-7xl rounded-2xl border border-white/10 bg-panel-dark p-2 text-white backdrop:bg-black/80 sm:p-3"
    >
      <div className="relative">
        {tall ? (
          <div
            // Zone défilante atteignable au clavier (flèches haut/bas).
            tabIndex={0}
            role="region"
            aria-label="Capture défilante"
            className="max-h-[80dvh] overflow-y-auto overscroll-contain rounded-xl bg-black/40 focus-visible:ring-2 focus-visible:ring-amber-vivid focus-visible:outline-none"
          >
            <Image
              src={shot.src}
              width={shot.width}
              height={shot.height}
              alt={shot.alt}
              unoptimized
              className="h-auto w-full"
            />
          </div>
        ) : (
          <div className="flex min-h-40 items-center justify-center overflow-hidden rounded-xl bg-black/40">
            <Image
              src={shot.src}
              width={shot.width}
              height={shot.height}
              alt={shot.alt}
              unoptimized
              className="max-h-[75dvh] w-full object-contain"
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fermer l'agrandissement"
          className={cn(roundButtonClass, "absolute top-3 right-3")}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        {shots.length > 1 ? (
          <>
            <NavButton
              direction="prev"
              label="Capture précédente"
              onClick={() => setIndex(cycle(index, -1, shots.length))}
            />
            <NavButton
              direction="next"
              label="Capture suivante"
              onClick={() => setIndex(cycle(index, 1, shots.length))}
            />
            <span
              aria-hidden="true"
              className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-panel-dark/85 px-3 py-1 font-mono text-xs text-white backdrop-blur-sm"
            >
              {index + 1} / {shots.length}
            </span>
          </>
        ) : null}
      </div>
      <p className="mt-2 text-center font-mono text-[11px] text-sky-soft-const/80">
        {shot.caption ? `${shot.caption} · ` : null}
        {project.title} · {versionCaption(version)}
        {shots.length > 1 ? " — flèches ← → pour naviguer" : null}
      </p>
    </dialog>
  );
}

function VersionBody({ version }: { version: PublicVersion }) {
  const hasFeatures = version.features.length > 0;
  return (
    <>
      {/* Grand écran : récit à gauche, fonctionnalités à droite, pour garder des
          lignes lisibles malgré la largeur de la fiche. */}
      <div
        className={cn(
          "space-y-7",
          hasFeatures &&
            "lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10 lg:space-y-0",
        )}
      >
        <div className="space-y-7">
          <section aria-label="À propos de cette version">
            <Kicker>{"// à propos"}</Kicker>
            <div className="mt-3 max-w-4xl space-y-3 text-base leading-relaxed text-sky-soft">
              {version.description
                .split(/\n\s*\n/)
                .filter((paragraph) => paragraph.trim())
                .map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph.trim()}
                  </p>
                ))}
            </div>
          </section>

          {version.improvements.length > 0 ? (
            <section
              aria-label="Améliorations de cette version"
              className="rounded-2xl border border-amber-brand/30 bg-amber-brand/[0.07] p-5"
            >
              <p className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-amber-brand uppercase">
                <Sparkles className="size-4" aria-hidden="true" />
                Ce qui change dans cette version
              </p>
              <ul className="mt-3.5 space-y-2.5">
                {version.improvements.map((improvement, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
                  >
                    <Plus
                      className="mt-0.5 size-4 shrink-0 text-amber-brand"
                      aria-hidden="true"
                    />
                    {improvement}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        {hasFeatures ? (
          <section aria-label="Fonctionnalités principales">
            <Kicker>{"// fonctionnalités clés"}</Kicker>
            <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {version.features.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-foreground/[0.04] px-3.5 py-2.5 text-sm leading-relaxed text-sky-soft"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-link"
                    aria-hidden="true"
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {version.challenges.length > 0 ? (
        <section aria-label="Difficultés techniques et solutions">
          <Kicker>{"// difficultés & solutions"}</Kicker>
          <ul className="mt-3.5 grid gap-3 lg:grid-cols-2">
            {version.challenges.map((challenge, index) => (
              <li
                key={index}
                className="rounded-xl border border-border bg-foreground/[0.04] p-4 sm:p-5"
              >
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-amber-brand"
                    aria-hidden="true"
                  />
                  <span className="whitespace-pre-line">
                    <span className="font-semibold text-amber-brand">
                      Difficulté :{" "}
                    </span>
                    {challenge.problem}
                  </span>
                </p>
                <p className="mt-2.5 flex items-start gap-2.5 text-sm leading-relaxed text-sky-soft">
                  <Wrench
                    className="mt-0.5 size-4 shrink-0 text-green-600 dark:text-green-400"
                    aria-hidden="true"
                  />
                  <span className="whitespace-pre-line">
                    <span className="font-semibold text-foreground">
                      Solution :{" "}
                    </span>
                    {challenge.solution}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

type ProjectDetailProps = {
  project: PublicProjectDetail;
  /** Version demandée dans l'URL (?version=v2) ; par défaut la plus récente. */
  initialVersion?: string | null;
  titleId: string;
};

/**
 * Fiche d'un projet (page /projets/[slug]) : identité et versions, liens et
 * technologies, galerie ou comparaison, lightbox, puis contenus de la version.
 */
export function ProjectDetail({
  project,
  initialVersion,
  titleId,
}: ProjectDetailProps) {
  const [versionSlug, setVersionSlug] = useState(
    () => pickVersion(project.versions, initialVersion)?.slug,
  );
  const [shotIndex, setShotIndex] = useState(0);
  const [mode, setMode] = useState<"gallery" | "compare">("gallery");
  const [pairIndex, setPairIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const version = pickVersion(project.versions, versionSlug)!;
  const pair = comparePair(project.versions);
  const multiVersion = project.versions.length > 1;

  const switchVersion = (slug: string) => {
    setVersionSlug(slug);
    setShotIndex(0);
    setMode("gallery");
    // Version partageable par l'URL, sans nouvelle entrée d'historique.
    const url = new URL(window.location.href);
    url.searchParams.set("version", slug);
    window.history.replaceState(window.history.state, "", url);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    topRef.current?.scrollIntoView({
      block: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    // scroll-mt : au changement de version, le haut de fiche ne passe pas sous
    // l'en-tête fixe du site.
    <div ref={topRef} className="scroll-mt-24">
      <div className="border-b border-border px-5 pt-5 pb-4 sm:px-7 lg:px-10 lg:pt-7 lg:pb-6">
        {project.context ? (
          <p className={cn(kickerClass, "mb-1.5")}>{project.context}</p>
        ) : null}
        <h1
          id={titleId}
          className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          {project.title}
        </h1>
        <div className="mt-1 flex flex-col items-start gap-2.5">
          <p className={categoryClass}>{project.category.name}</p>
          {project.badgeLabel ? (
            <ProjectBadge
              label={project.badgeLabel}
              tone={project.badgeTone}
              placement="surface"
            />
          ) : null}
        </div>

        {multiVersion ? (
          <div
            role="group"
            aria-label="Versions du projet"
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            <GitBranch
              className="size-4 shrink-0 text-muted-foreground/60"
              aria-hidden="true"
            />
            {project.versions.map((item) => {
              const active = item.slug === version.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => switchVersion(item.slug)}
                  className={cn(
                    pillClass,
                    active
                      ? "bg-amber-vivid text-amber-ink shadow-lg shadow-amber-vivid/25"
                      : "border border-border bg-foreground/5 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <ProjectVersionActions
          projectTitle={project.title}
          version={version}
          className="mt-5"
        />
      </div>

      <div
        key={version.slug}
        className="version-enter space-y-7 px-5 py-6 sm:px-7 lg:space-y-9 lg:px-10 lg:py-8"
      >
        <p className="max-w-4xl text-base leading-relaxed text-foreground/90">
          {project.summary}
        </p>

        {pair ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Mode d'affichage des captures"
              className="inline-flex items-center rounded-full border border-border bg-foreground/5 p-1"
            >
              <button
                type="button"
                aria-pressed={mode === "gallery"}
                onClick={() => setMode("gallery")}
                className={cn(
                  "rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-all focus-visible:ring-2 focus-visible:ring-amber-brand focus-visible:outline-none",
                  mode === "gallery"
                    ? "bg-amber-vivid text-amber-ink shadow"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Galerie
              </button>
              <button
                type="button"
                aria-pressed={mode === "compare"}
                onClick={() => {
                  setPairIndex(0);
                  setMode("compare");
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-all focus-visible:ring-2 focus-visible:ring-amber-brand focus-visible:outline-none",
                  mode === "compare"
                    ? "bg-amber-vivid text-amber-ink shadow"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Comparer {pair.from.label} / {pair.to.label}
              </button>
            </div>
            {mode === "gallery" ? (
              <p className="font-mono text-[11px] text-muted-foreground">
                {`${version.screenshots.length} capture${version.screenshots.length > 1 ? "s" : ""} · ${version.label}`}
              </p>
            ) : null}
          </div>
        ) : null}

        {mode === "compare" && pair ? (
          <CompareView
            from={pair.from}
            to={pair.to}
            pairIndex={pairIndex}
            setPairIndex={setPairIndex}
          />
        ) : (
          <Gallery
            project={project}
            version={version}
            index={shotIndex}
            setIndex={setShotIndex}
            onZoom={() => setZoomed(true)}
          />
        )}

        <VersionBody version={version} />
      </div>

      {zoomed && version.screenshots.length > 0 ? (
        <Lightbox
          project={project}
          version={version}
          index={shotIndex}
          setIndex={setShotIndex}
          onClose={() => setZoomed(false)}
        />
      ) : null}
    </div>
  );
}
