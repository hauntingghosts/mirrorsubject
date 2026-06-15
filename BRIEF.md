# BRIEF.md

## Project: read.jasonwharton.co

### Mirror Subject — Essay Reader, Build Session One

---

## What we are building

A standalone web reading experience for **Mirror Subject**, a digital zine by Jason Wharton. This is not a blog, a newsletter, or a portfolio page. It is a high-design editorial environment where typography is a material, not a container.

This site will live at `read.jasonwharton.co`, deployed to Vercel, and linked from:

- `jasonwharton.co` (Readymag professional site)
- `mirrorsubject.substack.com` (Substack publication)

Substack handles distribution and subscribers. This site handles the reading experience.

---

## Technical foundation

**Core library:** [`@chenglou/pretext`](https://github.com/chenglou/pretext)

- Fast, accurate JS/TS text measurement and layout
- Renders to Canvas, SVG, or DOM without triggering layout reflow
- Supports obstacle-aware text routing, Knuth-Plass justification, multi-column flow
- Requires: `Intl.Segmenter` and Canvas 2D — both standard in modern browsers

**Reference demos to study before building:**

- `chenglou.me/pretext/dynamic-layout` — obstacle-aware editorial spread, text flows around shapes in real time
- `chenglou.me/pretext/editorial-engine` — animated orbs as live obstacles, multi-column flow, pull quotes, drop cap
- `chenglou.me/pretext/justification-comparison` — Knuth-Plass vs CSS greedy justification side by side

Clone the pretext repo and read the demo source in `/pages/` before writing any layout code. The demos ship with fonts, colors, and obstacle logic we can use directly in session one.

**Deploy target:** Vercel (free tier)
**Domain:** `read.jasonwharton.co` (subdomain of existing domain, point via DNS after first deploy)
**Package manager:** Bun (matches pretext repo) or npm — your call

---

## Session one scope

Do not over-engineer. Build only what is listed here.

### 1. Scaffold the project

- New project using `@chenglou/pretext`
- Structure modeled on the dynamic-layout demo
- Vercel-ready from the start (`vercel.json` or framework config)

### 2. Base template

- Replicate the dynamic-layout demo's page structure as a starting shell
- Use whatever fonts, colors, and obstacle objects ship with the demo
- Full viewport, canvas-rendered, responsive to window resize
- No custom branding yet — defaults only

### 3. Pour in the essay content

The first piece is **"The Cave as an Agency Problem" (Draft v0.2)** by Jason Wharton.

Full text is below. Render it into the layout using Pretext's `prepareWithSegments` + `layoutNextLineRange` for obstacle-aware flow. Use the demo's existing obstacle logic as-is for now.

Structural notes on the text:

- Three `***` section breaks — treat these as natural pause points in the layout
- Two sections marked `## needs work from here down` — include the text, but these can be visually de-emphasized or set differently if the demo's type system supports it
- One image reference (Good Times cast photo) — use a placeholder for now
- Pull quote candidates exist in the text — use the demo's pull quote treatment if it has one

### 4. Get it running locally

- `bun start` or `npm run dev` should serve the essay at localhost
- Resize behavior should work (text reflows around obstacles on window resize)
- No broken imports, no console errors

### 5. Vercel deploy

- Push to GitHub
- Connect to Vercel
- Confirm it builds and serves correctly at the Vercel preview URL
- DNS for `read.jasonwharton.co` can be configured after confirming the deploy works

---

## What we are NOT doing in session one

- Custom typeface selection (use demo defaults)
- Mirror Subject branding, wordmark, or color system
- Navigation, index page, or multi-essay architecture
- Substack integration or subscriber features
- Mobile optimization (desktop first)
- The other two essays ("My Way", "Why Words Don't Feel Binding Anymore")

All of the above are future sessions. Ship the cave essay running cleanly first.

---

## Essay content

Paste directly into the layout as body text. Section breaks (`***`) should be honored. Headings (`##`) are internal draft notes, not display headings — handle tastefully.

---

# The Cave as an Agency Problem

_Draft v0.2_

Plato's cave begins with a brutal image. Imagine people chained together in a cave their entire life, fixed in place so they can't turn their heads. All they can do is stare at the wall.

And behind them there's a fire. And between them and the fire, there are people moving objects so that the shadows fall across the wall in front of them. Because the prisoners can't look back, the shadows become reality. I don't mean a distortion of reality, but reality itself. It's all they know.

The standard reading treats this as an education problem, as in: they don't know any better. So, they mistake the shadows for reality, grow attached to them, and liberation only comes through the painful abandonment of the beliefs they once took for granted. I guess, in essence, even when faced with new information, they refuse to accept that the shadows are indeed shadows. This sounds painfully familiar.

In Plato's telling, the process isn't gentle. A prisoner is released, dragged upward, and forced to look at what is more real than the wall. It is unbearable and the light hurts. The old world seems truer than the new one and the shadows still feel more believable than the objects casting them. But eventually the prisoner adjusts and begins to see more clearly. In its simplest form, the moral of the story is that freedom comes from seeing things for what they actually are. Plato takes this further.

The person who gets out is not supposed to remain above ground in private enlightenment. In The Republic, Socrates says the best minds must be compelled to ascend toward the good, and then, once they've seen enough, "they must be made to descend again among the prisoners in the den." This is where the allegory stops being only a story about awakening and becomes, in part, a theory of rule. The enlightened are not simply meant to leave the cave. They are supposed to return and govern the people still inside of it. And Plato is explicit about why.

The point is to not make one class of people happy above the rest. Those who have seen more are to be used, in his words, as "instruments in binding up the State." The ideal rulers are not supposed to hunger for power. In fact, their reluctance is part of what qualifies them. The best state, for Plato, is one in which those who rule do so as a duty rather than as a personal ambition.

The argument starts to sound like growing up in the cave becomes part of what qualifies you to govern it. And that sounds like saying if you grew up in the projects, that qualifies you to run NYCHA.

I clock this as equal parts absurd and endearing; while it is at this point that the allegory is still considered admirable. As in, the rulers are reluctant, and they've seen something greater. And they should come back; not to exploit the prisoners, but to govern justly in light of what they have learned.

Now, if someone from the family in Good Times grew up to come back and run the projects, it would make for a great episode. But you would also know where the episode was headed before it was over. Not toward the revelation that the right person's finally shown up to free us all, but instead toward the more colloquial lesson that says the person was never the problem. And that'd be the moral of the story in a way that only a sitcom could tell it.

---

I recently watched an episode of DOAC where Professor Jiang was talking about Iran and the U.S., but the conversation quickly widened into something larger about empire, decline, legitimacy, and whether the stories holding a system together still feel believable to the people inside of them. The host reflects on how much of ordinary life depends on accepted stories stacked on top of one another — stories that make money, government, religion, and social order feel valid enough to live inside of. He even says that what keeps him from "running out on the street without his clothes on" is a set of stories he has accepted that now hold his reality in place.

From there he asks the underlying question outright: am I okay with this reality, and what is stopping us from creating our own reality that benefits everyone? Jiang answers by saying that what we are watching is not just conflict between states, but instead a struggle over the fundamental nature of reality itself. Jiang then reaches for Plato's cave as a way of describing how a social order gets built, stabilized, and internalized.

Jiang described the cave-dwellers as creating whole forms of life around the shadows: they give them names, build religion around them, make poetry about them, teach them to children, and eventually fall in love with them. They do not merely believe a false reality, they organize themselves inside of it.

Then Jiang extends this into the stack.

At its base is force: the empire, the military-industrial complex, the mechanisms that place people into reality-chains. Above that sit the financiers and monetary architects, the layer that creates the game itself — the monetary and economic conditions everyone lives inside of. Then comes the global economy as the institutions that present themselves as neutral managers of that reality. Above that sits media, culture, and schools, which teach people how to read the shadows and treat them as legitimate. And finally at the top, the whole thing becomes internalized as norms, values, habits, customs, and law.

[IMAGE PLACEHOLDER: Good Times cast — John Amos, Esther Rolle, BernNadette Stanis, Jimmie 'JJ' Walker]

The issue is not that no one decent enough ever returned to run the place. That move places the moral burden, as we often do, onto leaders; and by default it crowns them as though they stand outside the cave. I don't think anyone stands outside the cave. The issue is that people do not only live inside the structure; they become professionally and ontologically legible to themselves within it. They become articulate, devotional, and invested in them beyond material gain. They fall in love with things that don't have to be true, but in some sense are not untrue. This feels rational inside of any mediated life. As in these people aren't duped but instead they build culture, attachment, meaning, and role identity inside of realities that pose as complete while being inherently partial without fault.

Actually, when I was a kid, I had a friend who came from this wealthy family and they invited me over to their big fancy house for dinner.

I whispered, why does your dad drive a Volvo? And he repeated my secret to the table. And I received his father's response with embarrassment: "If I needed to show my wealth to others, then who is it for?"

After my face returned to brown from red, I realized that my relationship to prosperity itself may not have been for my self at all, but instead for the management of my self in the eyes of others. I found myself being dragged by my own shackles out of one of my many caves. Plato was right, it hurt like shit.

Now, imagine deciding that because I had one painful revelation about a Volvo station wagon, I was suddenly qualified to shepherd Black kids through the perils of white wealth and under-seasoned dinner. That is funny while not being far from the problem. And while being really funny, this paper is not really about race or socio-economics. I think they're symptoms of my larger point.

And that point says that to become the puppeteer of who gets to become aware of what is more-real is, in some sense, to create cave-dwellers in your wake. My problem was not that I wanted more for myself. It was that the basis for wanting more was already routed through the gaze of others. My desire for dignity is not a problem, but the outsourcing of what counts as dignified smells like reasonable self-harm. And if you know, you don't; and if you don't, God bless you. Welcome to the cave-condition.

So before I replicate the problem, I would say that this feels less like a crisis of education and more like a crisis of agency.

---

So what if the cave problem is not primarily that those people are ignorant, but that they do not author the conditions under which reality becomes believable to them? What if the deepest issue is not mistaken belief, but the unequal distribution of authorship over reality? In that frame, the standard solution becomes unstable. Escape is no longer innocent if it only produces a new authority over those still inside. Whoever controls access to "the real" can recreate the cave in another form. That means the problem may not simply be false consciousness. It may be epistemic dependency, or structured unfreedom, or compromised agency under conditions of mediation.

Jiang describes a hierarchy of force, finance, institutions, media, education, and internalized norms, but I found myself asking whether even the supposed puppeteers are also cave-dwellers like me. Is the stack made for capture because it's the accessible solve for prosperity with one's limited time on earth? Is it fair to say that even the deepest level of the stack, the level that appears to function as the puppeteers, is itself governed by something else? Be that fear, scarcity, extraction, survival-logic and the desire to secure agency by taking it from the next rung? If so, then the puppeteers are not outside the cave. Their puppetry is a frightened adaptation inside of it; even if the top-levels aren't anthropomorphized as easily.

There is always another illusion behind the illusion behind the illusion. This feels like clarity-over-time in the simplest sense. At that point, it can't be "leave the cave once and for all." The point becomes: how do you preserve agency under conditions where mediation is unavoidable? How do you stop solving your own lack of agency by taking it from someone else? The stack has an allergy to the medicine it's asking for.

When one layer feels like it doesn't have it, it takes it away from the next rung, and so on and so forth. That makes the cave problem feel very close to the life problem. The cave problem is the propulsion of the existence problem, which is a suffering problem, which is a willingness problem, which is an agency or mechanism-for-acceptance problem.

A willingness to see, or choose, and bear uncertainty, to speak without total permission, and to not hand authorship upward or downward. If the cave is reproduced at the level of internalized norms, habits, and what becomes sayable, then the top layer is non-trivial. It becomes one of the ways the entire stack enforces itself. And if that top layer shifts, then the stack itself is not fixed in place. Its reproduction can be interrupted.

---

Plato's solution only really works if truth can function as a stable outside. The ascent has force because it assumes that one can move from shadow to reality, from illusion to truth, from lower appearances to higher being. But the more I sit with the allegory and the way it's invoked now, the more suspicious I become of what might be called, sarcastically, "truth-as-liberation." That posture is not rare. In some sense it is one of the dominant modern styles of legitimacy.

What I mean by that phrase is not truth as an actual remedy, but truth as a posture — an awakened stance. The person who has seen through the illusion, exited the matrix, understood the system, and now stands on the other side of mediation explaining reality to everyone else.

The issue is that this solution depends on treating truth as singular, fixed, and sufficiently objective to justify a hierarchy of vision. If truth is one, and if someone has it more than others, then it becomes possible to imagine enlightened rule, enlightened correction, and enlightened imposition. And in that regard, enlightened becomes an excuse for permissible. That is exactly the fantasy my critique is trying to resist.

If truth were simply fixed and final in the way the allegory wants, then the ascent might actually justify the return of the ruler. But if reality is always encountered through mediation, relation, language, institutions, and position, then the person claiming liberatory truth is not outside the cave. They are standing in their own cave, speaking as though it were daylight. Even this critique requires a vantage, which is part of the point. The problem is not having a standpoint. It is what gets authorized in the name of it.

"Truth-as-liberation" is the soapbox one stands on in order to announce freedom while recreating dependency. It is the purified version of the puppeteer. It says: I have the truth, therefore I can diagnose your shadows, author your reality conditions, and offer you freedom. It is the same shape, but cleaner. The cave returns with better branding.

What makes this more pressing now is the information age, enhanced further by AI. It no longer feels easy to believe in truth as a stable sovereign object waiting intact on the other side of appearances. The conditions of mediation have multiplied too visibly. Frames proliferate. Models speak fluently. Institutions contradict one another and narratives compete. Plausible realities stack up faster than they can be metabolized.

In that environment, truth begins to look less like an ivory tower and more like a substrate marred by termites. That does not mean that the truth is nothing. It is everything with the capacity to become nothing. What I mean is that the old confidence that someone can stand outside of construction and wield truth without remainder has become much harder to inhabit with honesty.

This is part of why the cave problem now feels inseparable from the agency problem. The issue is not merely that people lack truth. It is that the claim to truth itself can become an instrument for arranging other people's reality. "Truth-as-liberation" in this sense names the recurring temptation to answer mediation with superior mediation, to answer capture with more-righteous capture, to answer shadows with a spotlight that still belongs to someone.

If there is any useful residue left here, it may be this: liberation cannot simply mean being told the truth by someone higher up the ladder. The moment liberation is staged in that way, it begins to look like another cave technology. It would have to preserve agency under conditions where truth itself is partial, layered, mediated, and contested. It would have to resist the urge to let any one frame become sovereign, even if that frame calls itself awakening.

That, finally, is why the cave now feels less like an education problem and more like an agency problem. The deepest issue is not only that people mistake shadows for reality. It is that reality conditions are authored for them, internalized by them, and then reproduced downward.

A serious solution would have to preserve or restore agency at the level where people live, speak, comply, and choose.

---

## Design principles to hold

These are not implementation instructions — they are constraints to check against.

- **The mirror must remain secondary.** The design serves the writing. It does not perform serving the writing.
- **Nothing explains itself.** No visual metaphors of caves, mirrors, shadows, or chains. The essay doesn't need illustration.
- **Restraint is structural, not aesthetic.** If something feels like too much, it probably is.
- **The demo is a starting point, not a ceiling.** Use its defaults freely. Deviate only when the writing demands it.

---

## After session one

Once the essay is running cleanly at the Vercel preview URL, the next session will address:

- Type system (selecting a display serif and body face specific to Mirror Subject)
- Obstacle design (what the layout objects actually are and mean in relation to the essay)
- Color ground (off-white, dark, or something else)
- Navigation and index architecture for multiple essays
- DNS configuration for `read.jasonwharton.co`

---

_Brief prepared: June 2026_
_Publication: Mirror Subject by Jason Wharton_
_Internal law: Mirror < Subject_
