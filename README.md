# Smart Ferti — GitHub Pages version

## Publish the website
1. Create a GitHub repository.
2. Upload `index.html`, `logo-mark.png`, and this `README.md` to the repository root (keep the logo file beside `index.html`).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site.

## What works in this static version
- Responsive HTML/CSS/JavaScript interface.
- Crop selection/search for the 30 crops in the source.
- English, Telugu and Hindi interface text.
- Manual soil values and illustrative fertiliser calculations.
- Fertiliser cost estimate and schedule display.
- Text-to-speech and speech crop search where the browser supports them.
- Live weather lookup using Open-Meteo (requires internet access).
- Local browser storage for demo accounts and saved settings.

## Important limitations
- Plant disease AI analysis is not connected. The photo can be selected and previewed, but this static website does not diagnose it. A secure backend and an AI image service are needed for that.
- Soil-card photo OCR is not implemented; enter the values manually.
- Dealer names and map distances are sample/demo data, not live nearby shops.
- Login and data are stored only in the current browser. They are not secure production authentication and do not sync across devices. Do not use real passwords or sensitive farmer data. The demo admin account in the original logic is not suitable for a public production site.
- The schedule is shown when the website is opened; it does not deliver reliable background notifications when the browser is closed.
- Fertiliser quantities are illustrative demo calculations. Confirm actual recommendations with a qualified local agriculture officer or soil-testing service before use.

No build tools, React, Node.js server, or Python server are required to publish this static version.
