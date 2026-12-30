/**
 * CodeCitadel 4-role hierarchical RBAC.
 *
 * Database keys stay stable (`admin`, `management`, `teacher`, `student`) for zero-breakage
 * compatibility with existing accounts and shipped mobile builds, while the UI presents
 * CodeCitadel's branded hierarchy: The Architect, The Prime Step Management, The Educator, The Learner.
 */

export const ROLES = ["fellowship", "tester", "student", "teacher", "management", "management_plus", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "classes:attend",
  "classes:manage",
  "exams:manage",
  "reports:view:own",
  "reports:view:assigned",
  "reports:view:institute",
  "announcements:class",
  "announcements:official",
  "events:manage",
  "courses:manage",
  "notes:manage",
  "subjects:manage",
  "certificates:manage",
  "users:manage:limited",
  "users:manage",
  "permissions:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export interface PermissionOverrides {
  grant?: Permission[];
  revoke?: Permission[];
}

export interface RoleMeta {
  rank: number;
  name: string;
  short: string;
  tagline: string;
}

export const ROLE_META: Record<Role, RoleMeta> = {
  admin: {
    rank: 5,
    name: "The Architect",
    short: "The Architect",
    tagline: "Platform owner with complete control over CodeCitadel.",
  },
  management_plus: {
    rank: 4,
    name: "ManagementPlus",
    short: "ManagementPlus",
    tagline: "Extended management role with elevated institute oversight and controls.",
  },
  management: {
    rank: 3,
    name: "The Prime Step Management",
    short: "Management",
    tagline: "Official announcements, events, batch operations and institute reports.",
  },
  teacher: {
    rank: 2,
    name: "The Educator",
    short: "Educator",
    tagline: "Create exams, manage classrooms and track student progress.",
  },
  student: {
    rank: 1,
    name: "The Learner",
    short: "Learner",
    tagline: "Student · Classes, exams, courses & community.",
  },
  tester: {
    rank: 1,
    name: "The Tester",
    short: "Tester",
    tagline: "Testing account with full learner access, no community posting gate or social links.",
  },
  fellowship: {
    rank: 1,
    name: "The Fellowship",
    short: "Fellowship",
    tagline: "Independent community member · Unlimited posts, open sharing & full community access.",
  },
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  "classes:attend": "Attend classes",
  "classes:manage": "Manage classrooms & batches",
  "exams:manage": "Create & manage exams",
  "reports:view:own": "View own reports",
  "reports:view:assigned": "View assigned student reports",
  "reports:view:institute": "View institute-wide reports",
  "announcements:class": "Post class announcements",
  "announcements:official": "Publish official announcements",
  "events:manage": "Manage events & notifications",
  "courses:manage": "Create & manage courses",
  "notes:manage": "Manage global notes & study material",
  "subjects:manage": "Manage subjects & syllabus",
  "certificates:manage": "Issue & manage certificates",
  "users:manage:limited": "Approve educators & view people",
  "users:manage": "Full user & role management",
  "permissions:manage": "Manage platform permissions",
};

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  fellowship: [],
  tester: [
    "classes:attend",
    "reports:view:own",
  ],
  student: [
    "classes:attend",
    "reports:view:own",
  ],
  teacher: [
    "classes:attend",
    "classes:manage",
    "exams:manage",
    "reports:view:own",
    "reports:view:assigned",
    "announcements:class",
  ],
  management: [
    "classes:attend",
    "classes:manage",
    "reports:view:own",
    "reports:view:assigned",
    "reports:view:institute",
    "announcements:class",
    "announcements:official",
    "events:manage",
    "users:manage:limited",
  ],
  management_plus: [
    "classes:attend",
    "classes:manage",
    "reports:view:own",
    "reports:view:assigned",
    "reports:view:institute",
    "announcements:class",
    "announcements:official",
    "events:manage",
    "users:manage:limited",
  ],
  admin: [...PERMISSIONS],
};

export type Actor = { role: Role | null; permissions?: PermissionOverrides | null } | null | undefined;

/** Checks whether an actor holds a specific permission, honoring The Architect override and per-user overrides. */
export function can(actor: Actor, permission: Permission): boolean {
  if (!actor?.role) return false;
  if (actor.role === "admin") return true;
  if (actor.permissions?.revoke?.includes(permission)) return false;
  if (actor.permissions?.grant?.includes(permission)) return true;
  return ROLE_PERMISSIONS[actor.role]?.includes(permission) ?? false;
}

export const canAny = (actor: Actor, permissions: readonly Permission[]) => permissions.some((p) => can(actor, p));
export const canAll = (actor: Actor, permissions: readonly Permission[]) => permissions.every((p) => can(actor, p));

export function effectivePermissions(actor: Actor): Permission[] {
  if (!actor?.role) return [];
  if (actor.role === "admin") return [...PERMISSIONS];
  const set = new Set<Permission>(ROLE_PERMISSIONS[actor.role] ?? []);
  for (const p of actor.permissions?.grant ?? []) set.add(p);
  for (const p of actor.permissions?.revoke ?? []) set.delete(p);
  return PERMISSIONS.filter((p) => set.has(p));
}

export function hasMinRole(role: Role | null | undefined, minRole: Role): boolean {
  if (!role || !(role in ROLE_META)) return false;
  return ROLE_META[role].rank >= ROLE_META[minRole].rank;
}

export function roleLabel(role: Role | null | undefined, style: "full" | "short" = "short"): string {
  if (!role || !(role in ROLE_META)) return "Not finished";
  return style === "full" ? ROLE_META[role].name : ROLE_META[role].short;
}

export const isManagementRole = (role: Role | null | undefined): boolean =>
  role === "management" || role === "management_plus";

export const isStaffRole = (role: Role | null | undefined): boolean =>
  role === "admin" || isManagementRole(role) || role === "teacher";

/** Recording a live class is only for the Architect for now, and only in a class they teach. */
export const mayRecord = (user: { role: Role }, canTeach: boolean): boolean => canTeach && user.role === "admin";

export const isLearnerRole = (role: Role | null | undefined): boolean =>
  role === "student" || role === "tester";

/** Who can sit an exam. A fellow can, so the places to ask for answers are shut to them as well while they write. */
export const takesExams = (role: Role | null | undefined): boolean => isLearnerRole(role) || role === "fellowship";

/** Whether a page kept for these roles is also this person's. The tester does everything a student does, and ManagementPlus inherits management routes. */
export const roleAllowed = (role: Role, roles: readonly Role[]): boolean =>
  !roles.length || roles.includes(role) || (role === "tester" && roles.includes("student")) || (role === "management_plus" && roles.includes("management"));

/** Reads about the whole institute: The Architect and management. It never means they may change anything. */
export const seesInstitute = (actor: Actor): boolean => can(actor, "reports:view:institute");

/** Which classes somebody's lists are made from. Whoever is not staff only ever gets the classes they joined. */
export function classScope(user: { id: string; role: Role | null; permissions?: PermissionOverrides | null }): { teacherId?: string; students?: string } {
  if (seesInstitute(user)) return {};
  return isStaffRole(user.role) ? { teacherId: user.id } : { students: user.id };
}

export const isFellowshipRole = (role: Role | null | undefined): boolean =>
  role === "fellowship";
