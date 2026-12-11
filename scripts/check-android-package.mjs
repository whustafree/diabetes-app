// Verifica que el nombre de paquete de Android sea consistente en todas partes.
// Un desajuste entre applicationId y el package de MainActivity provoca
// ClassNotFoundException en tiempo de ejecución (la app instala pero no abre).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = (p) => readFileSync(join(root, p), 'utf8');

const appId = read('capacitor.config.ts').match(/appId:\s*['"]([^'"]+)['"]/)?.[1];
const gradleId = read('android/app/build.gradle').match(/applicationId\s+["']([^"']+)["']/)?.[1];
const manifest = read('android/app/src/main/AndroidManifest.xml');
const activity = manifest.match(/android:name="\.([\w.]+)"/)?.[1];

const javaDir = join(root, 'android/app/src/main/java');
const javaFiles = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (entry.endsWith('.java')) javaFiles.push(path);
  }
};
walk(javaDir);

const errors = [];
if (!appId) errors.push('No se pudo leer appId de capacitor.config.ts');
if (appId !== gradleId) errors.push(`appId (${appId}) != applicationId de Gradle (${gradleId})`);
if (!activity) errors.push('No se encontró la actividad del manifest');

for (const file of javaFiles) {
  const source = readFileSync(file, 'utf8');
  const pkg = source.match(/^package\s+([\w.]+);/m)?.[1];
  const expected = activity?.includes('.')
    ? `${appId}.${activity.split('.').slice(0, -1).join('.')}`
    : appId;
  if (pkg !== expected) {
    errors.push(`${file.replace(root + '/', '')}: package "${pkg}" != "${expected}"`);
  }
}

if (errors.length) {
  console.error('❌ Desajuste de paquete Android:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`✅ Paquete Android consistente: ${appId}.${activity}`);
