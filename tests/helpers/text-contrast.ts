import { expect, type Locator } from "@playwright/test";

// Let Chromium resolve Tailwind lab() colors, translucent placeholders and
// inherited backgrounds. These assertions target flat, opaque controls.
export async function expectReadableText(
  target: Locator,
  pseudo: "::selection" | "::placeholder" | null = null,
) {
  await expect(target).toBeVisible();
  await expect(target).toHaveCSS("opacity", "1");
  const ratio = await target.evaluate((element, pseudo) => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    const paint = (color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      const channel = (c: number) =>
        c / 255 <= 0.04045
          ? c / 255 / 12.92
          : ((c / 255 + 0.055) / 1.055) ** 2.4;
      return (
        0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b) + 0.05
      );
    };
    const backgrounds: string[] = [];
    for (let node: Element | null = element; node; node = node.parentElement)
      backgrounds.push(getComputedStyle(node).backgroundColor);
    paint("white");
    for (const color of backgrounds.reverse()) paint(color);
    const style = getComputedStyle(element, pseudo);
    const bg = paint(style.backgroundColor);
    const fg = paint(style.color);
    return Math.max(bg, fg) / Math.min(bg, fg);
  }, pseudo);
  expect(ratio, String(target) + (pseudo ?? "")).toBeGreaterThanOrEqual(4.5);
}
