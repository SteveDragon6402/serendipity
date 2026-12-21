import { createHmac, timingSafeEqual } from "crypto";
import { readWhatsAppConfig } from "./config";
import { updateDeliveryByMessageId, type DeliveryStatus } from "./delivery-store";

export function verifyWebhookChallenge(query: URLSearchParams): string | null {
  const mode = query.get("hub.mode");
  const token = query.get("hub.verify_token");
  const challenge = query.get("hub.challenge");
  const expected = readWhatsAppConfig().verifyToken;
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return challenge;
  }
  return null;
}

export function verifyWebhookSignature(rawBody: string, header: string | null): boolean {
  const secret = readWhatsAppConfig().appSecret;
  if (!secret || !header || !header.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const actual = header.slice("sha256=".length);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(actual, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

type StatusEvent = {
  id?: string;
  status?: string;
  errors?: Array<{ title?: string; message?: string }>;
};

export function applyWebhookStatuses(payload: unknown): number {
  if (!payload || typeof payload !== "object") return 0;
  const entries = (payload as { entry?: unknown[] }).entry;
  if (!Array.isArray(entries)) return 0;
  let updated = 0;
  for (const entry of entries) {
    const changes = (entry as { changes?: unknown[] }).changes;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const statuses = (change as { value?: { statuses?: StatusEvent[] } }).value?.statuses;
      if (!Array.isArray(statuses)) continue;
      for (const event of statuses) {
        if (!event.id || !event.status) continue;
        const mapped = mapStatus(event.status);
        if (!mapped) continue;
        const error =
          mapped === "failed"
            ? event.errors?.[0]?.message || event.errors?.[0]?.title || "WhatsApp delivery failed"
            : null;
        const row = updateDeliveryByMessageId(event.id, { status: mapped, error });
        if (row) updated += 1;
      }
    }
  }
  return updated;
}

function mapStatus(status: string): DeliveryStatus | null {
  if (status === "sent") return "sent";
  if (status === "delivered") return "delivered";
  if (status === "read") return "read";
  if (status === "failed") return "failed";
  return null;
}
