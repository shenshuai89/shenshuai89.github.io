import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * 内容集合直接指向 docs/ 下的 922 个 md 文件（原地接入，不搬文件）。
 * schema 走宽松校验：老文章的 frontmatter 字段参差，严格 schema 会炸整站构建。
 */
const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './docs' }),
  schema: z
    .object({
      title: z.string().optional(),
      date: z.union([z.string(), z.number(), z.date()]).optional(),
      permalink: z.string().optional(),
    })
    .passthrough(),
});

export const collections = { docs };
