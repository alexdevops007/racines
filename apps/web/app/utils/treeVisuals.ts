import type { Gender, UnionStatus } from "@racines/domain";

export const genderClass = (gender?: Gender) =>
  `gender-${gender || "unspecified"}`;

export const genderLabelKey = (gender?: Gender) => {
  if (gender === "male") return "Homme";
  if (gender === "female") return "Femme";
  if (gender === "other") return "Autre";
  return "Non précisé";
};

export const partnerLabelKey = (gender?: Gender, supplementary = false) => {
  if (gender === "male") return supplementary ? "Compagnon suppléant" : "Compagnon";
  if (gender === "female") return supplementary ? "Compagne suppléante" : "Compagne";
  if (supplementary) return "Partenaire suppléant·e";
  return "Partenaire";
};

const unionPalette = [
  "#315f8c",
  "#0a766e",
  "#965c10",
  "#7b4b9b",
  "#a04453",
  "#416f34",
  "#365eba",
  "#925263",
];

export const unionColor = (slot?: number) => {
  const index = Math.max(0, Math.trunc(slot ?? 0));
  if (unionPalette[index]) return unionPalette[index]!;
  // A tree can have more unions than the hand-tuned palette. Continue with
  // stable, high-contrast hues instead of reusing an earlier branch color.
  return `hsl(${(index * 137.508) % 360} 68% 34%)`;
};

// Branch and union colors share a palette so the union that starts a lineage
// and the descendants that inherit it stay visually connected.
export const lineageColor = unionColor;

export const unionStatusKey = (status?: UnionStatus) => ({
  married: "Mariage",
  partnered: "Union",
  separated: "Séparation",
  divorced: "Divorce",
  widowed: "Veuvage",
})[status || "partnered"];

export const unionDash = (status?: UnionStatus) => ({
  married: "",
  partnered: "9 4",
  separated: "6 4",
  divorced: "2 4",
  widowed: "10 3 2 3",
})[status || "partnered"];

export const parentKindKey = (kind?: string) => ({
  biological: "Filiation biologique",
  adoptive: "Adoption",
  guardian: "Tutelle",
})[kind || "biological"] || "Filiation biologique";

export const parentColor = (kind?: string) => ({
  biological: "#72558e",
  adoptive: "#28736a",
  guardian: "#896118",
})[kind || "biological"] || "#72558e";

export const parentDash = (kind?: string) => ({
  biological: "",
  adoptive: "7 4",
  guardian: "2 4",
})[kind || "biological"] || "";
