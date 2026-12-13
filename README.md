# Kaput

A troubleshooting game. Something is broken: a car that will not start, a house with dead sockets, a sauce that
splits, a sentence that reads wrong. You read what you can see for free, spend tests to rule causes out, and fix
the part by naming its fault once the evidence leaves one explanation.

**Play it: https://rh0d3s-prog.github.io/kaput/**

This is an alpha. "Kaput" is a working title.

## What is in it

- **Academy.** Fourteen short lessons, one idea each.
- **Nineteen shops.** Automotive, home plumbing, home electrical, cooking, baking, heating and cooling, appliance
  repair, computers and networks, clinical diagnosis, money and paperwork, grammar, gardening, small engines,
  bicycles, motorcycles, phones, aviation, field calls, and logic and controls. More than 400 written jobs, graded 1 to 4, and 114 full jobs, graded 4 to 6.
- **Dailies.** One job a day, the same for everyone.
- **Random jobs, inspections, Rated and Sprint.**
- **Make.** Write a scenario as a few lines of text (by hand or with an AI) and the game turns it into a job, or remix any job you have solved, and pass it on as a code.

The clinic cases are made-up practice cases, not medical advice. The money and paperwork jobs are set in made-up
towns with made-up rules. Real mains wiring, gas and refrigerant work belong to licensed people.

## Tell us how it went

In the game, go to You, then Playtest report, and press **Send report**. It opens an issue here with your report
filled in. Add what confused you, what felt unfair and what you would play next. Nothing leaves your device until
you submit it.

Bugs and ideas are welcome as [issues](https://github.com/rh0d3s-prog/kaput/issues) too.

## Build and test

There are no dependencies to install. You need Node.js.

```
node build.js        # bundles src/ into dist/ ; the public page is dist/site/index.html
node test/run.js     # every test file; needs the build
```

To play your build, serve `dist/site` over http, for example `python -m http.server 8765 --directory dist/site`.

## How it is put together

| Path | What it is |
| --- | --- |
| `src/signal.js` | The engine: parts, faults, readings, tests, the bill, exact par. No DOM; runs in Node. |
| `src/blocks.js`, `src/levels.js` | Systems built from blocks, and deep systems of boards. |
| `src/sigpacks/` | The written jobs, one file per set. |
| `src/ext/` | The screens. Each feature is one file that plugs into the registries in `src/ui1.js`. |
| `test/` | Engine tests, content tests and smoke tests that drive the interface in Node. |
| `tools/` | A screen audit and a rating calibration script. |

Progress is saved in your browser only. There are no accounts and no server.

## License

[MIT](LICENSE). Use it, learn from it, build on it, with credit.

Made with help from Claude.
