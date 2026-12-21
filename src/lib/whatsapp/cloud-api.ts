import { isWhatsAppSendEnabled, readWhatsAppConfig } from "./config";
import type { WhatsAppTemplatePayload } from "./templates";

export class WhatsAppLiveSendDisabledError extends Error {
  constructor() {
    super("WhatsApp live send is off. Payloads are written locally; Meta is not called.");
    this.name = "WhatsAppLiveSendDisabledError";
  }
}

type FetchLike = typeof fetch;

let fetchImpl: FetchLike = fetch;

export function setWhatsAppFetchForTests(next: FetchLike | null): void {
  fetchImpl = next ?? fetch;
}

function graphUrl(path: string): string {
  const config = readWhatsAppConfig();
  return `https://graph.facebook.com/${config.graphApiVersion}/${path}`;
}

function requireLiveSend(): { token: string; phoneNumberId: string } {
  if (!isWhatsAppSendEnabled()) {
    throw new WhatsAppLiveSendDisabledError();
  }
  const config = readWhatsAppConfig();
  if (!config.accessToken || !config.phoneNumberId) {
    throw new Error("WhatsApp access token or phone number ID is missing.");
  }
  return { token: config.accessToken, phoneNumberId: config.phoneNumberId };
}

export async function uploadWhatsAppMedia(options: {
  bytes: Buffer;
  filename: string;
  mimeType: string;
}): Promise<string> {
  const { token, phoneNumberId } = requireLiveSend();
  const form = new FormData();
  form.set("messaging_product", "whatsapp");
  form.set("type", options.mimeType);
  form.set(
    "file",
    new Blob([new Uint8Array(options.bytes)], { type: options.mimeType }),
    options.filename
  );
  const response = await fetchImpl(graphUrl(`${phoneNumberId}/media`), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const payload = (await response.json().catch(() => null)) as { id?: string; error?: { message?: string } } | null;
  if (!response.ok || !payload?.id) {
    throw new Error(payload?.error?.message || `WhatsApp media upload failed (${response.status}).`);
  }
  return payload.id;
}

export async function sendWhatsAppTemplate(
  payload: WhatsAppTemplatePayload
): Promise<{ messageId: string }> {
  const { token, phoneNumberId } = requireLiveSend();
  const response = await fetchImpl(graphUrl(`${phoneNumberId}/messages`), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const body = (await response.json().catch(() => null)) as
    | { messages?: Array<{ id?: string }>; error?: { message?: string } }
    | null;
  const messageId = body?.messages?.[0]?.id;
  if (!response.ok || !messageId) {
    throw new Error(body?.error?.message || `WhatsApp send failed (${response.status}).`);
  }
  return { messageId };
}
