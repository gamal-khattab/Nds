"use client";

import { createContext, useContext, type ReactNode } from "react";
import { adminText, type AdminLocale } from "./admin-i18n";

const AdminLocaleContext = createContext<AdminLocale>("ar");

export function AdminLocaleProvider({ value, children }: { value: AdminLocale; children: ReactNode }) {
  return <AdminLocaleContext.Provider value={value}>{children}</AdminLocaleContext.Provider>;
}

export function useAdminLocale(): AdminLocale {
  return useContext(AdminLocaleContext);
}

export function useAdminText() {
  return adminText[useContext(AdminLocaleContext)];
}
