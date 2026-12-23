# Lesson design

The café is called 豚豚珈琲 (pig pig coffee), on the curtain in the scene and on the loading screen.

Goal: learn to make coffee as efficiently as possible, in a way that carries over to a real machine.
Check every lesson against this page before building it.

## What the research says

| Finding | Source | What we do |
|---|---|---|
| Simulations work well for complex skills (145 studies, g = 0.85). Beginners learn better when supported by **examples**; people who already know the subject gain more from **reflection**. | [1] | Show a complete worked example first. Keep early feedback short. Leave "what would you change?" for later lessons. |
| Comparing one simulator design with another, skills improved most with a **range of difficulty** (0.68), **spaced sessions** (0.66), **interactivity** (0.65), **adapting to the learner** (0.52) and **feedback** (0.44). | [2] | Short sessions, easy to hard, hints that respond to how you do, feedback after every shot. |
| In the same review, repetition looked helpful (0.68, p = 0.06), but "pass before you move on" was not proven better (0.45, p = 0.57). | [2] | Repeat with variation. Recommend a standard before moving on, but never lock lessons. |
| Making a science lab simulation more immersive with VR raised presence but lowered learning. | [3] | Stay on a normal screen. During a task, calm the scenery and show only what that task needs. |
| The official beginner barista course covers beans, equipment, recipe, grinder, distributing and tamping, extraction, tasting, milk, drinks, cleaning and water. Brew ratio maths, origin and processing come at the next level. | [4] | Cover the same beginner topics. Save the deeper theory for later. |
| Barista practice: hold dose and yield still, change **only the grind**, move in small steps (about 2 seconds of shot time), and taste every time. | [5] | This is the core exercise. |
| Trainers teach taste by comparing deliberately under- and over-extracted shots side by side. | [6] | Compare three shots before asking you to fix one. |
| Grinding finer raises extraction only up to a point. Past it, water flows unevenly and extraction **drops** and becomes erratic. | [7] | The taste model must peak. "Finer" must not always mean "more extracted". |

## The loop inside each lesson

1. **Watch** one full example, under a minute, with the reason for each move.
2. **Predict** what will happen: faster or slower, more sour or more bitter?
3. **Do it** with your own hands on the 3D equipment.
4. **Taste:** the result, one reason and one thing to change.
5. **Repeat** with a different starting point. Hints fade as you succeed and return after two misses.

Every lesson lets you start at any of three points: watch, with hints, or from memory.
From memory is the test. You pass the lesson only if everything is right and no hint was shown. A wrong pick brings a hint, so it means another go. Nothing is locked.
With hints, a wrong result (outside 34 to 38 g, for example) means making it again before the test.
In lesson 8 you pick a drink first, then one of those three. "Surprise orders" mixes three drinks from memory.

Each session opens with one shot from an earlier lesson, without hints.

## Lesson order

| # | Lesson | You can now | Deliberately left out |
|---|---|---|---|
| 1 | **Your first shot** | Run the whole routine. Everything is preset; you start the shot and stop it at 36 g. One card explains why time reveals the grind. | Changing the grind |
| 2 | **Sour, balanced, bitter** | Tell three shots apart by taste, flow and time, then fix one using grind alone. | Dose, temperature |
| 3 | **Dose, distribute, tamp** | Prepare the coffee evenly and spot uneven flow (sour and bitter together). | Milk |
| 4 | **Dial it in** | Rescue unknown shots, easy to hard, with no hints. | |
| 5 | **Beans and roasts** | Adjust for light, medium and dark roasts, and for old beans. | Deep processing theory |
| 6 | **Ratio and heat** | Make ristretto, espresso and lungo on purpose. Use heat when the time is right but the taste is not. | |
| 7 | **Milk** | Steam to 55-65°C with thin or thick foam. | |
| 8 | **Drinks** | Build a macchiato, cortado, flat white, cappuccino, latte, mocha and americano. | |

Built: all eight lessons (`src/lessons.js`, coffee model in `src/coffee.js`, self-check `node src/coffee.test.mjs`).
Run it with `python serve.py`, then open http://localhost:8123.

**Free practice** has no steps. You choose beans, bag, drink, grind, heat and dose, then taste and decide what to change.
The answer is folded away, because people who know the basics gain more from working it out themselves [1].
It names one change at a time, in the checking order below.

**Sound** (`src/sound.js`) is made in code: grinder, pump, pour, steam, knocks. It follows what is moving at the bar.
It teaches one thing: milk tears softly while air goes in, and screeches when the tip goes under too soon [25].

Progress is saved in the browser, so each computer keeps its own.

Cleaning is part of the routine from lesson 1 (flush, wipe, purge), not a lesson at the end.
Free practice is open at any time.

## How cards are written

- A title, then two or three short bullets that say what to do.
- The reason sits in a "Why?" fold-out, so it is there but not in the way. Never state a rule without its why.
- White cotton button = the next step. Red = press this, or passed. Nothing else is red.
- Built for a laptop or PC, not a phone.

## Rules for the coffee model

- Start from 18 g in, 36 g out, in about 25-30 seconds.
- The shot is stopped by **weight**. Time is a clue about the grind, not the goal.
- Finer = slower and more extracted, up to a peak; beyond it, uneven flow.
- Sour, thin, quick finish = under-extracted: grind finer.
- Bitter, dry finish = over-extracted: grind coarser.
- Sour **and** bitter = uneven flow: fix the preparation before touching the grind.
- A shot passes only if its time is within 5 s of 28 as well. A wrong heat can hide a wrong grind and still taste balanced, so fix the time first.
- Never suggest more than one change at a time.
- Check in this order: pour, dose, weight in the cup, then time and taste (the grind). A step only means something when the ones above it are right.
- Pressing harder changes nothing. Tilt and lumps do.
- Very fresh beans are unpredictable, not always fast. The fix is to wait.

## Lessons 3 to 5: what the numbers rest on

The directions below are sourced. The exact numbers are our own simplifications, chosen to be easy to see.

| In the simulator | Evidence | How sure |
|---|---|---|
| 1 g more coffee = about 4 s slower | Direction is standard; seconds vary a lot between sources (4 s per gram to 4 s per half gram) | Direction high, number low |
| Lumps or a tilted tamp make water rush through gaps: fast, sour and bitter | [8] [9] | High |
| Tamp level, not hard | 10, 15 and 20 kg gave the same time over 150 shots [10]; tilted tamps tasted worse [11] | High |
| Stirring with needles helps | One small test found it more consistent, not always tastier [12] | Medium |
| One spout pouring faster means uneven coffee | Only a weak clue: an unlevel machine does it too [13]. Lesson 3 says so | Low |
| At one dial setting, light runs about 6 s faster and dark 6 s slower | Two roasters measured it [14] [15]; one coffee writer says the opposite [16] | Medium |
| Wait 4 (dark), 7 (medium) or 10 (light) days after roasting | Roasters say 5 to 14 days; the split by roast is ours | Medium |
| Old beans run faster, so grind finer | [17], though one 30-day test found the change only near the end [18] | Medium |

Lessons 4 and 5 mix problem types because mixed practice helped in a review of 59 studies (g = 0.42), most when
the categories look alike. It did not clearly help for tastes, and no study found tested coffee [19].

## Lessons 6 to 8: what the numbers rest on

| In the simulator | Evidence | How sure |
|---|---|---|
| Ristretto 27 g, espresso 36 g, lungo 54 g from 18 g | Ranges overlap between sources: ristretto 1:1 to 1:2, espresso 1:2 to 1:3, lungo from 1:3 [20] | Conventions, not standards |
| Reset the grind so every size takes about 28 s | One common approach. Others leave the grind alone, so a ristretto runs short and a lungo long. Lesson 6 says so | Medium |
| 88° sour, 93° best, 96° bitter | Seven shots at each heat, one medium-light blend, one seller's test [21] | Medium |
| Light beans 95°, medium 93°, dark 91° | [21] suggests 94-95, 93-94 and 91-92, though its own small dark test liked 93 best | Medium |
| Milk tastes best at 55-65°, scorches past 70° | [22] [23]. Other sources put scorching higher, up to 82° | High for the range, medium for 70 |
| Milk grows by a quarter to a third (flat white, latte) or two thirds (cappuccino) | [24] | Medium |
| Air first at the surface, then tip deeper to roll | [23] | High |
| Air added after 40° stays as big bubbles | Common barista advice, from general knowledge. The pages read did not give a temperature | Low for the number |
| A screech means the tip is too deep and no air is going in | [25], search summaries only. Old or reheated milk can do it too | Medium |
| Steaming takes about 30 s | Our own choice. Real machines vary a lot | Low |
| Drink sizes | [24] for flat white, latte and cappuccino; search summaries only for the rest. Cafés differ | Conventions |

Recipes assume 36 g of espresso. The espresso is pulled in its own cup because a bigger one does not fit under the spouts of our machine.
Steaming in lesson 8 is done for you; lesson 7 is where you practise it.

## What a simulator cannot teach

Real taste, the feel of tamping and of steaming milk, and the exact sound of your own machine. Each lesson therefore ends with a
small real-world task, such as ordering an espresso and naming it sour, balanced or bitter.

## How sure we are

- [1] covers university-level training and [2] medical training (studies up to 2011). No study found tested coffee.
- The studies in [1] and [2] vary a lot, so treat the numbers as a guide to priorities, not a promise.
- [1], [2] and [7]: abstract read, plus the relevant sections of [1]. [4] and [5]: read directly.
- [3] and [6]: only search summaries, because the pages could not be opened.
- The lesson order, session length and two-miss rule are our own judgement, based on the above.

## Sources

1. Chernikova et al. 2020, Simulation-Based Learning in Higher Education: https://epub.ub.uni-muenchen.de/84298/1/0034654320933544.pdf
2. Cook et al. 2013, instructional design features in simulation: https://pubmed.ncbi.nlm.nih.gov/22938677/
3. Makransky et al. 2019, immersive VR in a science lab simulation: https://doi.org/10.1016/j.learninstruc.2017.12.007
4. SCA Coffee Skills Program catalog, August 2021: https://static1.squarespace.com/static/601aacb4a21207169ca47ad9/t/6127c422b5cbf75f98a96c31/1629996067918/SCA+CSP+Course+Catalog.pdf
5. Five Senses, The Art of the Dial: https://www.fivesenses.com.au/blog/the-art-of-the-dial/
6. Barista Hustle, extraction tasting exercise: https://www.baristahustle.com/?p=1997
7. Cameron et al. 2020, Systematically Improving Espresso: https://www.pnnl.gov/publications/systematically-improving-espresso-insights-mathematical-modeling-and-experiment
8. Kaffeemacher, channeling: https://kaffeemacher.de/en/blogs/coffee-knowledge/channeling
9. Seattle Coffee Gear, why is my espresso channeling: https://www.seattlecoffeegear.com/blogs/learning-center/why-is-my-espresso-channeling
10. Kaffeemacher, tamping pressure test: https://kaffeemacher.de/en/blogs/coffee-knowledge/press-pressure-tamper
11. Seven Miles, tamping test: https://sevenmiles.com.au/editorial/tamping-coffee
12. Decent, puck preparation test: https://decentespresso.com/docs/which_puck_preparation_technique_is_best
13. Breville support, uneven pour: https://www.breville.com/en-au/support/article/ka0QU000002kcAoYAI
14. Kaffeemacher, espresso by roast: https://kaffeemacher.de/en/blogs/kaffeewissen/specialty-espresso
15. Horizonte, grind size: https://horizontecoffee.com/blogs/knowledge/grind-size-counts
16. CoffeeGeek, dialing in: https://www.coffeegeek.com/opinions/dialing-in-espresso-in-three-shots/
17. Papel Espresso, roast date: https://www.papelespresso.com/the-relationship-between-roast-date-and-espresso-extraction-quality
18. Whole Latte Love, 30-day bean test: https://wholelattelove.com/blogs/articles/how-to-keep-coffee-beans-fresh
19. Brunmair and Richter 2019, interleaved learning: https://www.psychologie.uni-wuerzburg.de/fileadmin/06020400/2019/Brunmair_Richter_in_press__2019_META-ANALYSIS_OF_INTERLEAVED_LEARNING.pdf
20. La Marzocco, brew ratios: https://home.lamarzoccousa.com/brew-ratios-around-world/
21. Kaffeemacher, espresso temperature test: https://kaffeemacher.de/en/blogs/coffee-knowledge/espresso-temperature
22. Perfect Daily Grind, cappuccino milk temperature: https://perfectdailygrind.com/2019/02/what-temperature-should-your-cappuccino-milk-be/
23. Five Senses, steaming milk at home: https://fivesenses.com.au/blogs/news/how-to-steam-better-milk-at-home
24. Arla, flat white, latte and cappuccino: https://arlafoods.co.uk/brands/arla-barista/articles/flat-white-vs-latte-vs-cappuccino
25. CoffeeGeek, screaming steam wands: https://coffeegeek.com/blog/techniques/are-you-screaming-your-steam-wand-shouldnt-be-either/

Sources 8 to 24 were read through a tool that summarises pages, so check the wording before quoting them.
