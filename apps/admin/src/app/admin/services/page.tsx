"use client";
import { CrudPage } from "@/components/admin/CrudPage";

export default function ServicesPage() {
  return (
    <CrudPage
      title="Services"
      endpoint="/services"
      fields={[
        { key: "name", label: "Service name", placeholder: "Signature Glow Facial" },
        { key: "price", label: "Price (₹)", type: "number", placeholder: "1499" },
        { key: "category", label: "Category", placeholder: "Facial" },
        { key: "durationMins", label: "Duration (mins)", type: "number", placeholder: "60" },
        { key: "imageUrl", label: "Image URL", placeholder: "https://…" },
        { key: "sortOrder", label: "Sort order", type: "number" },
        { key: "description", label: "Description", type: "textarea" },
        { key: "isActive", label: "Visible on site", type: "checkbox" },
      ]}
      display={(r) => ({
        title: `${String(r.name)} — ₹${Number(r.price).toLocaleString("en-IN")}`,
        sub: [r.category, r.durationMins ? `${r.durationMins} mins` : null, r.isActive ? "visible" : "hidden"].filter(Boolean).join(" · ") as string,
      })}
    />
  );
}
