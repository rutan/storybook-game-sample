// src/assets 以下のファイルをもとに src/assets/_assets.gen.ts を生成するスクリプト
// pnpm run gen:assets - 実行
// pnpm run watch:assets - ファイルの変更を監視して自動生成

/*
# 生成されるファイルは以下のようなイメージ

```ts
import hogeImage from './img/hoge.png?url';
import sub_fugaPoko from './img/sub/fuga_poko.svg?url';
import bgm_sampleAudioOgg from './audio/bgm/sample.ogg?url';
import bgm_sampleAudioAac from './audio/bgm/sample.aac?url';

export {
  hogeImage,
  sub_fugaPoko,
  bgm_sampleAudioOgg,
  bgm_sampleAudioAac,
};
```

- 監視対象のディレクトリ以下のファイルをすべてインポートして export する
- 名前は、ディレクトリ名 + ファイル名から命名する
  - ディレクトリ部分は _ に置換 (path/to/file.png -> path_to_file)
  - ファイル名の _ はキャメルケースに変換 (hoge_fuga.png -> hogeFuga)
- 拡張子は監視設定の trimExtension が true の場合は除外する (hoge.png -> hoge)
*/

import { mkdir, readdir, readFile, stat, watch, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { basename, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');

// 監視対象のディレクトリ
const TARGET_ASSETS_DIR_CONFIG = [
  {
    path: join(PROJECT_ROOT, 'src/assets/img'),
    trimExtension: true, // 拡張子を名前から除外するか
  },
  {
    path: join(PROJECT_ROOT, 'src/assets/audio'),
    trimExtension: false,
  },
  {
    path: join(PROJECT_ROOT, 'src/assets/fonts'),
    trimExtension: false,
  },
];

// 生成されるファイルのパス
const GENERATED_FILE = join(PROJECT_ROOT, 'src/assets/_assets.gen.ts');

type TargetAssetsDirConfig = (typeof TARGET_ASSETS_DIR_CONFIG)[number];

type AssetImport = {
  importName: string;
  importPath: string;
};

const WATCH_MODE = process.argv.includes('--watch');
const IGNORE_FILE_NAMES = new Set(['.DS_Store', 'Thumbs.db']);
const IGNORE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.d.ts']);
const WATCH_DEBOUNCE_MS = 100;

async function main() {
  await generateAssetsFile();

  if (!WATCH_MODE) {
    return;
  }

  console.log('[generateAssets] watch mode');
  await watchAndRegenerate();
}

async function generateAssetsFile() {
  const assets = await collectAllAssets();
  const generated = buildGeneratedFileContent(assets);

  await mkdir(join(PROJECT_ROOT, 'src/assets'), { recursive: true });

  const previous = await readGeneratedFileIfExists();
  if (previous === generated) {
    console.log('[generateAssets] no changes');
    return;
  }

  await writeFile(GENERATED_FILE, generated, 'utf8');
  console.log(`[generateAssets] updated: ${relative(PROJECT_ROOT, GENERATED_FILE)}`);
}

async function collectAllAssets() {
  const assets = await Promise.all(TARGET_ASSETS_DIR_CONFIG.map(async (config) => collectAssets(config, config.path)));
  const flattened = assets.flat().sort((a, b) => a.importName.localeCompare(b.importName));

  validateDuplicateImportNames(flattened);
  return flattened;
}

async function collectAssets(config: TargetAssetsDirConfig, currentDir: string): Promise<AssetImport[]> {
  let entries;
  try {
    entries = await readdir(currentDir, { withFileTypes: true });
  } catch (error) {
    if (isNotFoundError(error)) {
      return [];
    }
    throw error;
  }

  const assets = await Promise.all(
    entries
      .filter((entry) => !shouldIgnoreEntry(entry.name))
      .map(async (entry) => {
        const fullPath = join(currentDir, entry.name);

        if (entry.isDirectory()) {
          return collectAssets(config, fullPath);
        }

        if (!entry.isFile()) {
          return [];
        }

        return [createAssetImport(config, fullPath)];
      }),
  );

  return assets.flat();
}

function createAssetImport(config: TargetAssetsDirConfig, fullPath: string): AssetImport {
  const assetRelativePath = relative(join(PROJECT_ROOT, 'src/assets'), fullPath).replaceAll('\\', '/');
  const importPath = `./${assetRelativePath}?url`;
  const importName = createImportName(relative(config.path, fullPath), config.trimExtension);

  return {
    importName,
    importPath,
  };
}

function createImportName(relativePath: string, trimExtension: boolean) {
  const normalized = relativePath.replaceAll('\\', '/');
  const segments = normalized.split('/');
  const fileName = segments.pop();

  if (!fileName) {
    throw new Error(`invalid asset path: ${relativePath}`);
  }

  const baseName = trimExtension ? basename(fileName, extname(fileName)) : fileName;
  const fileStem = trimExtension ? baseName : fileName.replaceAll('.', '_');
  const directoryPrefix = segments.map(normalizeSegment).filter(Boolean).join('_');
  const fileIdentifier = snakeToCamel(normalizeSegment(fileStem));

  return directoryPrefix ? `${directoryPrefix}_${fileIdentifier}` : fileIdentifier;
}

function normalizeSegment(value: string) {
  return value
    .replaceAll(/[^a-zA-Z0-9_]+/g, '_')
    .replaceAll(/_+/g, '_')
    .replaceAll(/^_+|_+$/g, '');
}

function snakeToCamel(value: string) {
  return value.replaceAll(/_+([a-zA-Z0-9])/g, (_, char: string) => char.toUpperCase());
}

function buildGeneratedFileContent(assets: AssetImport[]) {
  const lines = [
    '// This file is auto-generated by scripts/generateAssets.ts',
    '',
    ...assets.map((asset) => `import ${asset.importName} from '${asset.importPath}';`),
    '',
    'export {',
    ...assets.map((asset) => `  ${asset.importName},`),
    '};',
    '',
  ];

  return lines.join('\n');
}

function validateDuplicateImportNames(assets: AssetImport[]) {
  const importPathByName = new Map<string, string>();

  for (const asset of assets) {
    const previous = importPathByName.get(asset.importName);
    if (previous) {
      throw new Error(
        `duplicate import name "${asset.importName}" generated from "${previous}" and "${asset.importPath}"`,
      );
    }
    importPathByName.set(asset.importName, asset.importPath);
  }
}

function shouldIgnoreEntry(name: string) {
  if (IGNORE_FILE_NAMES.has(name)) {
    return true;
  }

  if (name.startsWith('.')) {
    return true;
  }

  if (name.includes(':')) {
    return true;
  }

  return IGNORE_EXTENSIONS.has(extname(name));
}

async function readGeneratedFileIfExists() {
  try {
    return await readFile(GENERATED_FILE, 'utf8');
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

async function watchAndRegenerate() {
  const watchers = new Map<string, AsyncIterableIterator<any>>();
  let timeoutId: NodeJS.Timeout | null = null;
  let generation = Promise.resolve();

  const scheduleGenerate = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      generation = generation
        .then(async () => {
          await refreshWatchers();
          await generateAssetsFile();
        })
        .catch((error) => {
          console.error('[generateAssets] failed:', error);
        });
    }, WATCH_DEBOUNCE_MS);
  };

  const startWatcher = async (dirPath: string) => {
    if (watchers.has(dirPath)) {
      return;
    }

    const watcher = watch(dirPath);
    watchers.set(dirPath, watcher);

    void (async () => {
      try {
        for await (const _event of watcher) {
          scheduleGenerate();
        }
      } catch (error) {
        if (isNotFoundError(error)) {
          watchers.delete(dirPath);
          scheduleGenerate();
          return;
        }
        console.error(`[generateAssets] watch error: ${relative(PROJECT_ROOT, dirPath)}`, error);
      }
    })();
  };

  const refreshWatchers = async () => {
    const nextDirs = new Set<string>();

    for (const config of TARGET_ASSETS_DIR_CONFIG) {
      const dirs = await collectDirectories(config.path);
      for (const dir of dirs) {
        nextDirs.add(dir);
      }
    }

    await Promise.all([...nextDirs].map((dir) => startWatcher(dir)));

    for (const [dir, watcher] of watchers) {
      if (nextDirs.has(dir)) {
        continue;
      }
      await watcher.return?.();
      watchers.delete(dir);
    }
  };

  await refreshWatchers();
  await new Promise(() => {});
}

async function collectDirectories(rootDir: string): Promise<string[]> {
  const directories = [rootDir];

  let rootStats;
  try {
    rootStats = await stat(rootDir);
  } catch (error) {
    if (isNotFoundError(error)) {
      return [];
    }
    throw error;
  }

  if (!rootStats.isDirectory()) {
    return [];
  }

  const entries = await readdir(rootDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || shouldIgnoreEntry(entry.name)) {
      continue;
    }
    directories.push(...(await collectDirectories(join(rootDir, entry.name))));
  }

  return directories;
}

function isNotFoundError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

main().catch((error) => {
  console.error('[generateAssets] fatal:', error);
  process.exitCode = 1;
});
