import type { Payload } from 'payload'

import path from 'path'
import { fileURLToPath } from 'url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { initPayloadInt } from '../__helpers/shared/initPayloadInt.js'
import { postsSlug } from './collections/Posts/index.js'

let payload: Payload

const dirname = path.dirname(fileURLToPath(import.meta.url))

describe('sorting by createdAt', () => {
  beforeAll(async () => {
    ;({ payload } = await initPayloadInt(dirname))
  })

  afterAll(async () => {
    await payload.destroy()
  })

  it('should return every document once across pages when createdAt is shared', async () => {
    const createdAt = '2026-01-01T00:00:00.000Z'
    for (let i = 0; i < 100; i++) {
      await payload.create({
        collection: postsSlug,
        data: { createdAt, order: 1000, title: `Shared ${i}` },
      })
    }

    const found: string[] = []
    for (let page = 1; page <= 10; page++) {
      const { docs } = await payload.find({
        collection: postsSlug,
        limit: 10,
        page,
        sort: 'order',
        where: { order: { equals: 1000 } },
      })
      found.push(...docs.map((doc) => doc.title!))
    }

    expect(new Set(found).size).toBe(100)
  })

  it('should keep the sort direction when finding distinct createdAt values', async () => {
    const dates = ['2026-01-02', '2026-01-01', '2026-01-03'].map((day) => `${day}T00:00:00.000Z`)
    for (const createdAt of dates) {
      await payload.create({
        collection: postsSlug,
        data: { createdAt, order: 2000, title: createdAt },
      })
    }

    const { values } = await payload.findDistinct({
      collection: postsSlug,
      field: 'createdAt',
      sort: '-createdAt',
      where: { order: { equals: 2000 } },
    })

    expect(values.map((value) => new Date(value.createdAt).toISOString())).toEqual(
      [...dates].sort().reverse(),
    )
  })
})
