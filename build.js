import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('Installing client dependencies...');
execSync('npm install --prefix client', { stdio: 'inherit' });

console.log('Building client...');
execSync('npm run build --prefix client', { stdio: 'inherit' });

console.log('Generating Prisma Client...');
execSync('npx prisma generate', { stdio: 'inherit', cwd: path.join(process.cwd(), 'server') });

console.log('Copying build files to root public directory...');
const src = path.join(process.cwd(), 'client', 'dist');
const dest = path.join(process.cwd(), 'public');

if (fs.existsSync(dest)) {
  fs.rmSync(dest, { recursive: true, force: true });
}
fs.mkdirSync(dest, { recursive: true });

function copyFolderRecursiveSync(sources, target) {
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }

  if (fs.lstatSync(sources).isDirectory()) {
    const files = fs.readdirSync(sources);
    files.forEach((file) => {
      const curSource = path.join(sources, file);
      const curTarget = path.join(target, file);
      if (fs.lstatSync(curSource).isDirectory()) {
        copyFolderRecursiveSync(curSource, curTarget);
      } else {
        fs.copyFileSync(curSource, curTarget);
      }
    });
  }
}

copyFolderRecursiveSync(src, dest);
console.log('Build completed successfully!');
