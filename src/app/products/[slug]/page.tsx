import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Battery, Ruler, Scale, ShieldCheck, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ComparisonTableCarousel } from "@/components/comparison-table-carousel";
import { CompareProductPicker } from "@/components/compare-product-picker";
import { InquiryForm } from "@/components/inquiry-form";
import { formatCurrency } from "@/lib/format";
import { getActiveProducts, getProductBySlug } from "@/lib/products";
import { richTextToPlainText, sanitizeRichTextHtml } from "@/lib/rich-text";

type ProductDetailProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ compare?: string | string[] }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: ProductDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  return {
    title: `${product.name} Price and Specs`,
    description: richTextToPlainText(product.description),
    openGraph: {
      title: `${product.name} | AI Energy`,
      description: richTextToPlainText(product.description),
      images: product.imageUrl ? [{ url: product.imageUrl }] : undefined
    }
  };
}

export default async function ProductDetailPage({ params, searchParams }: ProductDetailProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [product, products] = await Promise.all([getProductBySlug(slug), getActiveProducts()]);

  if (!product || !product.isActive) notFound();

  const compareSlugs = (Array.isArray(query.compare) ? query.compare : query.compare ? [query.compare] : []).filter(
    (value, index, values) => value !== slug && values.indexOf(value) === index
  );
  const compareProducts = compareSlugs
    .map((compareSlug) => products.find((item) => item.slug === compareSlug && item.isActive))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const specs =
    product.specs && typeof product.specs === "object" && !Array.isArray(product.specs)
      ? Object.entries(product.specs as Record<string, string>)
      : [];
  const specCards: { label: string; value: string; Icon: LucideIcon }[] = [
    { label: "Capacity", value: product.capacity, Icon: Battery },
    { label: "Model", value: product.usableCapacity || "Confirm on inquiry", Icon: Battery },
    { label: "Chemistry", value: product.batteryChemistry || "Confirm on inquiry", Icon: Zap },
    { label: "Warranty", value: product.warrantyYears ? `${product.warrantyYears} years` : "Confirm on inquiry", Icon: ShieldCheck },
    { label: "Dimensions", value: product.dimensions || "Confirm on inquiry", Icon: Ruler },
    { label: "Weight", value: product.weight || "Confirm on inquiry", Icon: Scale }
  ];
  const productOptions = products.map((item) => ({
    id: item.id,
    name: item.name
  }));
  const compareOptions = products
    .filter((item) => item.slug !== slug)
    .map((item) => ({
      slug: item.slug,
      name: item.name,
      brand: item.brand,
      isSelected: compareProducts.some((compareProduct) => compareProduct.slug === item.slug)
    }));
  const buildComparisonRows = (item: {
    price: typeof product.price;
    capacity: string;
    usableCapacity: string | null;
    batteryChemistry: string | null;
    warrantyYears: number | null;
    dimensions: string | null;
    weight: string | null;
  }) => [
    { label: "Price", value: formatCurrency(item.price.toString()) },
    { label: "Capacity", value: item.capacity },
    { label: "Model", value: item.usableCapacity || "Confirm on inquiry" },
    { label: "Chemistry", value: item.batteryChemistry || "Confirm on inquiry" },
    { label: "Warranty", value: item.warrantyYears ? `${item.warrantyYears} years` : "Confirm on inquiry" },
    { label: "Dimensions", value: item.dimensions || "Confirm on inquiry" },
    { label: "Weight", value: item.weight || "Confirm on inquiry" }
  ];
  const currentComparisonProduct = {
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    rows: buildComparisonRows(product)
  };
  const comparisonProducts = compareProducts.map((item) => ({
    slug: item.slug,
    name: item.name,
    brand: item.brand,
    rows: buildComparisonRows(item)
  }));
  const descriptionHtml = sanitizeRichTextHtml(product.description);

  return (
    <>
      <section className="bg-white py-12">
        <div className="container-shell grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,0.98fr)]">
          <div>
            <div className="mx-auto max-w-[500px] rounded-[24px] bg-slate-50 p-4 shadow-soft ring-1 ring-slate-200/80 lg:max-w-[520px]">
              {product.imageUrl ? (
                <div className="relative mx-auto aspect-square overflow-hidden rounded-[20px] bg-[#eef5f6]">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    priority
                    unoptimized
                    className="object-contain object-center"
                    sizes="(min-width: 1024px) 52vw, 100vw"
                  />
                </div>
              ) : (
                <div className="flex aspect-square items-center justify-center rounded-[20px] bg-[#eef5f6] text-energy-green">
                  <Battery size={88} aria-hidden />
                </div>
              )}
            </div>
          </div>
          <div className="self-center">
            <p className="font-bold uppercase tracking-[0.16em] text-energy-green">{product.brand}</p>
            <h1 className="mt-2 text-4xl font-black leading-tight text-ink md:text-5xl">{product.name}</h1>
            <div className="mt-7 rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Indicative price from</div>
              <div className="mt-1 text-4xl font-black text-ink">{formatCurrency(product.price.toString())}</div>
              <p className="mt-2 text-sm text-slate-600">
                Final pricing can vary by site requirements, installation scope, switchboard work, and backup settings.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/contact?product=${product.id}`} className="button-primary">
                <Zap size={18} aria-hidden />
                Make inquiry
              </Link>
              <CompareProductPicker currentSlug={slug} options={compareOptions} />
            </div>
          </div>
        </div>
      </section>

      {comparisonProducts.length ? (
        <ComparisonTableCarousel
          currentProduct={currentComparisonProduct}
          compareProducts={comparisonProducts}
          clearHref={`/products/${slug}`}
        />
      ) : null}

      <section className="section-pad bg-mist-blue">
        <div className="container-shell grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-lg font-bold uppercase tracking-[0.18em] text-energy-green md:text-xl">Specifications</p>
            <h2 className="mt-2 text-3xl font-black text-ink">Battery details</h2>
            <div className="rich-text-content mt-4 text-slate-600" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {specCards.map(({ label, value, Icon }) => (
              <div key={label} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <Icon className="mb-3 text-energy-green" size={24} aria-hidden />
                <div className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">{label}</div>
                <div className="mt-1 text-lg font-black text-ink">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {specs.length ? (
        <section className="bg-white py-12">
          <div className="container-shell">
            <h2 className="mb-5 text-2xl font-black text-ink">Additional specs</h2>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              {specs.map(([key, value]) => (
                <div key={key} className="grid gap-2 border-b border-slate-200 bg-white p-4 last:border-b-0 md:grid-cols-[240px_1fr]">
                  <div className="font-bold text-slate-600">{key}</div>
                  <div className="text-slate-800">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section-pad bg-white">
        <div className="container-shell max-w-3xl">
          <InquiryForm products={productOptions} selectedProductId={product.id} />
        </div>
      </section>
    </>
  );
}
