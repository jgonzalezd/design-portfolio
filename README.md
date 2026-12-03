# design.jgonzalez.dev

Julian Gonzalez's product design case studies: MySituation, Metronome Online and BlockBarking, in English and Spanish. A static site in the Ember look of jgonzalez.dev.

## Build

```sh
pip install jinja2==3.1.6
python3 build.py        # writes dist/: English at the root, Spanish under es/
python3 -m http.server -d dist 8000
```

- All words live in `content.py`, one block per page and language. The audience chart reads `data/niches.json` (scores) and `data/niches_text.json` (English and Spanish labels).
- `templates/` holds the 3 page templates. `assets/site.css` and `assets/site.js` carry the look and the behaviour, with no dependencies.
- Every figure traces to a source in the claims ledger kept in the SmartVault (`_scratch/2026-12-02-design-portfolio-claims-ledger.md`). Change a claim there before changing it here.
- The Spanish pages say they were translated with AI help. Change that line in `content.py` (`COMMON["es"]["notice"]`) once the Spanish has been reviewed.

## Deploy to design.jgonzalez.dev

1. Create a GitHub repository (for example `jgonzalezd/design-portfolio`) and push this one to its `main` branch.
2. In the repository, open Settings → Pages and set Source to "GitHub Actions". The workflow in `.github/workflows/pages.yml` builds and deploys on every push to `main`.
3. In Settings → Pages, set Custom domain to `design.jgonzalez.dev`. A workflow deploy ignores the `CNAME` file, so the setting is what counts.
4. At the DNS provider for jgonzalez.dev, add a CNAME record: name `design`, value `jgonzalezd.github.io`.
5. Once the certificate is issued, tick "Enforce HTTPS".
