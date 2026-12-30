export type Gender = "male" | "female" | "other" | "unspecified";
export type AppLocale = "fr" | "en" | "ln";
export type FamilyRole = "admin" | "editor" | "viewer";
export type ParentKind = "biological" | "adoptive" | "guardian";
export type UnionStatus =
  "married" | "partnered" | "separated" | "divorced" | "widowed";
export type UnionRole = "primary" | "supplementary";
export interface Family {
  id: string;
  name: string;
  description: string;
  history: string;
  accent: string;
  rootPersonId: string;
  publicSlug: string;
  isPublic: boolean;
  createdAt: string;
  role?: FamilyRole;
}
export interface Person {
  id: string;
  familyId: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  birthDate: string;
  deathDate: string;
  birthPlace: string;
  location: string;
  occupation: string;
  bio: string;
  isPublic: boolean;
  photoId?: string;
  demoPortrait?: string;
  createdAt: string;
  updatedAt: string;
}
export interface Union {
  id: string;
  familyId: string;
  partnerIds: [string, string];
  status: UnionStatus;
  startDate: string;
  endDate: string;
}
export interface ParentLink {
  id: string;
  familyId: string;
  parentId: string;
  childId: string;
  kind: ParentKind;
}
export interface TwinLink {
  id: string;
  familyId: string;
  personIds: [string, string];
}
export interface SupplementaryIntroduction {
  id: string;
  familyId: string;
  presentedPersonId: string;
  presenterPersonId: string;
}
export interface Story {
  id: string;
  familyId: string;
  title: string;
  content: string;
  date: string;
  category: "origins" | "milestone" | "memory";
  photoId?: string;
  cover?: string;
}
export interface Media {
  id: string;
  familyId: string;
  title: string;
  caption: string;
  personId?: string;
  contentType: string;
  size: number;
  createdAt: string;
}
export interface User {
  id: string;
  name: string;
  email: string;
  isPlatformAdmin: boolean;
  familyId?: string;
}
export interface Membership {
  id: string;
  familyId: string;
  userId: string;
  role: FamilyRole;
  name?: string;
  email?: string;
}
export interface TreeData {
  persons: Person[];
  unions: Union[];
  parentLinks: ParentLink[];
  twinLinks?: TwinLink[];
  supplementaryIntroductions?: SupplementaryIntroduction[];
  rootPersonId?: string;
}
export interface DemoData extends TreeData {
  families: Family[];
  stories: Story[];
  media: Media[];
  users: User[];
  memberships: Membership[];
}
export interface TreeNode {
  id: string;
  personId: string;
  x: number;
  y: number;
  generation: number;
  gender?: Gender;
  isLineage?: boolean;
  isPartner?: boolean;
  twinPersonIds?: string[];
  unions?: Array<{
    id: string;
    number: number;
    slot: number;
    status: UnionStatus;
    role: UnionRole;
    introducedById: string;
    introducedPartnerId: string;
  }>;
}
export interface TreeEdge {
  id: string;
  type: "parent" | "union";
  kind?: ParentKind;
  branch?: number;
  branchSlot?: number;
  parentIds?: string[];
  parentLinkIds?: string[];
  junctionY?: number;
  status?: UnionStatus;
  role?: UnionRole;
  introducedById?: string;
  introducedPartnerId?: string;
  number?: number;
  slot?: number;
  labelX?: number;
  labelY?: number;
  source: string;
  target: string;
  path: string;
}
export interface TreeLayout {
  nodes: TreeNode[];
  edges: TreeEdge[];
  width: number;
  height: number;
}
export interface FamilyMemberStats {
  total: number;
  male: number;
  female: number;
  other: number;
  unspecified: number;
  living: number;
  deceased: number;
}
export const TREE_CARD_WIDTH: 180;
export const TREE_CARD_HEIGHT: 124;
export const TREE_ROW_PITCH: 254;
export const TREE_PARTNER_OFFSET: 48;
export const APP_LOCALES: AppLocale[];
export function localeFromPath(path: string): AppLocale | null;
export function localePath(path: string, locale?: AppLocale): string;
export function pathWithoutLocale(path: string): string;
export class GenealogyError extends Error {
  code: string;
  constructor(code: string, message: string);
}
export function createDemoData(): DemoData;
export function personName(person?: Partial<Person> | null): string;
export type PublicPerson = Pick<Person, "id" | "familyId" | "firstName" | "lastName" | "gender" | "birthDate" | "deathDate">;
export function publicTree(family: Family | undefined, data: TreeData): {
  family: Pick<Family, "name" | "description" | "publicSlug" | "rootPersonId">;
  persons: PublicPerson[];
  unions: Union[];
  parentLinks: ParentLink[];
  twinLinks: TwinLink[];
  supplementaryIntroductions: SupplementaryIntroduction[];
} | null;
export function getInitials(person?: Partial<Person> | null): string;
export function lifeDates(
  person?: Partial<Person> | null,
  locale?: "fr" | "en" | "ln",
): string;
export function getFamilyMemberStats(
  persons: Array<Partial<Person>>,
  familyId: string,
): FamilyMemberStats;
export function getLineagePersonIds(
  data: Partial<TreeData>,
  personId: string,
  direction?: "all" | "ancestors" | "descendants",
  includePartners?: boolean,
): string[];
export function validatePersonDates(person: Partial<Person>): true;
export function validateParentLink(
  data: Pick<TreeData, "persons" | "parentLinks"> &
    Partial<Pick<TreeData, "unions">>,
  candidate: Omit<ParentLink, "id"> & { id?: string },
): true;
export function validateTwinLink(
  data: Pick<TreeData, "persons" | "twinLinks">,
  candidate: Omit<TwinLink, "id"> & { id?: string },
): true;
export function validateSupplementaryIntroduction(
  data: Pick<TreeData, "persons" | "unions" | "parentLinks" | "supplementaryIntroductions" | "rootPersonId">,
  candidate: Omit<SupplementaryIntroduction, "id"> & { id?: string },
): true;
export function validateUnion(
  data: TreeData,
  candidate: Omit<Union, "id"> & { id?: string },
): true;
export function layoutTree(data?: Partial<Omit<TreeData, "persons">> & { persons?: PublicPerson[] }): TreeLayout;
export function getGenerationCount(data: Partial<TreeData>): number;
