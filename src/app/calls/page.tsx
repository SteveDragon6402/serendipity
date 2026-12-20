import type { Metadata } from "next";
import { CallAnalyzer } from "@/components/calls/CallAnalyzer";
import "./calls.css";

export const metadata: Metadata = {
  title: "Sales call analysis",
  description: "Upload sales-call audio for a transcript and analysis.",
};

export default function CallsPage() {
  return <CallAnalyzer />;
}
