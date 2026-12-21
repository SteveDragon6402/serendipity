import { startWhatsAppScheduler } from "../src/lib/whatsapp/scheduler";

process.env.WHATSAPP_SCHEDULER_ENABLED = process.env.WHATSAPP_SCHEDULER_ENABLED ?? "true";

startWhatsAppScheduler();
console.log(
  "WhatsApp scheduler running. Live sends stay off unless WHATSAPP_SEND_ENABLED=true. Press Ctrl+C to stop."
);

setInterval(() => {
  // Keep the process alive when the scheduler timer is unref'd.
}, 60_000);
