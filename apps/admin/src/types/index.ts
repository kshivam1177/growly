import type { Role } from "@/generated/prisma/client";

export type { Role };

/** Identity + scope carried by the JWT. merchantId is the ONLY source of
 *  merchant scope in the whole system — never anything sent by the client. */
export interface ActorContext {
  userId: string;
  email: string;
  role: Role;
  merchantId: string | null; // null for SUPER_ADMIN
  permissions: string[];
  ipAddress?: string | null;
  userAgent?: string | null;
}

/** Paginated list envelope returned by list endpoints (plan step 4.2). */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SectionConfig {
  key: string;
  enabled: boolean;
}

export interface MerchantThemeConfig {
  templateId: string;
  palette: string;
  fontPair: string;
  heroStyle: string;
  animationsEnabled: boolean;
  sections: SectionConfig[];
}
