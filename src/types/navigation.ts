export type ToolCategory = "all" | "links" | "files" | "phone";

export type ToolId =
  | "link-cleaner"
  | "email-header"
  | "lookalike-viewer"
  | "id-watermark"
  | "text-redactor"
  | "terms-scanner"
  | "file-hash"
  | "clipboard-cleaner"
  | "app-permissions"
  | "password-generator"
  | "password-breach"
  | "private-dns"
  | "account-checklist"
  | "emergency-playbook"
  | "system-updates"
  | "file-inspector"
  | "wifi-checkup"
  | "message-scam";

export type TrustPageId =
  | "privacy-receipt"
  | "privacy-policy"
  | "what-we-do"
  | "how-checks-work"
  | "open-source"
  | "terms";

export type ScreenRoute =
  | { kind: "onboarding" }
  | { kind: "tab"; tab: "home" | "tools" | "history" | "settings" }
  | { kind: "scan" }
  | { kind: "tool"; toolId: ToolId }
  | { kind: "trust"; pageId: TrustPageId };
