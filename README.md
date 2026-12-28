# UNFOOLABLE

A daily noir case file for people who don't trust AI blindly.
Each day an AI answers a question with **five claims. One is a lie.** You have **30 seconds** and one accusation.

- **Interrogate the AI** once (costs 20% of your points). It answers confidently, so read carefully.
- **Rarity scoring:** the fewer players who catch a lie, the more it is worth (up to +150).
- **Prove it:** after a catch, pick the source that settles it for +50.
- **Share card:** a CAUGHT or FOOLED result image that never reveals the answer.
- **Ranks:** Gullible, Skeptic, Fact-Checker, Detective, Lie Hunter, Unfoolable.

30 verified cases are included (code, research, numbers, space, India, history, quotes).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173  (add ?case=7 to preview any case in dev)
npm test           # scoring, dates and puzzle data checks
npm run build      # production build in dist/
```

Without a backend the game runs in local-only mode: scores and ranks are saved on the device, and rarity uses the author's difficulty rating. Live catch rates and leaderboards switch on once Supabase is connected.

## Deploy on GitHub Pages (free)

This project is designed to run as a static site. It does not need Supabase, a server, an API key, or a database. Player attempts, total points, nickname, and personal best are saved in the player's browser using `localStorage`. They remain available on that same browser and device until its site data is cleared. They do not sync between devices or browsers.

1. Create a GitHub repository named `unfoolable` (or use your preferred repository name).
2. Upload/push the contents of this project folder to the repository's `main` branch. The `.github/workflows/deploy.yml` workflow is included.
3. In the repository, open **Settings → Pages**. Set **Build and deployment → Source** to **GitHub Actions**.
4. Open the **Actions** tab. The workflow will run automatically after the push.
5. When the deployment finishes, open the Pages URL shown in the workflow or under **Settings → Pages**.

The Vite build uses relative asset paths and the app uses hash-based navigation, so it works from a GitHub Pages project subpath. No repository secrets or variables are required for the local-score version.

The Ranks page is an optional online leaderboard screen; public rankings and live rarity statistics remain unavailable unless a backend is configured. Each player's own score and personal best continue to work without one.

## The daily schedule

Case #1 goes live on `VITE_START_DATE` (India time) and a new case unlocks every day at midnight IST. After case 30 the archive stays open and the home page says new files are coming. Add more cases to the end of `src/data/puzzles.json` and they unlock on the following days.

## Add a case

Edit `src/data/puzzles.json`. Each case needs:

```json
{
  "id": 31,
  "difficulty": 3,
  "category": "Code",
  "asked": "The question the AI was asked",
  "claims": ["five", "claims", "..."],
  "lie": 2,
  "truth": "What is actually true",
  "lesson": "One line on how to spot this next time",
  "source": { "label": "Where to check", "url": "https://..." },
  "interrogation": [{ "claim": 2, "q": "A question", "a": "The AI's confident reply" }],
  "proof": { "options": ["right source", "wrong", "wrong"], "correct": 0 }
}
```

`lie` is the 0-based position of the false claim. `claim` in an interrogation item is 0-based too, or `null` for a general question. Run `npm run check:puzzles` after editing.

**Rules for new cases:** verify every claim against a source, make the false claim clearly false (never a matter of opinion), and avoid medical, legal or investment advice topics. Run code claims for real before you publish them.

## Honest limits

- **The answers ship inside the page.** A determined player can read them in the browser. Fine for a LinkedIn-scale game. To harden it later, keep answers in Supabase and reveal them through a function.
- **Points are calculated in the browser.** The database rejects impossible values, but a player could still inflate their score within the allowed range. Leaderboards are trust-based.
- **No login.** A player is a device plus a nickname. Clearing browser data starts a new player.
- **Rarity** blends the author's difficulty rating with real play data. The public catch-rate line only appears after 30 plays of a case.
- **Link previews:** LinkedIn shows the title and description from `index.html`. To get a picture, add an absolute `og:image` URL once the site is live.

## Files

```
src/data/puzzles.json     the 30 cases
src/lib/scoring.ts        points, rarity, ranks
src/lib/shareCard.ts      draws the share image
src/lib/api.ts            optional Supabase calls (not required for local play)
src/screens/Case.tsx      timer, interrogation, proof, result
supabase/schema.sql       database setup
```
