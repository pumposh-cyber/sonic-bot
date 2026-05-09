import * as fs from 'fs'
import * as path from 'path'
import * as crypto from 'crypto'
import { embed } from '@/lib/embeddings'
import type { SeedArticle, DocChunk, VectorStoreData } from '@/lib/types'

const CHUNK_CHAR_LIMIT = 1600 // ≈400 tokens

export function chunkArticle(article: SeedArticle): Omit<DocChunk, 'embedding'>[] {
  const paragraphs = article.content.split('\n\n').filter(p => p.trim().length > 0)
  const chunks: Omit<DocChunk, 'embedding'>[] = []
  let current = ''

  for (const para of paragraphs) {
    if ((current + para).length > CHUNK_CHAR_LIMIT && current.length > 0) {
      chunks.push(makeChunk(article, current.trim(), chunks.length))
      current = para
    } else {
      current = current ? `${current}\n\n${para}` : para
    }
  }
  if (current.trim()) {
    chunks.push(makeChunk(article, current.trim(), chunks.length))
  }
  return chunks
}

function makeChunk(
  article: SeedArticle,
  text: string,
  index: number
): Omit<DocChunk, 'embedding'> {
  const id = crypto
    .createHash('sha256')
    .update(`${article.url}-${index}`)
    .digest('hex')
    .slice(0, 12)
  return { id, text, sourceUrl: article.url, title: article.title, product: article.product }
}

export function buildChunks(articles: SeedArticle[]): Omit<DocChunk, 'embedding'>[] {
  return articles.flatMap(a => chunkArticle(a))
}

async function main() {
  const articlesPath = path.join(process.cwd(), 'data', 'seed-articles.json')
  const articles: SeedArticle[] = JSON.parse(fs.readFileSync(articlesPath, 'utf-8'))

  console.log(`Loaded ${articles.length} articles`)
  const rawChunks = buildChunks(articles)
  console.log(`Created ${rawChunks.length} chunks — embedding...`)

  const chunks: DocChunk[] = []
  for (let i = 0; i < rawChunks.length; i++) {
    process.stdout.write(`\r  Embedding chunk ${i + 1}/${rawChunks.length}`)
    const embedding = await embed(rawChunks[i].text)
    chunks.push({ ...rawChunks[i], embedding })
  }

  const output: VectorStoreData = { chunks }
  const outPath = path.join(process.cwd(), 'data', 'vector-store.json')
  fs.writeFileSync(outPath, JSON.stringify(output))
  console.log(`\nWrote ${chunks.length} embedded chunks to ${outPath}`)
}

if (require.main === module) {
  main().catch(err => { console.error(err); process.exit(1) })
}
