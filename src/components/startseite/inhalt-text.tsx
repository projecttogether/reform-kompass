import Markdown, { type Components } from "react-markdown";
import { istErlaubterLink } from "@/lib/startseite";

// Operator Markdown on the home page. Only paragraphs, emphasis, lists and https or
// mailto links are rendered. Raw HTML is dropped; images, headings and other elements
// keep only their text, and links with any other target become plain text.
const ERLAUBT = ["p", "br", "strong", "em", "ul", "ol", "li", "a", "img"];

const komponenten: Components = {
  // Images are never loaded; their alt text stays, so a linked image keeps a link text.
  img: ({ alt }) => <>{alt}</>,
  a: ({ href, children }) => {
    if (!href || !istErlaubterLink(href)) return <>{children}</>;
    return href.startsWith("https://")
      ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
      : <a href={href}>{children}</a>;
  },
};

export function InhaltText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      <Markdown allowedElements={ERLAUBT} unwrapDisallowed skipHtml components={komponenten}>{text}</Markdown>
    </div>
  );
}
