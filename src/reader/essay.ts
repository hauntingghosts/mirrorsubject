export type MarginPhotoAnnotation = {
  triggerText: string
  src: string
  alt: string
  width: number
  aspectRatio: number
  side: 'left' | 'right'
}

export const MARGIN_PHOTOS: MarginPhotoAnnotation[] = [
  {
    triggerText: 'Actually, when I was a kid',
    src: '/images/Albert_Stokes.webp',
    alt: 'childhood photo',
    width: 180,
    aspectRatio: 1.25,
    side: 'right',
  },
]

export type EssaySegment =
  | { kind: 'title'; text: string }
  | { kind: 'subtitle'; text: string }
  | { kind: 'byline'; text: string }
  | { kind: 'paragraph'; text: string; muted: boolean }
  | { kind: 'section-break' }
  | { kind: 'image'; url?: string; alt?: string; caption: string; captionParts?: string[]; aspectRatio?: number }

export type Section = {
  id: string
  label: string
  heading: string
  segments: EssaySegment[]
}

export const ESSAY_SECTIONS: Section[] = [
  {
    id: 'opening',
    label: 'I',
    heading: 'The Allegory',
    segments: [
      { kind: 'title', text: 'The Cave as an Agency Problem' },
      { kind: 'subtitle', text: 'Draft v0.2' },
      { kind: 'byline', text: 'Jason Wharton' },
      { kind: 'paragraph', muted: false, text: 'Plato’s cave begins with a brutal image. Imagine people chained together in a cave their entire life, fixed in place so they can’t turn their heads. All they can do is stare at the wall.' },
      { kind: 'paragraph', muted: false, text: 'And behind them there’s a fire. And between them and the fire, there are people moving objects so that the shadows fall across the wall in front of them. Because the prisoners can’t look back, the shadows become reality. I don’t mean a distortion of reality, but reality itself. It’s all they know.' },
      { kind: 'paragraph', muted: false, text: 'The standard reading treats this as an education problem, as in: they don’t know any better. So, they mistake the shadows for reality, grow attached to them, and liberation only comes through the painful abandonment of the beliefs they once took for granted. I guess, in essence, even when faced with new information, they refuse to accept that the shadows are indeed shadows. This sounds painfully familiar.' },
      { kind: 'paragraph', muted: false, text: 'In Plato’s telling, the process isn’t gentle. A prisoner is released, dragged upward, and forced to look at what is more real than the wall. It is unbearable and the light hurts. The old world seems truer than the new one and the shadows still feel more believable than the objects casting them. But eventually the prisoner adjusts and begins to see more clearly. In its simplest form, the moral of the story is that freedom comes from seeing things for what they actually are. Plato takes this further.' },
      { kind: 'paragraph', muted: false, text: 'The person who gets out is not supposed to remain above ground in private enlightenment. In The Republic, Socrates says the best minds must be compelled to ascend toward the good, and then, once they’ve seen enough, “they must be made to descend again among the prisoners in the den.” This is where the allegory stops being only a story about awakening and becomes, in part, a theory of rule. The enlightened are not simply meant to leave the cave. They are supposed to return and govern the people still inside of it. And Plato is explicit about why.' },
      { kind: 'paragraph', muted: false, text: 'The point is to not make one class of people happy above the rest. Those who have seen more are to be used, in his words, as “instruments in binding up the State.” The ideal rulers are not supposed to hunger for power. In fact, their reluctance is part of what qualifies them. The best state, for Plato, is one in which those who rule do so as a duty rather than as a personal ambition.' },
      { kind: 'paragraph', muted: false, text: 'The argument starts to sound like growing up in the cave becomes part of what qualifies you to govern it. And that sounds like saying if you grew up in the projects, that qualifies you to run NYCHA.' },
      { kind: 'paragraph', muted: false, text: 'I clock this as equal parts absurd and endearing; while it is at this point that the allegory is still considered admirable. As in, the rulers are reluctant, and they’ve seen something greater. And they should come back; not to exploit the prisoners, but to govern justly in light of what they have learned.' },
      { kind: 'paragraph', muted: false, text: 'Now, If someone from the family in Good Times grew up to come back and run the projects, it would make for a great episode. But you would also know where the episode was headed before it was over. Not toward the revelation that the right person’s finally shown up to free us all, but instead toward the more colloquial lesson that says the person was never the problem. And that’d be the moral of the story in a way that only a sitcom could tell it.' },
    ],
  },
  {
    id: 'section-2',
    label: 'II',
    heading: 'The Stack',
    segments: [
      { kind: 'paragraph', muted: false, text: 'I recently watched an episode of DOAC where Professor Jiang was talking about Iran and the U.S., but the conversation quickly widened into something larger about empire, decline, legitimacy, and whether the stories holding a system together still feel believable to the people inside of them. The host reflects on how much of ordinary life depends on accepted stories stacked on top of one another — stories that make money, government, religion, and social order feel valid enough to live inside of. He even says that what keeps him from “running out on the street without [his] clothes on” is a set of stories he has accepted that now hold his reality in place.' },
      { kind: 'paragraph', muted: false, text: 'From there he asks the underlying question outright: am I okay with this reality, and what is stopping us from creating our own reality that benefits everyone? Jiang answers by saying that what we are watching is not just conflict between states, but instead a struggle over the fundamental nature of reality itself. Jiang then reaches for Plato’s cave as a way of describing how a social order gets built, stabilized, and internalized.' },
      { kind: 'paragraph', muted: false, text: 'Jiang described the cave-dwellers as creating whole forms of life around the shadows: they give them names, build religion around them, make poetry about them, teach them to children, and eventually fall in love with them. They do not merely believe a false reality, they organize themselves inside of it.' },
      { kind: 'paragraph', muted: false, text: 'Then Jiang extends this into the aforementioned stack.' },
      { kind: 'paragraph', muted: false, text: 'At its base is force: the empire, the military-industrial complex, the mechanisms that place people into reality-chains. Above that sit the financiers and monetary architects, the layer that creates the game itself — the monetary and economic conditions everyone lives inside of. Then comes the global economy, followed by the institutions that present themselves as neutral managers of that reality. Above that sits media, culture, and schools, which teach people how to read the shadows and treat them as legitimate. And finally at the top, the whole thing becomes internalized as norms, values, habits, customs, and law. Again this is where the cave transitions from metaphor of private error to a description of installed reality, which is where we get back to Good Times.' },
      {
        kind: 'image',
        url: '/images/upres_16x9_no_starz.jpg',
        alt: "John Amos, Esther Rolle, BernNadette Stanis, and Jimmie ‘JJ’ Walker in Good Times (1974)",
        caption: 'dyno-mite',
        captionParts: ['dy', 'no', 'mite'],
        aspectRatio: 2160 / 3840,
      },
      { kind: 'paragraph', muted: false, text: 'The issue is not that no one decent enough ever returned to run the place. That move places the moral burden, as we often do, onto leaders; and by default it crowns them as though they stand outside the cave. I don’t think anyone stands outside the cave. The issue is that people do not only live inside the structure; they become professionally and ontologically legible to themselves within it. They become articulate, devotional, and invested in them beyond material gain. They fall in love with things that don’t have to be true, but in some sense are not untrue. This feels rational inside of any mediated life. As in these people aren’t duped but instead they build culture, attachment, meaning, and role identity inside of realities that pose as complete while being inherently partial without fault.' },
      { kind: 'paragraph', muted: false, text: 'Actually, when I was a kid, I had a friend who came from this wealthy family and they invited me over to their big fancy house for dinner.' },
      { kind: 'paragraph', muted: false, text: 'I whispered, why does your dad drive a Volvo? And he repeated my secret to the table. And i received his fathers response with embarrassment: “If I needed to show my wealth to others, then who is it for?”' },
      { kind: 'paragraph', muted: false, text: 'After my face returned to brown from red, I realized that my relationship to prosperity itself may not have been for my self at all, but instead for the management of my self in the eyes of others. I found myself being dragged by my own shackles out of one of my many caves. Plato was right, it hurt like shit.' },
      { kind: 'paragraph', muted: false, text: 'Now, imagine deciding that because I had one painful revelation about a Volvo station wagon, I was suddenly qualified to shepherd Black kids through the perils of white wealth and under-seasoned dinner. That is funny while not being far from the problem. And while being really funny, this essay is not really about race or socio-economics. I think they’re symptoms of my larger point.' },
      { kind: 'paragraph', muted: false, text: 'And that point says that to become the puppeteer of who gets to become aware of what is more-real is, in some sense, to create cave-dwellers in your wake. My problem was not that I wanted more for myself. It was that the basis for wanting more was already routed through the gaze of others. My desire for dignity is not a problem, but the outsourcing of what counts as dignified smells like reasonable self-harm. And if you know, you don’t; and if you don’t, God bless you. Welcome to the cave-condition.' },
      { kind: 'paragraph', muted: false, text: 'So before I replicate the problem, I would say that this feels less like a crisis of education and more like a crisis of agency.' },
    ],
  },
  {
    id: 'section-3',
    label: 'III',
    heading: 'Authorship',
    segments: [
      { kind: 'paragraph', muted: false, text: 'So what if the cave problem is not primarily ignorance, but instead the idea that people do not author the conditions under which reality becomes believable to them?' },
      { kind: 'paragraph', muted: false, text: 'What if the deepest issue isn’t mistaken belief, but the unequal distribution of authorship over reality?' },
      { kind: 'paragraph', muted: false, text: 'In that frame, the standard solution becomes unsteady. Escape is no longer innocent if it only produces a new authority over those still inside. Whoever controls access to “the real” can recreate the cave in another form. That means the problem may not simply be false consciousness. It may be epistemic dependency or compromised agency under conditions of mediation.' },
      { kind: 'paragraph', muted: false, text: 'Jiang describes this as a hierarchy of force, finance, institutions, media, education, and internalized norms, but I found myself asking whether even the supposed puppeteers are also cave-dwellers like me. Is the stack made for capture because it’s the easier solve for prosperity when existence is finite?' },
      { kind: 'paragraph', muted: false, text: 'Is it fair to say that even the deepest level of the stack—the level that appears to function as the puppeteers—is itself governed by something else? Be that fear, scarcity, extraction, survival-logic and the desire to secure agency by taking it from the next rung?' },
      { kind: 'paragraph', muted: false, text: 'If so, then the puppeteers are not outside the cave. Their puppetry is a frightened adaptation inside of it, even when the upper layers are harder to personify. There is always another illusion behind the illusion behind the illusion. This feels like clarity-over-time in the simplest sense. And at that point, it can’t be “leave the cave once and for all.” The point becomes: how do you preserve agency under conditions where mediation is unavoidable? How do you stop solving your own lack of agency by taking it from someone else? The stack has an allergy to the medicine it’s asking for.' },
      { kind: 'paragraph', muted: false, text: 'When one layer feels like it doesn’t have it, it takes it away from the next rung, and so on and so forth. That makes the cave problem feel very close to the life problem. The cave problem is the existence problem, which is a suffering problem, which is a willingness problem, which is an agency or mechanism-for-acceptance problem.' },
      { kind: 'paragraph', muted: false, text: 'What this asks for is willingness: a willingness to see, to choose, to bear uncertainty, to speak without total permission, and not to hand authorship upward or downward. If the cave is reproduced at the level of internalized norms, habits, and what becomes sayable, then the top layer is non-trivial. It becomes one of the ways the entire stack enforces itself. And if that top layer shifts, then the stack itself is not fixed in place. Its reproduction can be interrupted.' },
    ],
  },
  {
    id: 'section-4',
    label: 'IV',
    heading: 'Truth-as-Liberation',
    segments: [
      { kind: 'paragraph', muted: false, text: 'Plato’s solution only really works if truth can function as a stable outside. The ascent has force because it assumes that one can move from shadow to reality, from illusion to truth, from lower appearances to higher being. But the more I sit with the allegory and the way it’s invoked now, the more suspicious I become of what I call, sarcastically, “truth-as-liberation.” That posture is not rare. In some sense it is one of the dominant modern styles of legitimacy.' },
      { kind: 'paragraph', muted: false, text: 'What I mean by that phrase is not truth as an actual remedy, but truth as a posture: stepping into an awakened stance. The person who has seen through the illusion, exited the matrix, understood the system, and now stands on the other side of mediation explaining reality to everyone else.' },
      { kind: 'paragraph', muted: false, text: 'The issue is that this solution depends on treating truth as singular, fixed, and sufficiently objective to justify a hierarchy of vision. If truth is one, and if someone has it more than others, then it becomes possible to imagine enlightened rule, enlightened correction, and enlightened imposition. And in that regard, enlightened becomes a way of making imposition feel permissible. That is exactly the fantasy my critique is trying to resist. The cave/agency distinction I am making with Plato is only visible because I am already rejecting the idea that truth can sit so cleanly outside of construction.' },
      { kind: 'paragraph', muted: false, text: 'If truth were simply fixed and final in the way the allegory wants, then the ascent might actually justify the return of the ruler. But if reality is always encountered through mediation, relation, language, institutions, and position, then the person claiming liberatory truth is not outside the cave. They are standing in their own cave, speaking as though it were daylight.' },
      { kind: 'paragraph', muted: false, text: 'Even this critique requires a vantage, which is part of the point. The problem is not having a standpoint. It is what gets authorized in the name of it.' },
      { kind: 'paragraph', muted: false, text: '“Truth-as-liberation” is the soapbox you stand on to announce freedom while recreating dependency. This is a purified puppeteer who says: I have the truth, therefore I can diagnose your shadows, author your reality conditions, and offer you freedom. The cave returns with better branding.' },
      { kind: 'paragraph', muted: false, text: 'What makes this more pressing now is the information age enhanced by AI. It no longer feels easy to believe in truth as a stable sovereign object waiting intact on the other side of appearances. The conditions of mediation have multiplied too visibly. frames proliferate. models speak fluently. institutions contradict one another and narratives compete. plausible realities stack up faster than they can be metabolized.' },
      { kind: 'paragraph', muted: false, text: 'In that environment, truth begins to look less like an ivory tower and more like a substrate marred by termites. That does not mean that the truth is nothing. The truth is everything with the capacity to become nothing.' },

      { kind: 'paragraph', muted: false, text: 'If there is any useful residue left here, it may be that: liberation cannot simply mean being told the truth by someone higher up the ladder. True liberation would have to preserve agency under conditions where truth itself is partial, layered, mediated, and contested. It would have to resist the urge to let any one frame become sovereign, even if that frame calls itself awakening.' },
      { kind: 'paragraph', muted: false, text: 'That, finally, is why the cave now feels less like an education problem and more like an agency problem. The deepest issue is not only that people mistake shadows for reality. It is that reality conditions are authored for them, internalized by them, and then reproduced downward.' },
      { kind: 'paragraph', muted: false, text: 'Any serious solution would have to preserve or restore agency at the level where people live, speak, comply, and choose.' },
    ],
  },
]
