export interface DirtyPayloadCase {
  name: string;
  path: string;
  operation: "get" | "list" | "create" | "update";
  uid: string;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedOutcome: "PERMISSION_DENIED";
}

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    name: "Shadow field injection on profile create",
    path: "/users/u1",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    payload: { uid: "u1", displayName: "A", photoURL: "", isAdmin: true },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Cross-user profile read",
    path: "/users/u1",
    operation: "get",
    uid: "u2",
    emailVerified: true,
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Unverified email profile create",
    path: "/users/u1",
    operation: "create",
    uid: "u1",
    emailVerified: false,
    payload: { uid: "u1", displayName: "A", photoURL: "" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "UID spoofing on savedProject",
    path: "/users/u1/savedProjects/p1",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    payload: { ownerId: "u2", title: "Demo", folderName: "Demo", sourceLanguage: "Auto", targetLanguage: "km", status: "Waiting", progress: 0 },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Orphan preference write without parent user profile",
    path: "/users/u1/preferences/engine",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    payload: { ownerId: "u1", renderingProfile: "balanced_cpu" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Resource-poisoning invalid document ID",
    path: "/users/u1/savedProjects/bad$id",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Timestamp forgery on create",
    path: "/users/u1",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    payload: { uid: "u1", displayName: "A", photoURL: "", createdAt: "2020-01-01T00:00:00Z" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Immutable createdAt mutation on update",
    path: "/users/u1/savedProjects/p1",
    operation: "update",
    uid: "u1",
    emailVerified: true,
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Terminal state tampering after Completed",
    path: "/users/u1/savedProjects/p1",
    operation: "update",
    uid: "u1",
    emailVerified: true,
    payload: { status: "Waiting" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Oversized title string (>200 chars)",
    path: "/users/u1/savedProjects/p1",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    payload: { ownerId: "u1", title: "x".repeat(500) },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Value poisoning invalid renderingProfile enum",
    path: "/users/u1/preferences/engine",
    operation: "create",
    uid: "u1",
    emailVerified: true,
    payload: { ownerId: "u1", renderingProfile: "invalid_mode", speakingSpeed: 99 },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    name: "Cross-user list enumeration",
    path: "/users/u1/savedProjects",
    operation: "list",
    uid: "u2",
    emailVerified: true,
    expectedOutcome: "PERMISSION_DENIED",
  },
];
