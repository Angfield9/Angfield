import "server-only";
import { cache } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export type Item = { id: string; title: string; description: string | null; image_url: string | null; link: string | null; sort_order: number; is_visible: boolean };
export type Section = { id: string; type: string; title: string | null; subtitle: string | null; content: string | null; image_url: string | null; sort_order: number; is_visible: boolean; items: Item[] | null };
export type Page = { id: string; title: string; slug: string; seo_title: string | null; seo_description: string | null; sections: Section[] | null };

/** Loads a published page with its sections. The homepage has an empty slug. */
export const getPage = cache(async (slug: string): Promise<Page | null> => {
  const db = await createClient();
  const { data } = await db.from("pages").select("*,sections(*,items(*))").eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
});

/** Search metadata from the CMS; anything left blank falls back to the site defaults. */
export async function pageMetadata(slug: string, fallbackTitle?: string): Promise<Metadata> {
  const page = await getPage(slug);
  const title = page?.seo_title || fallbackTitle || (slug ? page?.title : undefined);
  return { ...(title && { title }), ...(page?.seo_description && { description: page.seo_description }) };
}
