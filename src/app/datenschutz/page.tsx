import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DATENSCHUTZ_DATEI, leseRechtstext } from "@/lib/inhalte";
import { RechtstextSeite } from "@/components/rechtstext";

// Read from the content folder on each request; without the file the page does not exist.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Datenschutz" };

export default function DatenschutzSeite() {
  const text = leseRechtstext(DATENSCHUTZ_DATEI);
  if (!text) notFound();
  return <RechtstextSeite text={text} />;
}
