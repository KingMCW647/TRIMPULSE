import type { JsonLdObject } from '@/lib/seo';

/** Renders one or more schema.org JSON-LD objects. `<` is escaped to stay XSS-safe. */
export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
