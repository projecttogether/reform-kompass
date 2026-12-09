import Markdown, { type Components } from "react-markdown";
import { Seitenkopf } from "@/components/konto/seitenkopf";
import { Fusszeile } from "@/components/fusszeile";
import * as stil from "@/components/konto/stil";

// Legal texts come from the operator's content folder. They are rendered without raw HTML,
// images (which could load from other hosts) or links other than these.
const ERLAUBT = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "ul", "ol", "li", "a", "strong", "em", "blockquote", "hr", "br", "code", "pre"];

/** Keeps web, mail and phone links, paths on this site and anchors; any other target is removed. */
export function sichereUrl(url: string): string {
  return /^(https:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(url) ? url : "";
}

const komponenten: Components = {
  a: ({ href, children }) => href
    ? <a href={href} {...(href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>
    : <>{children}</>,
};

/** Operator Markdown, sanitized. */
export function RechtstextMarkdown({ text }: { text: string }) {
  return (
    <Markdown skipHtml allowedElements={ERLAUBT} unwrapDisallowed urlTransform={sichereUrl} components={komponenten}>
      {text}
    </Markdown>
  );
}

/** Page layout for /datenschutz and /nutzungsbedingungen. */
export function RechtstextSeite({ text }: { text: string }) {
  return (
    <div style={{ ...stil.seite, display: "flex", flexDirection: "column" }}>
      <Seitenkopf />
      <main style={{ ...stil.inhalt, width: "100%", boxSizing: "border-box", flex: 1 }}>
        <article className="rechtstext prose prose-invert max-w-none">
          <RechtstextMarkdown text={text} />
        </article>
      </main>
      <Fusszeile />
    </div>
  );
}
