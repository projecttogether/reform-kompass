import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BEDINGUNGEN_DATEI, leseRechtstext } from "@/lib/inhalte";
import { RechtstextSeite } from "@/components/rechtstext";

// Read from the content folder on each request; without the file the page does not exist.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nutzungsbedingungen" };

export default function NutzungsbedingungenSeite() {
  const text = leseRechtstext(BEDINGUNGEN_DATEI);
  if (!text) notFound();
  return <RechtstextSeite text={text} />;
}
