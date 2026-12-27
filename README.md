# cloudcroft

The building blocks for every web app I make. Talk through an idea, and get to something that works, looks
good and is easy to change later.

This repo is the starter, and it is a working app: search Hacker News, save stories, add notes.

## Start an app

```powershell
$env:GITHUB_TOKEN = gh auth token   # only while this repo is private
bun create MubsPokesart/cloudcroft my-app
cd my-app
bun run dev
```

Then tell your coding agent: **"Grill me on the design of <your idea>."**

Needs [Bun](https://bun.sh) 1.4 and Node 24. Run `bunx playwright install chromium` once per machine.

## Check it

`bun run check` runs everything. It also opens every page on a phone and a laptop, light and dark,
and leaves the pictures in `screenshots/`.

## Put it online

**Keeps its data in the browser?** `bun run build`, then put `dist/` on any static host.

**Has an API?**
`bun run build`, then `bun run start`: one server on `PORT`, with its data in one SQLite file.
On Railway, attach a volume, or every deploy starts with an empty database.

There is no sign-in. Anyone with the address can read and change the data.
