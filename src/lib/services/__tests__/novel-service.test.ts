import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { prisma } from '@/lib/db/prisma'
import { createNovel, getNovelsByUser, getNovelById, updateNovel, deleteNovel } from '@/lib/services/novel-service'

describe('novel CRUD service', () => {
  let testUserId: string

  beforeEach(async () => {
    // Create test user
    const user = await prisma.user.create({
      data: {
        username: 'testuser_' + Date.now(),
        email: 'test_' + Date.now() + '@novelforge.test',
        password: 'hashed',
      },
    })
    testUserId = user.id
  })

  afterEach(async () => {
    // Cleanup
    await prisma.user.delete({ where: { id: testUserId } }).catch(() => {})
  })

  it('creates a novel with correct defaults', async () => {
    const novel = await createNovel(testUserId, {
      title: '剑破苍穹',
      genre: '玄幻',
    })

    expect(novel.id).toBeDefined()
    expect(novel.title).toBe('剑破苍穹')
    expect(novel.genre).toBe('玄幻')
    expect(novel.status).toBe('drafting')
    expect(novel.currentChapter).toBe(0)
    expect(novel.targetChapters).toBe(30)
    expect(novel.targetWords).toBe(3000)
    expect(novel.userId).toBe(testUserId)
  })

  it('lists novels by user', async () => {
    await createNovel(testUserId, { title: '小说A', genre: '玄幻' })
    await createNovel(testUserId, { title: '小说B', genre: '都市' })

    const novels = await getNovelsByUser(testUserId)

    expect(novels.length).toBeGreaterThanOrEqual(2)
    expect(novels.some(n => n.title === '小说A')).toBe(true)
    expect(novels.some(n => n.title === '小说B')).toBe(true)
  })

  it('gets a novel by id', async () => {
    const created = await createNovel(testUserId, { title: '测试书', genre: '科幻' })
    const found = await getNovelById(created.id, testUserId)

    expect(found).not.toBeNull()
    expect(found!.title).toBe('测试书')
  })

  it('returns null for novel owned by different user', async () => {
    const other = await prisma.user.create({
      data: {
        username: 'other_' + Date.now(),
        email: 'other_' + Date.now() + '@novelforge.test',
        password: 'hashed',
      },
    })
    const created = await createNovel(testUserId, { title: '我的书', genre: '玄幻' })
    const found = await getNovelById(created.id, other.id)

    expect(found).toBeNull()

    await prisma.user.delete({ where: { id: other.id } }).catch(() => {})
  })

  it('updates novel fields', async () => {
    const created = await createNovel(testUserId, { title: '旧标题', genre: '玄幻' })
    const updated = await updateNovel(created.id, testUserId, {
      title: '新标题',
      status: 'writing',
      currentChapter: 5,
    })

    expect(updated.title).toBe('新标题')
    expect(updated.status).toBe('writing')
    expect(updated.currentChapter).toBe(5)
  })

  it('deletes a novel', async () => {
    const created = await createNovel(testUserId, { title: '待删除', genre: '玄幻' })
    await deleteNovel(created.id, testUserId)

    const found = await getNovelById(created.id, testUserId)
    expect(found).toBeNull()
  })

  it('does not create novel with empty title', async () => {
    await expect(
      createNovel(testUserId, { title: '', genre: '玄幻' })
    ).rejects.toThrow()
  })
})
