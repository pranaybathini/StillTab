import { beforeEach, describe, expect, it, vi } from 'vitest'
import type * as Storage from './storage'
import type * as ActiveProfile from './activeProfile'

/** A stand-in for localStorage, so the storage module takes its plain web path. */
const fakeStorage = () => {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size
    },
    keys: () => [...m.keys()],
  }
}

let ls: ReturnType<typeof fakeStorage>
let customBackground: typeof Storage.customBackground
let customCredit: typeof Storage.customCredit
let followProfile: typeof Storage.followProfile
let setActiveProfileId: typeof ActiveProfile.setActiveProfileId

beforeEach(async () => {
  vi.resetModules()
  ls = fakeStorage()
  vi.stubGlobal('window', { localStorage: ls })
  ;({ customBackground, customCredit, followProfile } = await import('./storage'))
  ;({ setActiveProfileId } = await import('./activeProfile'))
})

const credit = (n: string) => ({ text: `Photo: ${n}`, url: `https://example.com/${n}` })

describe('each profile keeps its own custom photo', () => {
  it('changing the photo in one profile leaves the other profile alone', async () => {
    setActiveProfileId('main')
    await customBackground.set('data:image/jpeg;base64,MAIN', credit('main'))

    followProfile('study')
    await customBackground.load()
    expect(customBackground.get()).toBeNull()
    await customBackground.set('data:image/jpeg;base64,STUDY', credit('study'))

    followProfile('main')
    await customBackground.load()
    expect(customBackground.get()).toBe('data:image/jpeg;base64,MAIN')
    expect(customCredit.get()?.text).toBe('Photo: main')

    followProfile('study')
    await customBackground.load()
    expect(customBackground.get()).toBe('data:image/jpeg;base64,STUDY')
    expect(customCredit.get()?.text).toBe('Photo: study')
  })

  it('a duplicated profile starts with a copy it can then change on its own', async () => {
    setActiveProfileId('main')
    await customBackground.set('data:image/jpeg;base64,MAIN', credit('main'))
    await customBackground.copy('main', 'copy')

    followProfile('copy')
    await customBackground.load()
    expect(customBackground.get()).toBe('data:image/jpeg;base64,MAIN')
    await customBackground.set('data:image/jpeg;base64,NEW')

    followProfile('main')
    await customBackground.load()
    expect(customBackground.get()).toBe('data:image/jpeg;base64,MAIN')
  })

  it('deleting a profile removes its photo and credit only', async () => {
    setActiveProfileId('main')
    await customBackground.set('data:image/jpeg;base64,MAIN', credit('main'))
    followProfile('study')
    await customBackground.load()
    await customBackground.set('data:image/jpeg;base64,STUDY', credit('study'))
    followProfile('main')
    await customBackground.load()

    await customBackground.removeFor('study')
    expect(ls.keys().some((k) => k.endsWith(':study'))).toBe(false)
    expect(customBackground.get()).toBe('data:image/jpeg;base64,MAIN')
  })

  it('a full reset removes every profile’s photo and credit', async () => {
    setActiveProfileId('main')
    await customBackground.set('data:image/jpeg;base64,MAIN', credit('main'))
    followProfile('study')
    await customBackground.load()
    await customBackground.set('data:image/jpeg;base64,STUDY', credit('study'))

    await customBackground.clearAll()
    expect(customBackground.get()).toBeNull()
    expect(ls.keys().filter((k) => k.startsWith('stilltab:custom-'))).toEqual([])
  })
})

describe('people who already had one shared photo', () => {
  it('every existing profile gets its own copy, then the shared one is removed', async () => {
    ls.setItem('stilltab:custom-background', 'data:image/jpeg;base64,OLD')
    ls.setItem('stilltab:custom-credit', JSON.stringify(credit('old')))

    await customBackground.migrateLegacy(['main', 'study'])

    expect(ls.getItem('stilltab:custom-background')).toBeNull()
    expect(ls.getItem('stilltab:custom-credit')).toBeNull()
    for (const id of ['main', 'study']) {
      setActiveProfileId(id)
      await customBackground.load()
      expect(customBackground.get()).toBe('data:image/jpeg;base64,OLD')
      expect(customCredit.get()?.text).toBe('Photo: old')
    }
  })

  it('never overwrites a photo a profile already chose, and does nothing when there is no old photo', async () => {
    setActiveProfileId('study')
    await customBackground.set('data:image/jpeg;base64,STUDY')
    ls.setItem('stilltab:custom-background', 'data:image/jpeg;base64,OLD')
    await customBackground.migrateLegacy(['main', 'study'])
    await customBackground.load()
    expect(customBackground.get()).toBe('data:image/jpeg;base64,STUDY')

    const before = ls.keys().sort()
    await customBackground.migrateLegacy(['main', 'study'])
    expect(ls.keys().sort()).toEqual(before)
  })
})
