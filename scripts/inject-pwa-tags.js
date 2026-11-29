const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run expo export --platform web first.');
  process.exit(1);
}

// 1. Copy MaterialIcons.ttf to a clean /fonts/ path so Netlify never drops node_modules paths
const fontSrc = path.join(
  rootDir,
  'node_modules',
  '@expo',
  'vector-icons',
  'build',
  'vendor',
  'react-native-vector-icons',
  'Fonts',
  'MaterialIcons.ttf'
);
const distFontsDir = path.join(distDir, 'fonts');
if (fs.existsSync(fontSrc)) {
  fs.mkdirSync(distFontsDir, { recursive: true });
  fs.copyFileSync(fontSrc, path.join(distFontsDir, 'MaterialIcons.ttf'));
  console.log('Copied MaterialIcons.ttf to dist/fonts/MaterialIcons.ttf');
}

// 2. Patch exported web JS bundle so expo-font loads /fonts/MaterialIcons.ttf instead of /assets/node_modules/...
const webJsDir = path.join(distDir, '_expo', 'static', 'js', 'web');
if (fs.existsSync(webJsDir)) {
  for (const file of fs.readdirSync(webJsDir)) {
    if (!file.endsWith('.js')) continue;
    const jsPath = path.join(webJsDir, file);
    const original = fs.readFileSync(jsPath, 'utf8');
    const patched = original.replace(
      /\/assets\/node_modules\/@expo\/vector-icons\/build\/vendor\/react-native-vector-icons\/Fonts\/MaterialIcons\.[a-f0-9]+\.ttf/g,
      '/fonts/MaterialIcons.ttf'
    );
    if (patched !== original) {
      fs.writeFileSync(jsPath, patched, 'utf8');
      console.log(`Patched MaterialIcons font path in ${file}`);
    }
  }
}

// 3. Inject iOS PWA meta tags + @font-face into dist/index.html
let html = fs.readFileSync(indexPath, 'utf8');

const pwaHeadTags = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="ClassFlow" />
    <meta name="theme-color" content="#FFFFFF" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.json" />
    <style id="material-icons-font">
      @font-face {
        font-family: 'material';
        src: url('/fonts/MaterialIcons.ttf') format('truetype');
        font-display: block;
      }
      @font-face {
        font-family: 'MaterialIcons';
        src: url('/fonts/MaterialIcons.ttf') format('truetype');
        font-display: block;
      }
    </style>
`;

if (!html.includes('material-icons-font')) {
  html = html.replace('</head>', `${pwaHeadTags}  </head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Injected iOS PWA meta tags & MaterialIcons @font-face into dist/index.html');
} else {
  console.log('PWA & font tags already present.');
}
