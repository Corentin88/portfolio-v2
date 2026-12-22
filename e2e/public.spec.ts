import { expect, test, type Page } from "@playwright/test";

const projectCard = (page: Page, title: string) =>
  page.getByRole("link", { name: `Découvrir le projet ${title}` });

test.describe("Accueil", () => {
  test("se charge avec les contenus et le titre SEO", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Portfolio E2E — Développeur fictif");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(projectCard(page, "Atlas Démo")).toBeVisible();
    await expect(projectCard(page, "Borealis Démo")).toBeVisible();
    // Brouillon jamais listé.
    await expect(page.getByText("Projet brouillon")).toHaveCount(0);
  });

  test("affiche la carte de visite avec les initiales sans photo", async ({
    page,
  }) => {
    await page.goto("/#presentation");
    const card = page.locator("#presentation");
    await expect(card.getByText("Corentin Lanaud")).toBeVisible();
    // Initiales et décor d'éditeur : visibles mais masqués aux lecteurs d'écran.
    // Copie masquée transitoire du streaming React exclue : une seule visible.
    await expect(
      card.getByText("CL", { exact: true }).filter({ visible: true }),
    ).toHaveCount(1);
    await expect(card.getByText("corentin.lanaud.tsx")).toBeVisible();
    await expect(card.getByRole("img")).toHaveCount(0);
  });

  test("navigue entre les sections depuis le menu", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Navigation principale" });
    for (const [label, id] of [
      ["Compétences", "competences"],
      ["Projets", "projets"],
      ["Parcours", "parcours"],
      ["Présentation", "presentation"],
    ] as const) {
      await nav.getByRole("link", { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toBeInViewport();
    }
  });

  test("bascule et mémorise le thème clair/sombre", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Passer en thème clair" }).click();
    await expect(html).not.toHaveClass(/dark/);
    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: "Passer en thème sombre" }).click();
    await expect(html).toHaveClass(/dark/);
  });
});

test.describe("Responsive", () => {
  for (const [name, viewport] of [
    ["mobile", { width: 375, height: 740 }],
    ["mobile large", { width: 390, height: 844 }],
    ["tablette portrait", { width: 768, height: 1024 }],
    ["tablette", { width: 820, height: 1180 }],
    ["portable", { width: 1366, height: 768 }],
    ["ordinateur", { width: 1440, height: 900 }],
    ["grand écran", { width: 1920, height: 1080 }],
  ] as const) {
    test(`aucun défilement horizontal (${name})`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const path of ["/", "/projets/atlas-demo"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(
          overflow,
          `${path} déborde de ${overflow}px`,
        ).toBeLessThanOrEqual(0);
      }
    });
  }

  test("menu mobile : ouverture, navigation, fermeture", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Ouvrir le menu" });
    await toggle.click();
    await expect(
      page.getByRole("button", { name: "Fermer le menu" }),
    ).toHaveAttribute("aria-expanded", "true");
    await page
      .getByRole("navigation", { name: "Menu mobile" })
      .getByRole("link", { name: "Projets" })
      .click();
    await expect(page).toHaveURL(/#projets$/);
    await expect(
      page.getByRole("button", { name: "Ouvrir le menu" }),
    ).toBeVisible();
  });
});

test.describe("Fiche projet", () => {
  const projectHeading = (page: Page) =>
    page.getByRole("heading", { level: 1, name: "Atlas Démo" });

  test("une carte ouvre la page complète, sans modale", async ({ page }) => {
    await page.goto("/#projets");
    await projectCard(page, "Atlas Démo").click();
    await expect(page).toHaveURL(/\/projets\/atlas-demo$/);
    await expect(projectHeading(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // Nouvelle page affichée depuis son début, pas à la position du catalogue.
    await expect(projectHeading(page)).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("");
  });

  test("suit les boutons précédent/suivant du navigateur", async ({ page }) => {
    await page.goto("/");
    await projectCard(page, "Atlas Démo").click();
    await expect(projectHeading(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(projectCard(page, "Atlas Démo")).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/\/projets\/atlas-demo$/);
    await expect(projectHeading(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("rechargement, accès direct et nouvel onglet : même page", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    await projectCard(page, "Atlas Démo").click();
    await expect(projectHeading(page)).toBeVisible();
    await page.reload();
    await expect(projectHeading(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    const tab = await context.newPage();
    await tab.goto("/projets/atlas-demo?version=v1");
    await expect(projectHeading(tab)).toBeVisible();
    await expect(
      tab
        .getByRole("group", { name: "Versions du projet" })
        .getByRole("button", { name: "Version 1" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(tab.getByRole("dialog")).toHaveCount(0);
    await tab.close();
  });

  test("versions, galerie et agrandissement", async ({ page }) => {
    await page.goto("/projets/atlas-demo");
    const versions = page.getByRole("group", { name: "Versions du projet" });

    // Version la plus récente par défaut.
    await expect(
      versions.getByRole("button", { name: "Version 2" }),
    ).toHaveAttribute("aria-pressed", "true");
    await versions.getByRole("button", { name: "Version 1" }).click();
    await expect(page).toHaveURL(/version=v1/);
    await expect(
      page.getByText("Description fictive de la version 1."),
    ).toBeVisible();

    const thumbnails = page.getByRole("group", {
      name: "Miniatures des captures — Version 1",
    });
    const shot = (n: number) =>
      thumbnails.getByRole("button", { name: `Afficher la capture ${n}` });
    await expect(shot(1)).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: "Capture suivante" }).click();
    await expect(shot(2)).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: "Capture précédente" }).click();
    await expect(shot(1)).toHaveAttribute("aria-current", "true");

    // Image servie réellement (média public).
    const image = page
      .getByRole("img", { name: "Capture fictive : Atlas 1" })
      .first();
    await expect(image).toBeVisible();
    expect(
      await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThan(0);

    const zoom = page.getByRole("button", { name: "Agrandir la capture" });
    await zoom.click();
    const lightbox = page.getByRole("dialog", { name: /Capture agrandie/ });
    await expect(lightbox).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
    // Focus rendu au bouton d'ouverture, page toujours affichée.
    await expect(zoom).toBeFocused();
    await expect(projectHeading(page)).toBeVisible();
  });

  test("ordinateur : fiche large, liens, technologies et comparateur", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/projets/atlas-demo");
    const article = page.getByRole("article");
    expect((await article.boundingBox())!.width).toBeGreaterThan(1300);

    const source = page.getByRole("link", { name: /Code source/ });
    const demo = page.getByRole("link", { name: /Voir la démo/ });
    await expect(source).toHaveCount(1);
    await expect(source).toHaveAttribute(
      "href",
      "https://example.com/atlas/v2/source",
    );
    await expect(demo).toHaveAttribute(
      "href",
      "https://example.com/atlas/v2/demo",
    );
    await expect(demo).toHaveAttribute("target", "_blank");

    // Toutes les technologies de la version, dans l'ordre saisi, sans repli.
    const technologies = page.getByRole("list", {
      name: "Technologies de Atlas Démo — Version 2",
    });
    await expect(technologies).toHaveCount(1);
    await expect(technologies.getByRole("listitem")).toHaveText([
      "TypeScript",
      "React",
      "Next.js",
      "Prisma",
      "MariaDB",
      "Docker",
      "Playwright",
    ]);
    await expect(
      page.getByRole("button", { name: /autre technologie/ }),
    ).toHaveCount(0);

    // Liens et technologies avant la galerie ; capture plus large qu'avant
    // (896 px) mais tenant dans la hauteur de l'écran, sans rognage.
    const capture = page
      .getByRole("img", { name: "Capture fictive : Atlas 3" })
      .first();
    const frame = (await capture.boundingBox())!;
    expect((await source.boundingBox())!.y).toBeLessThan(frame.y);
    expect((await technologies.boundingBox())!.y).toBeLessThan(frame.y);
    expect(frame.width).toBeGreaterThan(1000);
    expect(frame.height).toBeLessThan(900);
    await expect(capture).toHaveCSS("object-fit", "contain");

    // Liens et technologies propres à la version sélectionnée.
    await page
      .getByRole("group", { name: "Versions du projet" })
      .getByRole("button", { name: "Version 1" })
      .click();
    await expect(source).toHaveAttribute(
      "href",
      "https://example.com/atlas/v1/source",
    );
    await expect(demo).toHaveCount(0);
    await expect(
      page
        .getByRole("list", { name: "Technologies de Atlas Démo — Version 1" })
        .getByRole("listitem"),
    ).toHaveText(["TypeScript", "React"]);
    // Haut de fiche visible, pas masqué par l'en-tête fixe du site.
    await expect(projectHeading(page)).toBeInViewport();

    // Comparateur côte à côte, sans phrase explicative.
    const compareButton = page.getByRole("button", {
      name: "Comparer Version 1 / Version 2",
    });
    await compareButton.click();
    await expect(compareButton).toHaveAttribute("aria-pressed", "true");
    const compare = page.getByRole("figure", {
      name: "Comparaison entre Version 1 et Version 2",
    });
    const shots = compare.getByRole("img");
    await expect(shots).toHaveCount(2);
    const [left, right] = await Promise.all([
      shots.nth(0).boundingBox(),
      shots.nth(1).boundingBox(),
    ]);
    expect(Math.abs(left!.y - right!.y)).toBeLessThan(1);
    expect(right!.x).toBeGreaterThan(left!.x + left!.width);
    expect(left!.width).toBeGreaterThan(600);
    await expect(page.getByText(/Sur grand écran/)).toHaveCount(0);
    await expect(page.getByText(/affichées côte à côte/)).toHaveCount(0);
  });

  test("portable 1366 × 768 : la capture tient dans l'écran", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/projets/atlas-demo");
    const frame = (await page
      .getByRole("img", { name: "Capture fictive : Atlas 3" })
      .first()
      .boundingBox())!;
    expect(frame.height).toBeLessThan(768 - 96);
  });

  test("mobile : ordre de lecture, zones tactiles, comparateur empilé", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/projets/atlas-demo");

    const version1 = page
      .getByRole("group", { name: "Versions du projet" })
      .getByRole("button", { name: "Version 1" });
    const source = page.getByRole("link", { name: /Code source/ });
    const technologies = page.getByRole("list", {
      name: "Technologies de Atlas Démo — Version 2",
    });
    const summary = page.getByText(
      "Projet fictif à deux versions pour les tests E2E.",
    );
    await expect(source).toHaveCount(1);
    await expect(technologies.getByRole("listitem")).toHaveCount(7);
    await expect(
      page.getByRole("link", { name: "Tous les projets" }),
    ).toBeVisible();

    // Ordre : identité, versions, liens, technologies, puis description.
    const top = async (locator: typeof source) =>
      (await locator.boundingBox())!.y;
    expect(await top(projectHeading(page))).toBeLessThan(await top(version1));
    expect(await top(version1)).toBeLessThan(await top(source));
    expect(await top(source)).toBeLessThan(await top(technologies));
    expect(await top(technologies)).toBeLessThan(await top(summary));

    // Zones tactiles d'au moins 44 × 44 px.
    for (const target of [version1, source]) {
      const box = (await target.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }

    // Comparateur : captures l'une sous l'autre.
    await page
      .getByRole("button", { name: "Comparer Version 1 / Version 2" })
      .click();
    const shots = page
      .getByRole("figure", { name: "Comparaison entre Version 1 et Version 2" })
      .getByRole("img");
    const [first, second] = await Promise.all([
      shots.nth(0).boundingBox(),
      shots.nth(1).boundingBox(),
    ]);
    expect(second!.y).toBeGreaterThan(first!.y + first!.height);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });

  test("page complète et retour vers /#projets", async ({ page }) => {
    await page.goto("/projets/atlas-demo?version=v1");
    await expect(projectHeading(page)).toBeVisible();
    await expect(
      page.getByText("Description fictive de la version 1."),
    ).toBeVisible();
    await page.getByRole("link", { name: "Tous les projets" }).click();
    await expect(page).toHaveURL(/\/#projets$/);
    await expect(page.locator("#projets")).toBeInViewport();
  });
});

test.describe("Retour au catalogue", () => {
  const TOLERANCE = 2;
  const projectHeading = (page: Page, title: string) =>
    page.getByRole("heading", { level: 1, name: title });

  /** Position de défilement une fois stable (5 images identiques). */
  const settledScrollY = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let last = -1;
          let same = 0;
          const tick = () => {
            const y = Math.round(window.scrollY);
            same = y === last ? same + 1 : 0;
            last = y;
            if (same >= 5) resolve(y);
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );

  /** Positions relevées à chaque image pendant 600 ms : détecte tout saut ou glissement. */
  const scrollTrace = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const values: number[] = [];
          const start = performance.now();
          const tick = () => {
            values.push(Math.round(window.scrollY));
            if (performance.now() - start < 600) requestAnimationFrame(tick);
            else resolve(values);
          };
          tick();
        }),
    );

  /**
   * Défilement manuel (molette) amenant le lien de la carte à `offset` px du haut,
   * entièrement visible : le clic ne fait alors plus défiler la page.
   */
  async function wheelToCard(page: Page, title: string, offset = 260) {
    const card = projectCard(page, title);
    const target = await card.evaluate(
      (element, gap) =>
        Math.round(element.getBoundingClientRect().top + window.scrollY - gap),
      offset,
    );
    await page.mouse.wheel(0, target - (await settledScrollY(page)));
    // La molette agit de façon asynchrone : position relevée une fois la carte
    // entièrement visible et le défilement terminé.
    await expect(card).toBeInViewport({ ratio: 1 });
    const y = await settledScrollY(page);
    return { card, y };
  }

  /**
   * Clic souris réel au centre de l'élément, sans le défilement préalable de
   * locator.click() (la carte se soulève au survol : Playwright la juge instable
   * et refait défiler la page, ce qui fausserait la position mesurée).
   */
  async function clickInPlace(
    page: Page,
    locator: ReturnType<Page["locator"]>,
  ) {
    const box = (await locator.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }

  /** Position retrouvée immédiatement et sans aucun mouvement ensuite. */
  async function expectRestored(page: Page, expected: number) {
    const trace = await scrollTrace(page);
    const off = trace.filter((value) => Math.abs(value - expected) > TOLERANCE);
    expect(
      off,
      `attendu ${expected} ; positions relevées : ${trace.join(" ")}`,
    ).toEqual([]);
  }

  /**
   * Accueil hydraté (le bouton de thème n'a son libellé qu'après l'hydratation,
   * dans la même frontière Suspense que le catalogue) : avant, un clic de carte
   * serait une navigation HTML complète, hors du parcours testé.
   */
  async function gotoHome(page: Page) {
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: /Passer en thème/ }),
    ).toBeVisible();
  }

  test("défilement manuel puis Précédent, sans perturber les ancres", async ({
    page,
  }) => {
    await gotoHome(page);
    const { card, y } = await wheelToCard(page, "Atlas Démo");
    expect(y).toBeGreaterThan(1000);
    await clickInPlace(page, card);
    await expect(projectHeading(page, "Atlas Démo")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expectRestored(page, y);

    // Ancre du menu puis Précédent : restauration native intacte.
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Parcours" })
      .click();
    await expect(page).toHaveURL(/#parcours$/);
    await expect(
      page.locator("#parcours").filter({ visible: true }),
    ).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    // Restauration native (animée par scroll-behavior: smooth) : position finale.
    expect(Math.abs((await settledScrollY(page)) - y)).toBeLessThanOrEqual(
      TOLERANCE,
    );
  });

  test("lien « Tous les projets » : retour à la position exacte", async ({
    page,
  }) => {
    await gotoHome(page);
    const { card, y } = await wheelToCard(page, "Atlas Démo");
    await clickInPlace(page, card);
    await expect(projectHeading(page, "Atlas Démo")).toBeVisible();
    await page.getByRole("link", { name: "Tous les projets" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expectRestored(page, y);
    // Retour arrière réel : l'historique ne s'allonge pas.
    await page.goForward();
    await expect(projectHeading(page, "Atlas Démo")).toBeVisible();
  });

  test("arrivée par le menu (#projets) : position exacte, pas le haut de section", async ({
    page,
  }) => {
    await gotoHome(page);
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Projets" })
      .click();
    await expect(page).toHaveURL(/\/#projets$/);
    const sectionTop = await settledScrollY(page);
    const { card, y } = await wheelToCard(page, "Atlas Démo", 200);
    expect(Math.abs(y - sectionTop)).toBeGreaterThan(50);
    await clickInPlace(page, card);
    await expect(projectHeading(page, "Atlas Démo")).toBeVisible();
    await page.goBack();
    await expectRestored(page, y);
  });

  test("filtre actif conservé et position exacte", async ({ page }) => {
    await gotoHome(page);
    const filters = page.getByRole("group", {
      name: "Filtrer les projets par catégorie",
    });
    await filters.scrollIntoViewIfNeeded();
    await filters.getByRole("button", { name: "Mobile (1)" }).click();
    await expect(projectCard(page, "Atlas Démo")).toHaveCount(0);
    const { card, y } = await wheelToCard(page, "Borealis Démo");
    await clickInPlace(page, card);
    await expect(projectHeading(page, "Borealis Démo")).toBeVisible();
    await page.goBack();
    await expectRestored(page, y);
    await expect(
      filters.getByRole("button", { name: "Mobile (1)" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(projectCard(page, "Atlas Démo")).toHaveCount(0);
  });

  test("deux fiches consultées successivement", async ({ page }) => {
    await gotoHome(page);
    const first = await wheelToCard(page, "Atlas Démo");
    await clickInPlace(page, first.card);
    await expect(projectHeading(page, "Atlas Démo")).toBeVisible();
    await page.goBack();
    await expectRestored(page, first.y);

    const second = await wheelToCard(page, "Borealis Démo", 420);
    expect(Math.abs(second.y - first.y)).toBeGreaterThan(50);
    await clickInPlace(page, second.card);
    await expect(projectHeading(page, "Borealis Démo")).toBeVisible();
    await page.getByRole("link", { name: "Tous les projets" }).click();
    await expectRestored(page, second.y);
  });

  test("mobile : Précédent puis « Tous les projets »", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHome(page);
    const first = await wheelToCard(page, "Atlas Démo", 300);
    await clickInPlace(page, first.card);
    await expect(projectHeading(page, "Atlas Démo")).toBeVisible();
    await page.goBack();
    await expectRestored(page, first.y);

    const second = await wheelToCard(page, "Borealis Démo", 300);
    await clickInPlace(page, second.card);
    await expect(projectHeading(page, "Borealis Démo")).toBeVisible();
    await page.getByRole("link", { name: "Tous les projets" }).click();
    await expectRestored(page, second.y);
  });

  test("accès direct : « Tous les projets » mène à la section", async ({
    page,
  }) => {
    await page.goto("/projets/atlas-demo");
    await page.getByRole("link", { name: "Tous les projets" }).click();
    await expect(page).toHaveURL(/\/#projets$/);
    await expect(
      page
        .getByRole("heading", { name: /Découvrez mes projets/ })
        .filter({ visible: true }),
    ).toBeInViewport();
  });
});

test.describe("CV", () => {
  test("consultation et téléchargement", async ({ page, request }) => {
    const inline = await request.get("/cv");
    expect(inline.status()).toBe(200);
    expect(inline.headers()["content-type"]).toBe("application/pdf");
    expect(inline.headers()["content-disposition"]).toMatch(/^inline;/);

    await page.goto("/");
    const introduction = page.getByRole("region", { name: "Introduction" });
    const presentation = page.locator("#presentation");
    const preview = presentation.getByRole("link", {
      name: /Visualiser mon CV/,
    });
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute("href", "/cv");
    await expect(preview).toHaveAttribute("target", "_blank");

    for (const section of [introduction, presentation]) {
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        section.getByRole("link", { name: /Télécharger mon CV/ }).click(),
      ]);
      expect(file.suggestedFilename()).toMatch(/\.pdf$/);
    }
  });
});
