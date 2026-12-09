import Link from "next/link";
import { leseBetreiber, rechtstexte } from "@/lib/inhalte";

const linkStil = { color: "#64d2b4", textDecoration: "none" } as const;

/**
 * Footer with the operator's lines from betreiber.json and links to the privacy policy and
 * terms when their files exist. Renders nothing when there is neither. Server component.
 */
export function Fusszeile() {
  const { fusszeile } = leseBetreiber();
  const texte = rechtstexte();
  const rechtliches = [
    texte.datenschutz && { href: "/datenschutz", text: "Datenschutz" },
    texte.nutzungsbedingungen && { href: "/nutzungsbedingungen", text: "Nutzungsbedingungen" },
  ].filter((eintrag) => !!eintrag);
  if (fusszeile.length === 0 && rechtliches.length === 0) return null;
  return (
    <footer style={{
      padding: "32px",
      borderTop: "1px solid rgba(255,255,255,0.1)",
      textAlign: "center",
    }}>
      {fusszeile.map(({ text, link }, i) => (
        <p key={i} style={{ fontSize: "13px", color: "#ffffff", margin: i === 0 ? 0 : "8px 0 0" }}>
          {text}
          {link && " "}
          {link && (
            <a
              href={link.url}
              {...(link.url.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              style={linkStil}
            >
              {link.text}
            </a>
          )}
        </p>
      ))}
      {rechtliches.length > 0 && (
        <nav aria-label="Rechtliches" style={{ fontSize: "13px", margin: fusszeile.length > 0 ? "12px 0 0" : 0, display: "flex", justifyContent: "center", gap: "20px", flexWrap: "wrap" }}>
          {rechtliches.map(({ href, text }) => (
            <Link key={href} href={href} className="btn-text" style={linkStil}>{text}</Link>
          ))}
        </nav>
      )}
    </footer>
  );
}
