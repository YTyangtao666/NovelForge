import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '@/lib/auth/password'

describe('password utilities', () => {
  it('hashes a password and returns a different string', async () => {
    const hash = await hashPassword('mypassword123')
    expect(hash).not.toBe('mypassword123')
    expect(hash.length).toBeGreaterThan(20)
  })

  it('verifies correct password', async () => {
    const hash = await hashPassword('test123')
    const valid = await verifyPassword('test123', hash)
    expect(valid).toBe(true)
  })

  it('rejects wrong password', async () => {
    const hash = await hashPassword('correct')
    const valid = await verifyPassword('wrong', hash)
    expect(valid).toBe(false)
  })
})
