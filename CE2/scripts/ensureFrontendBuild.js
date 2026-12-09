const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '../..');
const distIndex = path.join(rootDir, 'FE', 'dist', 'index.html');

if (!fs.existsSync(distIndex)) {
  console.log('Building React frontend bundle (FE/dist missing)...');
  execSync('npm install --prefix FE && npm run build --prefix FE', {
    cwd: rootDir,
    stdio: 'inherit',
  });
}
