import type { Metadata } from "next";
import { CallAnalyzer } from "@/components/calls/CallAnalyzer";
import { CrmLookupPanel } from "@/components/calls/CrmLookupPanel";
import { DirectorReportsPanel } from "@/components/calls/DirectorReportsPanel";
import { WhatsAppReportsPanel } from "@/components/calls/WhatsAppReportsPanel";
import "./calls.css";

export const metadata: Metadata = {
  title: "Sales call analysis",
  description: "Upload sales-call audio for a transcript and analysis.",
};

export default function CallsPage() {
  return (
    <>
      <CallAnalyzer />
      <div className="calls-page calls-page--follow">
        <DirectorReportsPanel />
        <CrmLookupPanel />
        <WhatsAppReportsPanel />
      </div>
    </>
  );
}
