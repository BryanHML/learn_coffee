# Learning app playbook

How you directed Claude to build an app that teaches you something, written so you can do it again for a new subject.

**Based on:** the coffee app (every message you sent) and the flower arranging app (its code, its notes and your 15 December messages).
The chat where the flower app was first built was not found on this computer, so your exact words from that build are missing.

## Start here next time

Copy this, fill in the brackets, and send it as your first message. It asks up front for things you only asked for later with the coffee app.

```text
I want to learn [SUBJECT] by building an app that teaches me. Plan it with me first. Don't build yet.

What I want to be able to do in real life: [e.g. make any café drink without help]
What I know now: [nothing / the basics / ...]
Who will use it: [me / me and ...], on [laptop / phone]
Look and feel: [place, mood, theme, a personal touch]
Realism: [2D is fine / 3D / must look real]

Before planning lessons, research two things and link your sources:
1. How do good teachers normally teach this subject to beginners?
2. What does research say about learning from an app or simulator like this?

Then give me:
- a lesson list, easy to hard, with what I can do after each one
- what an app can't teach for this subject, and how I practise that in real life
- what you need from me, and what it costs

Rules:
- Every lesson offers three starts: watch, with hints, from memory.
- Short bullet points. Always explain why, in a fold-out.
- Tell me which facts are well sourced and which are your own guess.
- No generic AI look.
- Build lessons 1 and 2 first, so I can try them before you build the rest.
```

## The stages you went through

| # | Stage | What you said (coffee app) | Why it worked |
|---|---|---|---|
| 1 | **Ask how, before what** | "what's the typical workflow of creting something and planning out" | You got a process before spending effort on an idea. |
| 2 | **Say what you want to learn** | "I want to learn how to make different types of coffee. I want to learn about beans and roasts and all that. Outline what I need" | The goal was a skill, not a list of features. |
| 3 | **Raise the ambition, then plan again** | "Can u make it 3d is that possible. Plan it out" | You asked if it was possible and got a new plan, not a rushed build. |
| 4 | **Set the scene and the purpose** | "It must be realistic okay. Background is like a Japanese cafe overlooking the field and river with a castle… Think of this as more of a teaching app simulator" | One message fixed the look *and* the purpose. "Teaching app" settled many later choices. |
| 5 | **Demand research on teaching** | "make sure you do your research on what's the best way to teach someone through this kind of simulators, and also how do people normally teach how to make coffee" | **Your most important message.** It shaped every lesson. |
| 6 | **Build a small part first** | "built it out." Two lessons came first | You could react to something real while it was cheap to change. |
| 7 | **Try it, then give feedback in one go** | Laptop only, shorter text, explain *why* the time matters, better fonts, less "AI slop", keep the three modes | You named what you liked as well as what you didn't. |
| 8 | **Turn feedback into a rule** | "maybe give me 3 options instead. Same for lesson 2." | One fix became the standard for all eight lessons. |
| 9 | **Check the size, then go in batches** | "Is it too hard to build all 8 things?" then "maybe build 3, 4, 5 now" | Batches kept quality up and let you change your mind. |
| 10 | **Ask what is blocking** | "is there anything stopping and you need my help with?" | It brought hidden decisions into the open. |
| 11 | **Make it personal** | The café name and the little pigs | It became something you want to open. |
| 12 | **Put it online** | "Is this hostable on GitHub pages?" then "with new updates and stuff, we do new commits" | Easy to share, and every version is saved. |
| 13 | **Use it and report what feels wrong** | The jerky loading animation; "shouldn't there be a selection for which type of different drink" | Only a learner notices these. |
| 14 | **Audit, then fix** | "run ponytail audit" then "fix everything." Twice | Each audit found real bugs that normal testing had missed. |
| 15 | **Ask what's left, and say no** | "anything else left to build", then "Don't really care about the real machine" | Saying no kept the app focused. |

## Your habits that made the difference

1. **You asked for the teaching method, not just the content.** Most people ask for "an app about coffee".
2. **You gave reasons.** "Because I want to learn as efficient as possible" helps with decisions you never mention.
3. **You kept asking why.** You wanted to know why time tells you about the grind. That became a "Why?" on most cards.
4. **You reacted as a learner.** "You never give me the option to skip to making it from memory" is more useful than a technical request.
5. **You asked if something was possible or too hard** before asking for it.
6. **You let Claude pick the details** and kept the big choices: subject, look, order, what to skip.

## What to do earlier next time

These came late in the coffee app and caused rework. The starter message above already covers the first four.

| Came late | Say it at the start |
|---|---|
| Laptop only | Which device it is for |
| Three starts for every lesson | How you want to begin a lesson |
| Short bullets, no AI look, matching fonts | The style of text and design |
| Who it is for, and the name | Who will use it, and any personal touch |
| Choosing the drink before lesson 8 starts | "If a lesson covers several things, let me choose which one" |
| Sound and free practice | Ask at planning time: "Does sound teach anything here? What do I do after the last lesson?" |
| Audits after building | Ask for one after every big batch, not only at the end |
| Testing with real clicks | "Test it like a person would, with a real mouse, in a small window" |

## The teaching recipe

This part should carry over to any hands-on subject. The sources are in [LESSON_DESIGN.md](LESSON_DESIGN.md).

**Inside each lesson**
1. **Watch** one full example, under a minute.
2. **Predict** what will happen before seeing it.
3. **Do it** yourself, with hints.
4. **See the result:** what happened, one reason, one thing to change.
5. **Repeat** from memory with a different starting point.

**Across the lessons**
- Start with the whole routine in its simplest form, then add one difficulty at a time.
- Show good and bad examples side by side before asking for a fix.
- Teach what to check, and in what order. Change only one thing at a time.
- Only a from-memory round with no hints passes a lesson.
- Bring hints back after two misses. Recommend an order, but never lock a lesson.
- Mix problem types once the basics are in.
- Open a new visit with a quick exercise from an earlier lesson.
- End each lesson with a small task in real life.
- Finish with free practice, where the answer stays hidden until you ask for it.

**Being honest**
- Link sources, and mark which numbers are made up to teach a point.
- Say what the app can't teach, such as real taste or touch.

## The same recipe in two subjects

| Part | Coffee | Flower arranging | Your new subject |
|---|---|---|---|
| Things you handle | Grinder, tamper, milk jug | 22 flowers and greens, 6 vases | |
| Things you adjust | Grind, dose, heat, weight | Colour, size, angle, length, width | |
| Guided path | Eight lessons | Four styles, step by step | |
| Feedback | Taste, time and what to change | A coach for height, balance and colour | |
| Background knowledge | Roasts, age of beans | Seasons, care, pet safety | |
| Free play | Any beans, any drink | Arrange anything | |
| Setting | Japanese café and castle | Twelve scenes, Melbourne seasons | |
| Personal touch | 豚豚珈琲 (pig pig coffee) | 可爱小猪猪花店 (piggy flower shop) | |
| Tech | 3D web page, no build step | 2D web page, no build step | |

**Filling in the last column is a good test.** If "things you adjust" or "feedback" stays empty, the subject may suit another kind of app, such as flashcards or a guide.
2D was enough for flowers. Choose 3D only when the real space and movement matter.

## Messages to reuse at each stage

| When | Say |
|---|---|
| After the plan | "What are you unsure about? What do you need from me?" |
| To start | "Build lessons 1 and 2 only. I'll try them before you go on." |
| After trying it | "I liked … I got stuck at … I didn't understand why …" |
| When one fix should apply everywhere | "Make that the rule for every lesson." |
| For the next batch | "Build the next three. Is anything blocking you?" |
| To put it online | "Put it on GitHub Pages. Commit and push every update." |
| After each batch | "Run ponytail audit", then "fix all" or "fix 1 and 2" |
| When features pile up | "Keep a notes file that lists every feature and the rules for changing them." |
| Near the end | "What's left to build? Which one would you do first, and why?" |

The notes file was your idea in the flower app, and it is there as `CLAUDE.md`. The coffee app only has a lesson design file. Next time, ask for both at the start.

## Finished when

- [ ] You can do the real thing better than before. This is the one that counts.
- [ ] Every lesson works from all three starts.
- [ ] Every rule in the app says why.
- [ ] Facts have sources, and guesses are marked.
- [ ] Someone else has used it without your help.
- [ ] An audit finds nothing that must be fixed.
- [ ] It is online, and progress is saved.

## Turning this into a skill later

- **It should run when** you say something like "I want to learn X, build me an app for it".
- **It should ask** only the questions in the starter message that you haven't already answered.
- **It should always do** the research first, two lessons first, three starts, and an audit after each batch.
- **It should leave open** the subject, the look, 2D or 3D, and the number of lessons.
- **Before making it,** try this file on a third subject. Whatever you still have to explain by hand belongs in the skill.
