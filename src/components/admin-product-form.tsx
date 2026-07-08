"use client";

import { useActionState, useState } from "react";
import { type Prisma, type Product } from "@prisma/client";
import { Minus, Plus } from "lucide-react";

import type { ProductActionState } from "@/app/admin/actions";
import { RichTextEditor } from "@/components/rich-text-editor";

type ProductFormProps = {
  product?: Product;
  action: (state: ProductActionState, formData: FormData) => Promise<ProductActionState>;
};

const initialState: ProductActionState = {
  ok: true,
  message: ""
};

export function AdminProductForm({ product, action }: ProductFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [specRows, setSpecRows] = useState(() => formatSpecsForRows(product?.specs));

  const specsValue = specRows
    .map(({ label, value }) => ({
      label: label.trim(),
      value: value.trim()
    }))
    .filter(({ label, value }) => label && value)
    .map(({ label, value }) => `${label}: ${value}`)
    .join("\n");

  function updateSpecRow(index: number, field: "label" | "value", nextValue: string) {
    setSpecRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: nextValue } : row))
    );
  }

  function addSpecRow() {
    setSpecRows((current) => [...current, { label: "", value: "" }]);
  }

  function removeSpecRow(index: number) {
    setSpecRows((current) => {
      if (current.length === 1) {
        return [{ label: "", value: "" }];
      }

      return current.filter((_, rowIndex) => rowIndex !== index);
    });
  }

  return (
    <form action={formAction} className="grid gap-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      {state.message ? (
        <div className={`rounded-lg p-3 text-sm font-semibold ${state.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
          {state.message}
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Product name" name="name" defaultValue={product?.name} minLength={2} required />
        <Field label="Slug" name="slug" defaultValue={product?.slug} placeholder="tesla-powerwall-3" />
        <Field label="Brand" name="brand" defaultValue={product?.brand} minLength={2} required />
        <Field label="Price AUD" name="price" type="number" defaultValue={product?.price.toString()} min={0.01} step="0.01" required />
        <Field label="Capacity" name="capacity" defaultValue={product?.capacity} required />
        <Field label="Model" name="usableCapacity" defaultValue={product?.usableCapacity || ""} />
        <Field label="Battery chemistry" name="batteryChemistry" defaultValue={product?.batteryChemistry || ""} />
        <Field label="Warranty years" name="warrantyYears" type="number" defaultValue={product?.warrantyYears?.toString() || ""} min={0} step="1" />
        <Field label="Dimensions" name="dimensions" defaultValue={product?.dimensions || ""} />
        <Field label="Weight" name="weight" defaultValue={product?.weight || ""} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="imageFile">
            Upload product image
          </label>
          <input className="field" id="imageFile" name="imageFile" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
          <p className="mt-2 text-sm text-slate-500">JPG, PNG, WebP, or AVIF. Maximum 5 MB.</p>
        </div>
        <Field label="Image URL fallback" name="imageUrl" type="url" defaultValue={product?.imageUrl || ""} />
      </div>
      <div>
        <label className="label" htmlFor="description">
          Description
        </label>
        <RichTextEditor id="description" name="description" defaultValue={product?.description} />
        <p className="mt-2 text-sm text-slate-500">Use at least 20 characters so product cards and SEO descriptions read properly.</p>
      </div>
      <div>
        <label className="label" htmlFor="cardDescription">
          Card description
        </label>
        <textarea
          className="field min-h-28"
          id="cardDescription"
          name="cardDescription"
          defaultValue={product?.cardDescription || ""}
          placeholder="Short summary shown on product cards."
        />
        <p className="mt-2 text-sm text-slate-500">This controls the short text shown on the product card, separately from the main description.</p>
      </div>
      <div>
        <label className="label" htmlFor="specs">
          Additional specs
        </label>
        <input id="specs" name="specs" type="hidden" value={specsValue} readOnly />
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          {specRows.map((row, index) => (
            <div key={`spec-row-${index}`} className="grid gap-3 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)_auto]">
              <input
                className="field"
                type="text"
                value={row.label}
                placeholder="Label"
                onChange={(event) => updateSpecRow(index, "label", event.target.value)}
              />
              <input
                className="field"
                type="text"
                value={row.value}
                placeholder="Value"
                onChange={(event) => updateSpecRow(index, "value", event.target.value)}
              />
              <button
                className="button-secondary h-11 w-11 px-0"
                type="button"
                onClick={() => removeSpecRow(index)}
                aria-label={`Remove additional spec ${index + 1}`}
              >
                <Minus size={16} aria-hidden />
              </button>
            </div>
          ))}
          <div>
            <button className="button-secondary h-10 text-sm" type="button" onClick={addSpecRow}>
              <Plus size={16} aria-hidden />
              Add spec
            </button>
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-500">Each row becomes one `Additional specs` item on the product page.</p>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 font-semibold text-slate-700">
          <input name="isFeatured" type="checkbox" defaultChecked={product?.isFeatured ?? true} />
          Featured
        </label>
        <label className="flex items-center gap-2 font-semibold text-slate-700">
          <input name="isActive" type="checkbox" defaultChecked={product?.isActive ?? true} />
          Active
        </label>
      </div>
      <button className="button-primary w-fit" type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save product"}
      </button>
    </form>
  );
}

function formatSpecsForRows(specs: Prisma.JsonValue | null | undefined) {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return [{ label: "", value: "" }];
  }

  return Object.entries(specs as Record<string, string>)
    .map(([label, value]) => ({ label, value }))
    .concat([{ label: "", value: "" }]);
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required,
  min,
  minLength,
  step
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  minLength?: number;
  step?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input
        className="field"
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        min={min}
        minLength={minLength}
        step={step}
      />
    </div>
  );
}
