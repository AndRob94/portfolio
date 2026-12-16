# andrearob.vercel.app

Source code of my personal website and portfolio.

**[Visit the live site →](https://andrearob.vercel.app)**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![WebGL](https://img.shields.io/badge/WebGL-990000?logo=webgl&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

## Highlights

- **Single page, two languages**: Italian at `/` and English at `/en/`
- **No build step, no dependencies**: hand-written HTML, CSS and vanilla
  JavaScript
- **Opening sequence**: a line fills up with a percentage, then the amber hero
  card slides in from below, with a live clock for Rome
- **Animated WebGL background** on the 404 page
- **Horizontal project strip** with cards that stack on smaller screens, an
  accordion and a detail view for each project, driven by a JSON block in the
  page
- **SEO and AI-ready**: structured data, sitemap, robots.txt and
  [`llms.txt`](https://andrearob.vercel.app/llms.txt)
- Optimised media: WebP screenshots and MP4 recordings with WebP posters

## Structure

```text
.
├── index.html     Italian page (project data in the #projects-data JSON)
├── en/index.html  English page, same structure
├── 404.html       Not found page
├── styles.css     Palette, typography, header and menu, sections, project view
├── hero.css       Opening sequence and hero card
├── hero.js        Opening sequence, name reveal, Rome clock
├── works.css      Project strip
├── works.js       Project strip: horizontal scroll, stacking cards, accordion
├── main.js        Header and menu, reveal animations, project view, language
├── dune.js        Animated WebGL background
├── vercel.json    Headers for llms.txt and robots.txt
└── assets/        Icons, project screenshots (img/) and recordings (video/)
```

## Run locally

```bash
npx serve . -l 4173
# or
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Paths are absolute (`/styles.css`,
`/assets/...`), so serve the folder from its root.

## Deploy

It is a static folder, so any static host works. On Vercel:

```bash
npx vercel --prod
```

---

Code and content © Andrea Robbiani. All rights reserved.
