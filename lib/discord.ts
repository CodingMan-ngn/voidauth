export async function fireWebhook(
  url: string | null | undefined,
  payload: Record<string, unknown>
): Promise<void> {
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {}
}
