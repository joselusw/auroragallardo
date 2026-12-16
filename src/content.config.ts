import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      client: z.string(),
      category: z.string(),
      metric: z.string(),
      outcome: z.string(),
      services: z.array(z.string()).min(1),
      image: image().optional(),
      order: z.number().int(),
      draft: z.boolean().default(false),
      featured: z.boolean().default(true),
      website: z.url().optional(),
    }),
});

const capabilities = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/capabilities" }),
  schema: z.object({
    title: z.string(),
    order: z.number().int(),
  }),
});

const experience = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/experience" }),
  schema: z.object({
    title: z.string(),
    company: z.string(),
    period: z.string(),
    location: z.string().optional(),
    order: z.number().int(),
  }),
});

export const collections = { projects, capabilities, experience };
