# Kilobeast tournament

Host a [Kilobeast](https://about.tgibbs.uk/kilobeast/) tournament in your browser at [about.tgibbs.uk/kilobeast-tournament](https://about.tgibbs.uk/kilobeast-tournament/).

1. Everyone saves their creature as a `.kilo` file from the Beast page in the game, and sends it to the host.
2. The host adds the files. Creatures that the rules could not have produced are turned away, with the reason.
3. The host picks a format (knockout, round robin, groups then knockout, or Swiss), makes the draw, and plays or watches the bouts.
4. The host can save a `.kilocup` results file. Anyone can open it on the same page to watch the same bouts.

Nothing is uploaded: the files are read in the browser.

This repo is filled by a release step, so changes made here are overwritten. The JavaScript is built from TypeScript in [kilobeast-dev](https://github.com/TimGibbs/kilobeast-dev). `rules/` is identical to the copy in the game, and `rules.json` names its version.
