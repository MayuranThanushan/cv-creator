import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { CVData, FontId, TemplateId } from "../types/cv";
import { contactLine, toSections, type Section } from "../lib/sections";

// Never hyphenate words: hyphen-split keywords hurt ATS matching.
Font.registerHyphenationCallback((word) => [word]);

export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "Centered header, ruled sections. Safe for any industry." },
  { id: "modern", name: "Modern", description: "Bold accent name with clean left-aligned sections." },
  { id: "minimal", name: "Minimal", description: "Quiet and airy with understated headings." },
  { id: "compact", name: "Compact", description: "Dense layout that fits more on one page." },
  { id: "executive", name: "Executive", description: "Strong top band and spaced capitals for senior roles." },
];

const FAMILY: Record<FontId, { regular: string; bold: string; italic: string }> = {
  Helvetica: { regular: "Helvetica", bold: "Helvetica-Bold", italic: "Helvetica-Oblique" },
  "Times-Roman": { regular: "Times-Roman", bold: "Times-Bold", italic: "Times-Italic" },
  Courier: { regular: "Courier", bold: "Courier-Bold", italic: "Courier-Oblique" },
};

interface Look {
  base: number;
  pad: number;
  gap: number;
  align: "left" | "center";
  nameSize: number;
  nameUpper?: boolean;
  nameAccent?: boolean;
  nameSpacing?: number;
  topBand?: boolean;
  heading: (accent: string) => Style;
  headingUpper: boolean;
  headingBar?: boolean;
  contactSep: string;
}

const LOOKS: Record<TemplateId, Look> = {
  classic: {
    base: 10.5,
    pad: 42,
    gap: 12,
    align: "center",
    nameSize: 22,
    heading: (a) => ({ color: a, borderBottomWidth: 1, borderBottomColor: a, paddingBottom: 2, fontSize: 11.5 }),
    headingUpper: true,
    contactSep: "  |  ",
  },
  modern: {
    base: 10.5,
    pad: 42,
    gap: 13,
    align: "left",
    nameSize: 26,
    nameAccent: true,
    heading: (a) => ({ color: a, fontSize: 12 }),
    headingUpper: false,
    headingBar: true,
    contactSep: "   ·   ",
  },
  minimal: {
    base: 10,
    pad: 54,
    gap: 16,
    align: "left",
    nameSize: 20,
    heading: () => ({ color: "#6b7280", fontSize: 9.5, letterSpacing: 1.5 }),
    headingUpper: true,
    contactSep: "  /  ",
  },
  compact: {
    base: 9.5,
    pad: 32,
    gap: 8,
    align: "left",
    nameSize: 18,
    heading: (a) => ({ color: a, fontSize: 10.5, borderBottomWidth: 0.75, borderBottomColor: "#d1d5db", paddingBottom: 1.5 }),
    headingUpper: true,
    contactSep: " | ",
  },
  executive: {
    base: 10.5,
    pad: 46,
    gap: 14,
    align: "center",
    nameSize: 24,
    nameUpper: true,
    nameSpacing: 3,
    topBand: true,
    heading: () => ({ color: "#111827", fontSize: 11, letterSpacing: 2, borderBottomWidth: 1.5, borderBottomColor: "#111827", paddingBottom: 3 }),
    headingUpper: true,
    contactSep: "   •   ",
  },
};

const ensureUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : /^[\w.-]+@[\w.-]+$/.test(u) ? `mailto:${u}` : `https://${u}`);

function SectionBlock({ s, look, fam, accent }: { s: Section; look: Look; fam: (typeof FAMILY)[FontId]; accent: string }) {
  const st = StyleSheet.create({
    section: { marginTop: look.gap },
    heading: { fontFamily: fam.bold, marginBottom: look.gap * 0.45, ...look.heading(accent) },
    bar: { borderLeftWidth: 3, borderLeftColor: accent, paddingLeft: 6 },
    item: { marginBottom: look.gap * 0.5 },
    row: { flexDirection: "row", justifyContent: "space-between" },
    h: { fontFamily: fam.bold, flexShrink: 1, paddingRight: 8 },
    meta: { color: "#4b5563", fontSize: look.base - 0.5 },
    sub: { fontFamily: fam.italic, color: "#374151" },
    text: { fontSize: look.base, lineHeight: 1.35, marginTop: 1 },
    bullet: { flexDirection: "row", marginTop: 1.5, paddingLeft: 4 },
    dot: { width: 10 },
    btext: { flex: 1, fontSize: look.base, lineHeight: 1.35 },
  });

  const title = look.headingUpper ? s.title.toUpperCase() : s.title;
  return (
    <View style={st.section}>
      <View style={look.headingBar ? st.bar : {}} wrap={false} minPresenceAhead={48}>
        <Text style={st.heading}>{title}</Text>
      </View>
      {s.items.map((i, idx) =>
        s.key === "skills" ? (
          <Text key={idx} style={[st.text, { marginBottom: 2 }]}>
            {i.heading ? <Text style={{ fontFamily: fam.bold }}>{i.heading}: </Text> : null}
            {i.text}
          </Text>
        ) : (
          <View key={idx} style={st.item} wrap={(i.bullets?.length ?? 0) > 4}>
            {(i.heading || i.meta) && (
              <View style={st.row}>
                <Text style={st.h}>{i.heading ?? ""}</Text>
                {i.meta ? <Text style={st.meta}>{i.meta}</Text> : null}
              </View>
            )}
            {i.sub ? <Text style={st.sub}>{i.sub}</Text> : null}
            {i.text ? <Text style={st.text}>{i.text}</Text> : null}
            {(i.bullets ?? []).map((b, j) => (
              <View key={j} style={st.bullet}>
                <Text style={st.dot}>•</Text>
                <Text style={st.btext}>{b}</Text>
              </View>
            ))}
          </View>
        )
      )}
    </View>
  );
}

export function CVDocument({ data }: { data: CVData }) {
  const { template, accent, font } = data.settings;
  const look = LOOKS[template];
  const fam = FAMILY[font];
  const p = data.personal;
  const contact = contactLine(data);
  const sections = toSections(data);

  const st = StyleSheet.create({
    page: {
      paddingVertical: look.pad,
      paddingHorizontal: look.pad,
      fontFamily: fam.regular,
      fontSize: look.base,
      color: "#111827",
      ...(look.topBand ? { borderTopWidth: 8, borderTopColor: accent } : {}),
    },
    header: { textAlign: look.align, alignItems: look.align === "center" ? "center" : "flex-start" },
    name: {
      fontFamily: fam.bold,
      fontSize: look.nameSize,
      color: look.nameAccent ? accent : "#111827",
      letterSpacing: look.nameSpacing ?? 0,
    },
    title: { fontSize: look.base + 1.5, color: "#374151", marginTop: 3 },
    contact: { flexDirection: "row", flexWrap: "wrap", justifyContent: look.align === "center" ? "center" : "flex-start", marginTop: 5, color: "#374151", fontSize: look.base - 0.5 },
    link: { color: "#374151", textDecoration: "none" },
  });

  return (
    <Document title={p.name ? `${p.name} — CV` : "CV"} author={p.name || undefined} subject="Curriculum Vitae" creator="CV Creator" producer="CV Creator">
      <Page size="A4" style={st.page}>
        {(p.name || p.title || contact.length > 0) && (
          <View style={st.header}>
            {p.name ? <Text style={st.name}>{look.nameUpper ? p.name.toUpperCase() : p.name}</Text> : null}
            {p.title ? <Text style={st.title}>{p.title}</Text> : null}
            {contact.length > 0 && (
              <View style={st.contact}>
                {contact.map((c, i) => (
                  <Text key={i}>
                    {c.includes(".") && !c.includes(" ") ? (
                      <Link src={ensureUrl(c)} style={st.link}>
                        {c}
                      </Link>
                    ) : (
                      c
                    )}
                    {i < contact.length - 1 ? look.contactSep : ""}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}
        {sections.map((s) => (
          <SectionBlock key={s.key} s={s} look={look} fam={fam} accent={accent} />
        ))}
      </Page>
    </Document>
  );
}
