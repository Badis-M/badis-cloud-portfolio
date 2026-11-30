import { expect, test } from "@playwright/test";

const externalLinks = {
  site: "https://portfolio.badismerakchi.com",
  github: "https://github.com/Badis-M",
  linkedin: "https://www.linkedin.com/in/merakchi",
  consulting: "https://consulting.badismerakchi.com/",
  cv: "/Badis_Cloud_AI.pdf",
  featuredRepository: "https://github.com/Badis-M/aws-eks-platform-golden-path",
  azureMigration: "https://github.com/Badis-M/azure-legacy-app-migration-lab",
  awsEphemeralWebPlatform: "https://github.com/Badis-M/aws-ephemeral-web-platform",
  awsEksLandingZone: "https://github.com/Badis-M/aws-eks-landing-zone",
  pokedexLive: "https://pokedex.badismerakchi.com/",
  pokedexRepository: "https://github.com/Badis-M/pokedex-devops-deployment-lab",
  kubernetesVisualOpsLive: "https://k8s.badismerakchi.com",
  kubernetesVisualOpsRepository: "https://github.com/Badis-M/k8s-visual-ops-lab",
};

test.describe("Portfolio", () => {
  test.beforeEach(async ({ page }) => {
    // Keep local and CI browser checks out of production analytics.
    await page.route("https://static.cloudflareinsights.com/beacon.min.js", (route) =>
      route.fulfill({ contentType: "application/javascript", body: "" }),
    );
  });

  test("both languages include exactly one unbundled analytics beacon", async ({ page }) => {
    for (const path of ["/", "/fr/"]) {
      await page.goto(path);
      const beacon = page.locator('script[src="https://static.cloudflareinsights.com/beacon.min.js"]');
      await expect(beacon).toHaveCount(1);
      await expect(beacon).toHaveAttribute("type", "module");
      expect(JSON.parse((await beacon.getAttribute("data-cf-beacon")) ?? "{}")).toEqual({
        token: "ff718cf9ce144ac99ec23aea5aaf09d8",
      });
    }
  });

  test("English homepage loads and main buttons point to the expected URLs", async ({ page }) => {
    await page.goto("/#profile");

    await expect(page).toHaveTitle(/Badis Merakchi/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Senior Cloud & DevOps Consultant");

    await expect(page.getByRole("link", { name: "Download CV" })).toHaveAttribute("href", externalLinks.cv);
    await expect(page.getByRole("link", { name: "GitHub ↗" }).first()).toHaveAttribute("href", externalLinks.github);
    await expect(page.getByRole("link", { name: "LinkedIn ↗" }).first()).toHaveAttribute("href", externalLinks.linkedin);
  });

  test("French page loads through language switch and main buttons point to the expected URLs", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("link", { name: "FR", exact: true }).click();

    await expect(page).toHaveURL(/\/fr\/?$/);
    await page.goto("/fr/#profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Consultant senior Cloud & DevOps");

    await expect(page.getByRole("link", { name: "Télécharger le CV" })).toHaveAttribute("href", externalLinks.cv);
    await expect(page.getByRole("link", { name: "GitHub ↗" }).first()).toHaveAttribute("href", externalLinks.github);
    await expect(page.getByRole("link", { name: "LinkedIn ↗" }).first()).toHaveAttribute("href", externalLinks.linkedin);
  });

  test("bilingual pages expose canonical, language, and social metadata", async ({ page }) => {
    for (const languagePage of [
      {
        path: "/",
        canonical: `${externalLinks.site}/`,
        locale: "en_CH",
        title: "Badis Merakchi | Cloud & DevOps Engineer in Geneva",
      },
      {
        path: "/fr/",
        canonical: `${externalLinks.site}/fr/`,
        locale: "fr_CH",
        title: "Badis Merakchi | Ingénieur Cloud & DevOps à Genève",
      },
    ]) {
      await page.goto(languagePage.path);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", languagePage.canonical);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", `${externalLinks.site}/`);
      await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute("href", `${externalLinks.site}/fr/`);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", `${externalLinks.site}/`);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", languagePage.title);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", languagePage.canonical);
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", languagePage.locale);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `${externalLinks.site}/og-portfolio.png`);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

      const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? "{}");
      expect(schema["@type"]).toBe("Person");
      expect(schema.name).toBe("Badis Merakchi");
      expect(schema.sameAs).toEqual([externalLinks.github, externalLinks.linkedin, externalLinks.consulting]);
    }
  });

  test("English page presents professional delivery in one section", async ({ page }) => {
    await page.goto("/#experience");

    await expect(page.locator("#experience .role-line").filter({ hasText: "Senior Cloud Consultant" })).toBeVisible();
    await expect(page.locator(".role-line span")).toHaveText("2022 – 2026");
    await expect(page.locator("#client-avaloq")).toContainText("Avaloq");
    const clientEngagements = page.locator(".case-index");
    for (const client of ["Rothschild", "Swissquote", "Corner Bank", "LEMO", "IEC"]) {
      await expect(clientEngagements).toContainText(client);
    }

    await page.goto("/#skills");
    const professionalDelivery = page.locator("#skills");
    await expect(professionalDelivery.getByRole("heading", { name: "Technical expertise" })).toBeVisible();
    for (const tool of ["Kubernetes", "EKS", "AKS", "Prometheus", "Grafana", "ServiceMonitor"]) {
      await expect(professionalDelivery).toContainText(tool);
    }
    await expect(page.locator("footer")).toContainText("Geneva–Lausanne region");
  });

  test("French page presents professional delivery in one section", async ({ page }) => {
    await page.goto("/fr/#experience");

    await expect(page.locator("#experience .role-line").filter({ hasText: "Senior Cloud Consultant" })).toBeVisible();
    await expect(page.locator(".role-line span")).toHaveText("2022 – 2026");
    await expect(page.locator("#client-avaloq")).toContainText("Avaloq");
    const clientEngagements = page.locator(".case-index");
    for (const client of ["Rothschild", "Swissquote", "Corner Bank", "LEMO", "IEC"]) {
      await expect(clientEngagements).toContainText(client);
    }

    await page.goto("/fr/#skills");
    const professionalDelivery = page.locator("#skills");
    await expect(professionalDelivery.getByRole("heading", { name: "Expertise technique" })).toBeVisible();
    for (const tool of ["Kubernetes", "EKS", "AKS", "Prometheus", "Grafana", "ServiceMonitor"]) {
      await expect(professionalDelivery).toContainText(tool);
    }
    await expect(page.locator("footer")).toContainText("Région Genève–Lausanne");
  });

  test("bilingual pages keep the new proof sections within the mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const path of ["/", "/fr"]) {
      await page.goto(path + "#experience");
      await expect(page.locator("#experience .role-line").filter({ hasText: "Senior Cloud Consultant" })).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );

      expect(hasHorizontalOverflow).toBeFalsy();
    }
  });

  for (const [path, backLabel] of [
    ["/fr/", "Retour à la galerie"],
    ["/", "Back to gallery"],
  ] as const) {
    test(`floating back button returns to the gallery from a direct link (${path})`, async ({ page }) => {
      await page.goto(path + "#experience");
      const room = page.locator("#gallery-room");
      const back = room.getByRole("button", { name: backLabel, exact: true });
      await expect(back).toBeVisible();
      await expect(room.locator(".language-switch, .room-toolbar")).toHaveCount(0);
      await room.evaluate(el => el.scrollTo(0, el.scrollHeight));
      await expect(back).toBeInViewport();
      await back.click();
      await expect(page.locator("#gallery-room")).toBeHidden();
      await expect(page.locator("#station-experience a")).toBeFocused();
    });
  }

  test("English project buttons point to the expected URLs", async ({ page }) => {
    await page.goto("/#projects");

    await expect(page.locator(`a[href="${externalLinks.featuredRepository}"]`)).toHaveText("View repository ↗");
    await expect(page.locator(`a[href="${externalLinks.azureMigration}"]`)).toHaveText("View repository ↗");
    await expect(page.locator(`a[href="${externalLinks.awsEphemeralWebPlatform}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.awsEksLandingZone}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.pokedexLive}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.pokedexRepository}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.kubernetesVisualOpsLive}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.kubernetesVisualOpsRepository}"]`)).toHaveCount(0);
  });

  test("French project buttons point to the expected URLs", async ({ page }) => {
    await page.goto("/fr/#projects");

    await expect(page.locator(`a[href="${externalLinks.featuredRepository}"]`)).toHaveText("Voir le dépôt ↗");
    await expect(page.locator(`a[href="${externalLinks.azureMigration}"]`)).toHaveText("Voir le dépôt ↗");
    await expect(page.locator(`a[href="${externalLinks.awsEphemeralWebPlatform}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.awsEksLandingZone}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.pokedexLive}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.pokedexRepository}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.kubernetesVisualOpsLive}"]`)).toHaveCount(0);
    await expect(page.locator(`a[href="${externalLinks.kubernetesVisualOpsRepository}"]`)).toHaveCount(0);
  });

  test("each client case opens in the experience screen and keeps its technical details", async ({ page }) => {
    for (const path of ["/", "/fr/"]) {
      await page.goto(path + "#experience");
      const first = page.locator("#client-avaloq");
      await expect(first).toContainText(path === "/" ? "three environments" : "trois environnements");
      await first.locator("summary").press("Enter");
      await expect(first.locator(".detail-points")).toBeVisible();
      for (const link of await page.locator(".case-index a").all()) {
        await link.press("Enter");
        const hash = await link.getAttribute("href");
        const selected = page.locator(".client-case:visible");
        await expect(selected).toHaveCount(1);
        await expect(selected).toHaveAttribute("id", hash!.slice(1));
        await expect(link).toHaveAttribute("aria-current", "true");
        await expect(selected.locator(".detail-points li").first()).toHaveCount(1);
      }
      await page.reload();
      await expect(page.locator("#client-iec")).toBeVisible();
      await page.locator(".case-index a").first().click();
      await expect(first.locator(".detail-points")).toContainText(path === "/" ? "Kubernetes cluster administration" : "Administration de clusters Kubernetes");
    }
  });

  test("CV PDF is served", async ({ request }) => {
    const response = await request.get(externalLinks.cv);

    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-type"]).toContain("application/pdf");
  });

  test("Infra Academy and OpenClaw are visible in both languages", async ({ page }, testInfo) => {
    for (const path of ["/", "/fr/"]) {
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(path + "#profile");
        await expect(page.locator(".hero-teaching")).toContainText(
          path === "/" ? "leading workshops" : "atelier avec des équipes techniques",
        );
        await expect(page.locator(".hero-teaching")).toContainText(
          path === "/" ? "I develop Infra Academy" : "Je développe Infra Academy",
        );
        await page.locator(".learning-shortcut").click();
        await expect(page).toHaveURL(/#learning-platforms$/);
        const platforms = page.locator("#learning-platforms");
        await expect(platforms.getByRole("heading", { name: "Infra Academy", exact: true })).toBeVisible();
        await expect(page.getByRole("heading", { name: "K8s Visual Ops Lab", exact: true })).toHaveCount(0);
        const demo = page.locator("#openclaw .agent-workflow");
        const demoImage = demo.getByRole("img");
        await demoImage.scrollIntoViewIfNeeded();
        await expect.poll(() => demoImage.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1180);
        await expect(demo.getByRole("link")).toHaveAttribute("href", "/images/projects/openclaw-web-ui-demo.png");
        await expect(demo.locator("figcaption")).toContainText(path === "/" ? "Demo data" : "Données de démonstration");
        await expect(page.locator("#openclaw")).toContainText("Linux Security Audit");
        await expect(page.locator(`a[href="${externalLinks.kubernetesVisualOpsLive}"]`)).toHaveCount(0);
        await expect(platforms.locator('a[href="https://academy.badismerakchi.com/"]')).toHaveAttribute("target", "_blank");
        for (const image of await platforms.locator("img").all()) {
          await image.scrollIntoViewIfNeeded();
          await expect(image).toHaveAttribute("alt", /.+/);
          await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBeTruthy();
        }
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
        const language = path === "/" ? "en" : "fr";
        await platforms.screenshot({ path: testInfo.outputPath(`learning-${language}-${width}.png`) });
        await page.locator("#openclaw").screenshot({ path: testInfo.outputPath(`openclaw-${language}-${width}.png`) });
      }
    }
  });

  test("OpenClaw preview opens and closes in place", async ({ page }) => {
    for (const [path, width, closeLabel] of [["/fr/", 390, "Fermer"], ["/", 1440, "Close"]] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path + "#projects");
      const originalUrl = page.url();
      const trigger = page.locator("[data-openclaw-preview]");
      const preview = page.locator("#openclaw-preview");
      await trigger.click();
      await expect(preview).toBeVisible();
      await expect(preview.getByRole("button", { name: closeLabel })).toBeFocused();
      await expect(page).toHaveURL(originalUrl);
      await page.keyboard.press("Escape");
      await expect(preview).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.press("Enter");
      await expect(preview).toBeVisible();
      await preview.getByRole("button", { name: closeLabel }).click();
      await expect(preview).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.click();
      await expect(preview).toBeVisible();
      await page.mouse.click(2, 2);
      await expect(preview).toBeHidden();
      await expect(page).toHaveURL(originalUrl);
    }
  });

  test("screen interiors use the gallery fonts and work without JavaScript", async ({ browser, request, baseURL }) => {
    for (const font of ["share-tech-mono.woff2", "manrope-variable.woff2"]) {
      expect((await request.get(`/fonts/${font}`)).ok()).toBeTruthy();
    }
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    try {
      const page = await context.newPage();
      for (const path of ["/", "/fr/"]) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
        await expect(page.locator("h1")).toHaveCSS("font-family", /Share Tech Mono/);
        await expect(page.locator("h1")).toHaveText(path === "/" ? "Senior Cloud & DevOps Consultant" : "Consultant senior Cloud & DevOps");
        await expect(page.locator(".availability-label")).toBeVisible();
        await expect(page.locator(".project-details").first()).toHaveAttribute("open", "");
        await page.locator(".project-details summary").first().click();
        await expect(page.locator(".project-details").first()).not.toHaveAttribute("open", "");
        await page.locator(".project-details summary").first().click();
        await expect(page.locator(".project-details").first()).toHaveAttribute("open", "");
      }
    } finally {
      await context.close();
    }
  });

  test("new design preserves bilingual proof and accessible project details", async ({ page }) => {
    for (const path of ["/", "/fr/"]) {
      await page.goto(path + "#profile");
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator(".hero-facts")).toContainText("Lausanne");
      await expect(page.locator(".hero-facts")).toContainText("C1");
      await expect(page.locator("#education")).toContainText("Dublin City University");
      await expect(page.locator("#experience")).toContainText("Amazon EKS");
      await expect(page.locator("#client-avaloq")).not.toContainText("AKS");
      const clientCards = page.locator(".client-case:not(#client-avaloq)");
      await expect(clientCards).toHaveCount(5);
      for (const card of await clientCards.all()) {
        const pointCount = await card.locator("li").count();
        expect(pointCount).toBeGreaterThanOrEqual(3);
        expect(pointCount).toBeLessThanOrEqual(4);
      }
      await expect(page.locator(".hero a", { hasText: "Consulting" })).toHaveAttribute("href", externalLinks.consulting);
      await page.goto(path + "#projects");
      const details = page.locator(".project-details").first();
      for (const projectDetails of await page.locator(".project-details").all()) {
        await expect(projectDetails).toHaveAttribute("open", "");
        await expect(projectDetails.locator("li").first()).toBeVisible();
      }
      await details.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(details).not.toHaveAttribute("open", "");
      await page.keyboard.press("Enter");
      await expect(details).toHaveAttribute("open", "");
      await expect(details.locator("li").first()).toBeVisible();
    }
  });

  test("new layout fits narrow mobile, tablet and desktop viewports", async ({ page }, testInfo) => {
    for (const path of ["/", "/fr/"]) {
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await expect(page.locator(".trefoil-stage")).toBeVisible();
        await expect(page.locator(".screen-stop")).toHaveCount(6);
        await page.screenshot({ path: testInfo.outputPath(`gallery-${width}-${path === "/" ? "en" : "fr"}.png`) });
        await page.goto(path + "#profile");
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
        await expect(page.locator("#gallery-room .gallery-return")).toBeVisible();
        const language = path === "/" ? "en" : "fr";
        await page.screenshot({ path: testInfo.outputPath(`${language}-${width}.png`), fullPage: false });
        await page.locator(".hero").screenshot({ path: testInfo.outputPath(`${language}-${width}-hero.png`) });
      }
    }
  });

  test("SEO discovery files and social image are served", async ({ request }) => {
    const [robots, sitemap, socialImage] = await Promise.all([
      request.get("/robots.txt"),
      request.get("/sitemap.xml"),
      request.get("/og-portfolio.png"),
    ]);

    expect(robots.ok()).toBeTruthy();
    expect(await robots.text()).toContain(`Sitemap: ${externalLinks.site}/sitemap.xml`);
    expect(sitemap.ok()).toBeTruthy();
    expect(await sitemap.text()).toContain(`${externalLinks.site}/fr/`);
    expect(socialImage.ok()).toBeTruthy();
    expect(socialImage.headers()["content-type"]).toContain("image/png");
  });
  for (const path of ["/", "/fr/"]) {
    test(`gallery cards reveal their screen in place and restore the gallery on Back (${path})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const initialDocument = await page.evaluate(() => performance.timeOrigin);
      for (const id of ["profile", "experience", "skills", "projects", "education", "contact"]) {
        const link = page.locator(`#station-${id} a`);
        await link.click();
        const room = page.locator("#gallery-room");
        await expect(room).toBeVisible();
        await expect(room).toHaveAttribute("data-screen", id);
        await expect(room.locator(".gallery-return")).toBeVisible();
        await expect(room.locator(".screen-title:visible")).toHaveCSS("font-family", /Share Tech Mono/);
        const overflow = await room.evaluate(el => el.scrollWidth - el.clientWidth);
        expect(overflow).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => performance.timeOrigin)).toBe(initialDocument);
        await expect(room.locator(`section#${id}`)).toBeVisible();
        await expect(room.locator("main > section:visible")).toHaveCount(1);
        await page.keyboard.press("Escape");
        await expect(room).toBeHidden();
        await expect(link).toBeFocused();
      }
    });
  }
});

test("the first tap opens the mobile card and Back restores the gallery language switch", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  try {
    const page = await ctx.newPage();
    await page.goto("/fr/");
    const link = page.locator("#station-profile a");
    await link.tap();
    await expect(page.locator("#gallery-room #profile")).toBeVisible();
    await page.locator("#gallery-room .gallery-return").tap();
    await expect(page.locator("#gallery-room")).toBeHidden();
    await page.locator(".gallery-header").getByRole("link", { name: "EN", exact: true }).tap();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  } finally {
    await ctx.close();
  }
});

test("the mobile opening fills the expanded viewport and both text blocks travel together", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 412, height: 891 } });
  try {
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setSmallViewportHeightDifferenceOverride", { difference: 80 });
    await page.goto("/fr/");
    const scene = page.locator(".descent-sequence[data-trefoil-handoff]");
    await scene.waitFor({ state: "attached" });
    const stage = page.locator(".trefoil-stage");
    expect(await stage.evaluate(el => Math.abs(el.clientHeight - visualViewport!.height))).toBeLessThan(2);

    const moveTo = (progress: number) => stage.evaluate((el, fraction) => {
      const track = el.closest<HTMLElement>(".trefoil-opening")!;
      const distance = track.offsetHeight - el.clientHeight;
      window.scrollTo({ top: scrollY + track.getBoundingClientRect().top + distance * fraction, behavior: "instant" });
    }, progress);
    const positions = () => scene.evaluate(el => ({
      title: el.querySelector(".trefoil-words > div")!.getBoundingClientRect().top,
      copy: el.querySelector(".descent-copy")!.getBoundingClientRect().top,
    }));
    await moveTo(.58);
    await expect(scene).toHaveAttribute("data-trefoil-handoff", "opening");
    const start = await positions();
    await moveTo(.75);
    await expect(scene).toHaveAttribute("data-trefoil-handoff", "reveal");
    const end = await positions();
    expect(start.title - end.title).toBeGreaterThan(30);
    expect(Math.abs((start.title - end.title) - (start.copy - end.copy))).toBeLessThan(1.5);
    await moveTo(.58);
    await expect(scene).toHaveAttribute("data-trefoil-handoff", "opening");
    expect(Math.abs((await positions()).copy - start.copy)).toBeLessThan(1.5);
  } finally {
    await ctx.close();
  }
});

test("each glass preview moves its own page diagonally under a fixed title", async ({ page }) => {
  // Exercise the native pending view deterministically, before the model is available.
  await page.route("**/models/spine*.gz", route => route.abort());
  for (const path of ["/", "/fr/"]) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    for (const card of await page.locator(".section-panel a").all()) {
      await card.focus();
      await expect(card).toHaveAttribute("data-preview", "");
      await expect(card.locator(".preview-subject strong")).toHaveCount(4);
      const delta = await card.evaluate(link => {
        const board = link.querySelector<HTMLElement>(".preview-board")!;
        const title = link.querySelector<SVGSVGElement>(".showcase-foil svg")!;
        const move = board.getAnimations()[0]!;
        move.pause();
        move.currentTime = 0;
        const start = board.getBoundingClientRect(), ink = title.getBoundingClientRect();
        move.currentTime = 11000;
        const end = board.getBoundingClientRect(), finalInk = title.getBoundingClientRect();
        return { x: end.x - start.x, y: end.y - start.y, titleX: finalInk.x - ink.x, titleY: finalInk.y - ink.y };
      });
      expect(delta.x).toBeLessThan(-10);
      expect(delta.y).toBeLessThan(-10);
      expect(delta.titleX).toBe(0);
      expect(delta.titleY).toBe(0);
    }
  }
});
