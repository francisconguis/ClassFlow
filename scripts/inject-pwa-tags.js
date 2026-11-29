const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run expo export --platform web first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

const pwaHeadTags = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="Classroom" />
    <meta name="theme-color" content="#FFFFFF" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.json" />
`;

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `${pwaHeadTags}  </head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Injected iOS PWA meta tags into dist/index.html');
} else {
  console.log('iOS PWA meta tags already present.');
}
