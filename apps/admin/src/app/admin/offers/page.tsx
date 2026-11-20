"use client";
import { CrudPage } from "@/components/admin/CrudPage";

export default function OffersPage() {
  return (
    <CrudPage
      title="Offers"
      endpoint="/offers"
      fields={[
        { key: "title", label: "Offer title", placeholder: "Festive Glow Combo — 20% off" },
        { key: "validUntil", label: "Valid until", type: "date" },
        { key: "sortOrder", label: "Sort order", type: "number" },
        { key: "description", label: "Description", type: "textarea" },
        { key: "isActive", label: "Visible on site", type: "checkbox" },
      ]}
      display={(r) => ({
        title: String(r.title),
        sub: [r.description, r.isActive ? "visible" : "hidden"].filter(Boolean).join(" · ") as string,
      })}
    />
  );
}
