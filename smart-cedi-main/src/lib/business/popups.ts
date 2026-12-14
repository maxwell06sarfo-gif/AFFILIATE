export type PopupKind = "welcome" | "email" | "product";

const DAY = 24 * 60 * 60 * 1000;

export function choosePopup(input: {
  path: string;
  now: number;
  pageViews: number;
  subscribed: boolean;
  welcomeAt: number | null;
  emailAt: number | null;
  productAt: number | null;
  productSlug: string | null;
  elapsedMs: number;
  scrollRatio: number;
  exitIntent: boolean;
}): PopupKind | null {
  if (
    input.path.startsWith("/admin") ||
    input.path.startsWith("/login") ||
    input.path.startsWith("/privacy") ||
    input.path.startsWith("/unsubscribe")
  ) {
    return null;
  }

  const productReady =
    input.productSlug &&
    (input.productAt === null || input.now - input.productAt > 7 * DAY) &&
    (input.elapsedMs > 20000 || input.exitIntent);

  if (productReady) return "product";

  const welcomeDue = input.welcomeAt === null || input.now - input.welcomeAt > 14 * DAY;
  if (input.pageViews <= 1 && welcomeDue && (input.elapsedMs > 12000 || input.scrollRatio > 0.45 || input.exitIntent)) {
    return "welcome";
  }

  const emailDue = !input.subscribed && (input.emailAt === null || input.now - input.emailAt > 30 * DAY);
  if (emailDue && input.pageViews >= 2 && (input.elapsedMs > 15000 || input.exitIntent)) {
    return "email";
  }

  return null;
}
