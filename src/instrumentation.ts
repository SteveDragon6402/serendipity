export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startWhatsAppScheduler } = await import("@/lib/whatsapp/scheduler");
    startWhatsAppScheduler();
  }
}
