# Red Christmas Wonderland (3D Gift Website)

An interactive 3D **Red Christmas Wonderland** built with **Next.js** and **Three.js** where every interaction happens directly inside the 3D scene — zero cluttered buttons, plus a clean **Guide** dropdown in the top right.

## Direct 3D Interactions

- **Christmas Tree**: Click anywhere on the evergreen branches to hang glowing ruby, gold, heart, pearl, and crystal ornaments.
- **Golden Star Topper**: Click the spinning star atop the tree for a golden starlight burst and to cycle fairy light themes.
- **Festive Snowman**: Click/poke the red-scarf snowman to make him jump, spin, wave, dance, and pop cute speech bubbles.
- **4 Wrapped Gift Boxes**: Click each gift under the tree to pop its lid open with sparkles and read a personal note.
- **Red Letter Postbox**: Click the bobbing wax-sealed envelope to open the main personalized Christmas letter.
- **Vintage Red Music Box**: Click the music box on the snowy stump to play/pause the synthesized holiday melody.
- **Festive Lantern Post**: Click the glowing lantern post to toggle between cozy bright lights and starry candlelight.
- **Mini Snow Globe**: Click the snow globe on the right pedestal to cycle snowfall intensity.

## Personalizing Your Gift

### Option 1: Edit one file (recommended)
Open `src/config/gift.ts` and customize:
- `recipientName` and `senderName`
- `mainCard` (the Christmas letter modal)
- `giftBoxes` (the 4 gift boxes under the tree)
- `snowmanQuotes` (what the snowman says when poked)

### Option 2: Instant URL Personalization
Append `?to=HerName&from=YourName` to the deployed URL (or click **Copy gift link** inside the Christmas card) to customize the names on the fly!

## Running Locally

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying

### Deploy to Vercel (Fastest)
1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repo.
3. Click **Deploy** (Next.js static export is detected automatically).

### Deploy to GitHub Pages
A GitHub Actions workflow is already included at `.github/workflows/deploy-pages.yml`.
1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repo, go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. Every push to `main` automatically builds the static site with the proper repository `basePath` and publishes it to GitHub Pages.
