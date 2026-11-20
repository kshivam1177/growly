"use client";
import { CrudPage } from "@/components/admin/CrudPage";

export default function GalleryPage() {
  return (
    <CrudPage
      title="Gallery"
      endpoint="/gallery"
      fields={[
        { key: "imageUrl", label: "Image URL", placeholder: "https://images.unsplash.com/…" },
        { key: "caption", label: "Caption", placeholder: "Bridal trial" },
        { key: "sortOrder", label: "Sort order", type: "number" },
      ]}
      display={(r) => ({ title: String(r.caption || r.imageUrl), sub: String(r.imageUrl) })}
    />
  );
}
