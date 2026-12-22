export const FINISH_GROUPS: ReadonlyArray<{ label: string; keywords: string[] }> = [
  { label: "Gloss Black", keywords: ["gloss black", "smoked gloss", "black brushed"] },
  { label: "Matte Black", keywords: ["matte black", "matte stealth", "powder-coated black", "anodised black", "anodised matte", "satin black"] },
  { label: "Carbon & Satin", keywords: ["carbon-look", "satin matte"] },
  { label: "Textured / Anti-Skid", keywords: ["textured matte", "matte textured", "matte anti-skid"] },
  { label: "Brushed Alloy", keywords: ["brushed aluminum", "brushed dark metal", "matte alloy", "smd ceramic"] },
  { label: "Leatherette & Suede", keywords: ["leatherette", "micro-suede", "perforated matte", "factory matte"] },
  { label: "Detailing & Care", keywords: ["liquid concentrate", "spray sealant", "twisted-loop"] },
];

export function matchesFinishGroup(variantFinish: string, selectedGroup: string): boolean {
  const lower = variantFinish.toLowerCase();
  const group = FINISH_GROUPS.find((g) => g.label.toLowerCase() === selectedGroup.toLowerCase());
  if (!group) return lower.includes(selectedGroup.toLowerCase());
  return group.keywords.some((kw) => lower.includes(kw));
}
