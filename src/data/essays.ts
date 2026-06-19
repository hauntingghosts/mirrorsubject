export type EssayMeta = {
  slug: string
  title: string
  author: string
  sections: {
    id: string
    label: string
  }[]
  asset: string
  spineWidth: number
}

export const ESSAYS: EssayMeta[] = [
  {
    slug: 'cave-agency-problem',
    title: 'The Cave as an Agency Problem',
    author: 'Jason Wharton',
    sections: [
      { id: 'opening', label: 'I' },
      { id: 'section-2', label: 'II' },
      { id: 'section-3', label: 'III' },
      { id: 'section-4', label: 'IV' },
    ],
    asset: '/models/cave-agency-problem/book.glb',
    spineWidth: 40,
  },
  {
    slug: 'my-way',
    title: 'My Way',
    author: 'Jason Wharton',
    sections: [
      { id: 'opening', label: 'I' },
      { id: 'section-2', label: 'II' },
    ],
    asset: '/models/my-way/book.glb',
    spineWidth: 28,
  },
  {
    slug: 'words-not-binding',
    title: "Why Words Don't Feel Binding Anymore",
    author: 'Jason Wharton',
    sections: [
      { id: 'opening', label: 'I' },
      { id: 'section-2', label: 'II' },
    ],
    asset: '/models/words-not-binding/book.glb',
    spineWidth: 28,
  },
]
