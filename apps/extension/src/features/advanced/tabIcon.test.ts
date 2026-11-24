import { beforeEach, describe, expect, it, vi } from 'vitest'
let setTabIcon: (href: string | undefined) => void

// No DOM library in this repo: a tiny <head> stand-in covering what setTabIcon touches.
type Link = { id: string; rel: string; href: string; isConnected: boolean; remove: () => void }
let head: Link[] = []
const mkLink = (props: Partial<Link>): Link => {
  const l: Link = {
    id: '',
    rel: 'icon',
    href: '',
    isConnected: true,
    remove: () => {
      head = head.filter((x) => x !== l)
      l.isConnected = false
    },
    ...props,
  }
  return l
}

beforeEach(async () => {
  vi.resetModules()
  ;({ setTabIcon } = await import('./tabIcon'))
  head = [mkLink({ href: '/icon/32.png' })]
  vi.stubGlobal('document', {
    head: {
      querySelectorAll: () => head.filter((l) => l.rel.split(' ').includes('icon')),
      append: (l: Link) => {
        l.isConnected = true
        head.push(l)
      },
    },
    getElementById: (id: string) => head.find((l) => l.id === id) ?? null,
    createElement: () => mkLink({ isConnected: false }),
  })
})

describe('setTabIcon', () => {
  it('leaves exactly one icon link while a custom icon is shown', () => {
    setTabIcon('data:image/png;base64,AAAA')
    expect(head.map((l) => l.href)).toEqual(['data:image/png;base64,AAAA'])
    setTabIcon('data:image/png;base64,BBBB')
    expect(head.map((l) => l.href)).toEqual(['data:image/png;base64,BBBB'])
  })
  it('restores the page icon on default', () => {
    setTabIcon('data:image/png;base64,AAAA')
    setTabIcon(undefined)
    expect(head.map((l) => l.href)).toEqual(['/icon/32.png'])
  })
})
