import { z } from "zod";

const text = (max) => z.string().trim().max(max);
export const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9_-]+$/);
export const slug = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Utilisez des lettres minuscules, des chiffres et des tirets.");
const date = z.union([
  z.literal(""),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00Z`);
      return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value
      );
    }, "Date invalide."),
]);
export const role = z.enum(["admin", "editor", "viewer"]);
export const email = z
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
export const password = z
  .string()
  .min(12, "Le mot de passe doit contenir au moins 12 caractères.")
  .max(128);
export const loginSchema = z
  .object({ email, password: z.string().min(1).max(128) })
  .strict();
export const acceptSchema = z
  .object({
    token: z.string().min(30).max(100),
    name: text(100).min(2),
    password,
  })
  .strict();
export const personSchema = z
  .object({
    firstName: text(80).min(1),
    lastName: text(80).optional(),
    gender: z.enum(["male", "female", "other", "unspecified"]).optional(),
    birthDate: date.optional(),
    deathDate: date.optional(),
    birthPlace: text(180).optional(),
    location: text(180).optional(),
    bio: text(12000).optional(),
    occupation: text(150).optional(),
    photoId: z.union([id, z.literal("")]).optional(),
    isPublic: z.boolean().optional(),
  })
  .strict();
export const personDefaults = {
  lastName: "",
  gender: "unspecified",
  birthDate: "",
  deathDate: "",
  birthPlace: "",
  location: "",
  bio: "",
  occupation: "",
  isPublic: false,
};
export const familySchema = z
  .object({
    name: text(120).min(2).optional(),
    description: text(500).optional(),
    history: text(24000).optional(),
    rootPersonId: z.union([id, z.literal("")]).optional(),
    isPublic: z.boolean().optional(),
    publicSlug: slug.optional(),
    publicPersonIds: z.array(id).max(10000).optional(),
  })
  .strict();
export const platformFamilySchema = z
  .object({
    name: text(120).min(2),
    adminEmail: email,
  })
  .strict();
export const parentSchema = z
  .object({
    parentId: id,
    childId: id,
    kind: z.enum(["biological", "adoptive", "guardian"]),
  })
  .strict();
export const twinLinkSchema = z
  .object({ personIds: z.array(id).length(2) })
  .strict();
export const supplementaryIntroductionSchema = z
  .object({
    presentedPersonId: id,
    presenterPersonId: id,
  })
  .strict();
export const unionSchema = z
  .object({
    partnerIds: z.array(id).length(2),
    status: z.enum([
      "married",
      "partnered",
      "separated",
      "divorced",
      "widowed",
    ]),
    startDate: date.optional(),
    endDate: date.optional(),
  })
  .strict();
export const storySchema = z
  .object({
    title: text(180).min(2),
    content: text(24000).min(1),
    date: date.optional(),
    category: z.enum(["origins", "milestone", "memory"]),
    photoId: z.union([id, z.literal("")]).optional(),
  })
  .strict();
export const mediaSchema = z
  .object({
    title: text(180).optional(),
    caption: text(2000).optional(),
    personId: id.optional(),
  })
  .strict();
export const invitationSchema = z.object({ email, role }).strict();

export function validateLifeDates(person) {
  if (
    person.birthDate &&
    person.deathDate &&
    person.deathDate < person.birthDate
  )
    throw Object.assign(
      new Error("Le décès ne peut pas précéder la naissance."),
      { status: 422, code: "INVALID_DATES" },
    );
  if (
    person.birthDate &&
    person.birthDate > new Date().toISOString().slice(0, 10)
  )
    throw Object.assign(
      new Error("La date de naissance ne peut pas être future."),
      { status: 422, code: "INVALID_DATES" },
    );
  if (
    person.deathDate &&
    person.deathDate > new Date().toISOString().slice(0, 10)
  )
    throw Object.assign(
      new Error("La date de décès ne peut pas être future."),
      { status: 422, code: "INVALID_DATES" },
    );
}
