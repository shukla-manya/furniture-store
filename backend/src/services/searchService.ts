import { Client } from "@elastic/elasticsearch";
import { env } from "../config/env.js";

const INDEX = "products";

let client: Client | null = null;

export function isElasticsearchConfigured(): boolean {
  return Boolean(env.elasticsearchNode);
}

function getClient(): Client {
  if (!client) {
    if (!env.elasticsearchNode) throw new Error("Elasticsearch not configured");
    client = new Client({ node: env.elasticsearchNode });
  }
  return client;
}

export async function ensureProductsIndex(): Promise<void> {
  const c = getClient();
  const exists = await c.indices.exists({ index: INDEX });
  if (exists) return;
  await c.indices.create({
    index: INDEX,
    body: {
      mappings: {
        properties: {
          productId: { type: "keyword" },
          name: { type: "text", fields: { keyword: { type: "keyword" } } },
          description: { type: "text" },
          category: { type: "keyword" },
          slug: { type: "keyword" },
          price: { type: "float" },
          rating: { type: "float" },
          ratingCount: { type: "integer" },
          images: { type: "keyword", index: false },
          stock: { type: "integer" },
          createdAt: { type: "date" },
        },
      },
    },
  });
}

export async function indexProduct(doc: {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  category: string;
  price: number;
  rating: number;
  ratingCount: number;
  images: string[];
  stock: number;
  createdAt: Date;
}): Promise<void> {
  if (!env.elasticsearchNode) return;
  try {
    await ensureProductsIndex();
    const c = getClient();
    await c.index({
      index: INDEX,
      id: doc._id,
      document: {
        productId: doc._id,
        name: doc.name,
        slug: doc.slug,
        description: doc.description ?? "",
        category: doc.category,
        price: doc.price,
        rating: doc.rating,
        ratingCount: doc.ratingCount,
        images: doc.images ?? [],
        stock: doc.stock,
        createdAt: doc.createdAt,
      },
    });
  } catch {
  }
}

export async function removeProductFromIndex(productId: string): Promise<void> {
  if (!env.elasticsearchNode) return;
  try {
    const c = getClient();
    await c.delete({ index: INDEX, id: productId, ignore: [404] } as Parameters<typeof c.delete>[0]);
  } catch {
  }
}

export type SearchHit = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  category: string;
  price: number;
  rating: number;
  ratingCount: number;
  images: string[];
  stock: number;
};

export async function searchProducts(query: string, limit: number): Promise<SearchHit[]> {
  if (!env.elasticsearchNode || !query.trim()) return [];
  try {
    await ensureProductsIndex();
    const c = getClient();
    const res = await c.search({
      index: INDEX,
      body: {
        size: limit,
        query: {
          multi_match: {
            query: query.trim(),
            fields: ["name^2", "description", "category"],
            fuzziness: "AUTO",
          },
        },
      },
    });
    const hits = (res.hits?.hits ?? []) as Array<{ _source?: SearchHit & { productId?: string }; _id?: string }>;
    return hits.map((h) => {
      const s = h._source;
      const id = s?.productId ?? (h as { _id?: string })._id;
      return s ? { ...s, _id: id ?? "" } : null;
    }).filter(Boolean) as SearchHit[];
  } catch {
    return [];
  }
}

export async function autocompleteProducts(prefix: string, limit: number): Promise<{ text: string; slug: string; category: string }[]> {
  if (!env.elasticsearchNode || !prefix.trim()) return [];
  try {
    await ensureProductsIndex();
    const c = getClient();
    const res = await c.search({
      index: INDEX,
      body: {
        size: limit,
        _source: ["name", "slug", "category"],
        query: {
          bool: {
            should: [
              { prefix: { "name.keyword": { value: prefix.trim(), case_insensitive: true } } },
              { prefix: { category: { value: prefix.trim(), case_insensitive: true } } },
              { match_phrase_prefix: { name: { query: prefix.trim(), max_expansions: 50 } } },
            ],
          },
        },
      },
    });
    const hits = (res.hits?.hits ?? []) as Array<{ _source?: { name?: string; slug?: string; category?: string } }>;
    return hits.map((h) => ({
      text: h._source?.name ?? "",
      slug: h._source?.slug ?? "",
      category: h._source?.category ?? "",
    })).filter((x) => x.text);
  } catch {
    return [];
  }
}
