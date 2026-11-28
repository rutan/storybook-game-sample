// resources/packs 以下の各ディレクトリ内の画像をもとに
// テクスチャアトラスを作成するスクリプト
// pnpm run gen:packs - 実行

// # イメージ例
// 元のディレクトリ
// - resources/packs/sample/block.png
// - resources/packs/sample/wall.png
// - resources/packs/sample/character/hero.png
//
// 生成されるファイル
// - src/assets/img/packs/sample.png
// - src/assets/packs/sample.json

import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packAsync, type TexturePackerOptions } from 'free-tex-packer-core';
import sharp from 'sharp';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');

const SOURCE_PACKS_DIR = join(PROJECT_ROOT, 'resources/packs');
const OUTPUT_IMAGE_DIR = join(PROJECT_ROOT, 'src/assets/img/packs');
const OUTPUT_META_DIR = join(PROJECT_ROOT, 'src/assets/packs');
const OUTPUT_INDEX_FILE = join(OUTPUT_META_DIR, 'index.ts');

const DEFAULT_MAX_SIZE = 4096;
const DEFAULT_PADDING = 2;
const DEFAULT_EXTRUDE = 0;
const IGNORE_FILE_NAMES = new Set(['.DS_Store', 'Thumbs.db']);

type SourcePack = {
  name: string;
  path: string;
  images: SourcePackImage[];
};

type SourcePackImage = {
  frameName: string;
  relativePath: string;
  path: string;
  contents: Buffer;
};

type PackedFrame = {
  frame: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  rotated: boolean;
  trimmed: boolean;
  sourceSize: {
    w: number;
    h: number;
  };
};

type PackerJson = {
  frames: Record<string, PackedFrame>;
  meta: {
    image: string;
    size: {
      w: number;
      h: number;
    };
  };
};

type PackMeta = {
  image: {
    width: number;
    height: number;
  };
  frames: Record<string, PackFrameMeta>;
};

type PackFrameMeta = {
  frame: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  source: {
    width: number;
    height: number;
  };
};

async function main() {
  const packs = await collectSourcePacks();

  await mkdir(OUTPUT_IMAGE_DIR, { recursive: true });
  await mkdir(OUTPUT_META_DIR, { recursive: true });

  for (const pack of packs) {
    await generatePack(pack);
  }

  await writeFile(OUTPUT_INDEX_FILE, buildPackIndexFile(packs), 'utf8');

  if (packs.length === 0) {
    console.log('[generatePacks] no packs found');
    return;
  }

  console.log(`[generatePacks] updated ${packs.length} pack(s)`);
}

async function collectSourcePacks(): Promise<SourcePack[]> {
  let sourceStats;
  try {
    sourceStats = await stat(SOURCE_PACKS_DIR);
  } catch (error) {
    if (isNotFoundError(error)) {
      return [];
    }
    throw error;
  }

  if (!sourceStats.isDirectory()) {
    throw new Error(`packs source is not a directory: ${relative(PROJECT_ROOT, SOURCE_PACKS_DIR)}`);
  }

  const entries = await readdir(SOURCE_PACKS_DIR, { withFileTypes: true });
  const packs = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory() && !shouldIgnoreEntry(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(async (entry) => {
        const packPath = join(SOURCE_PACKS_DIR, entry.name);
        const images = await collectPackImages(packPath, packPath);
        if (images.length === 0) {
          throw new Error(`pack has no PNG or SVG files: ${relative(PROJECT_ROOT, packPath)}`);
        }

        validatePackName(entry.name);
        validateDuplicateFrameNames(entry.name, images);

        return {
          name: entry.name,
          path: packPath,
          images,
        };
      }),
  );

  return packs;
}

async function collectPackImages(packPath: string, currentDir: string): Promise<SourcePackImage[]> {
  const entries = await readdir(currentDir, { withFileTypes: true });
  const images = await Promise.all(
    entries
      .filter((entry) => !shouldIgnoreEntry(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(async (entry) => {
        const path = join(currentDir, entry.name);

        if (entry.isDirectory()) {
          return collectPackImages(packPath, path);
        }

        const extension = extname(entry.name).toLowerCase();
        if (!entry.isFile() || !['.png', '.jpg', '.svg'].includes(extension)) {
          return [];
        }

        const relativePath = relative(packPath, path).replaceAll('\\', '/');
        return [
          {
            frameName: removeExtension(relativePath),
            relativePath,
            path,
            contents: extension === '.svg' ? await sharp(path).png().toBuffer() : await readFile(path),
          },
        ];
      }),
  );

  return images.flat();
}

async function generatePack(pack: SourcePack) {
  const packerOptions = {
    textureName: pack.name,
    width: DEFAULT_MAX_SIZE,
    height: DEFAULT_MAX_SIZE,
    fixedSize: false,
    powerOfTwo: false,
    padding: DEFAULT_PADDING,
    extrude: DEFAULT_EXTRUDE,
    allowRotation: false,
    detectIdentical: false,
    allowTrim: false,
    alphaThreshold: 1,
    removeFileExtension: true,
    prependFolderName: true,
    exporter: 'JsonHash' as TexturePackerOptions['exporter'],
    packer: 'OptimalPacker' as TexturePackerOptions['packer'],
  } satisfies TexturePackerOptions;

  const files = await packAsync(
    pack.images.map((image) => ({
      path: image.relativePath,
      contents: image.contents,
    })),
    packerOptions,
  );

  const imageFile = files.find((file) => file.name === `${pack.name}.png`);
  const jsonFile = files.find((file) => file.name === `${pack.name}.json`);
  if (!imageFile || !jsonFile) {
    throw new Error(`texture packer did not generate expected files for pack: ${pack.name}`);
  }

  const packerJson = JSON.parse(jsonFile.buffer.toString('utf8')) as PackerJson;
  const meta = buildPackMeta(pack, packerJson);
  const outputImagePath = join(OUTPUT_IMAGE_DIR, `${pack.name}.png`);
  const outputMetaPath = join(OUTPUT_META_DIR, `${pack.name}.json`);

  await writeFile(outputImagePath, imageFile.buffer);
  await writeFile(outputMetaPath, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

  console.log(`[generatePacks] image: ${relative(PROJECT_ROOT, outputImagePath)}`);
  console.log(`[generatePacks] meta: ${relative(PROJECT_ROOT, outputMetaPath)}`);
}

function buildPackMeta(pack: SourcePack, packerJson: PackerJson): PackMeta {
  const frames: Record<string, PackFrameMeta> = {};

  for (const image of pack.images) {
    const packed = packerJson.frames[image.frameName];
    if (!packed) {
      throw new Error(`missing packed frame: ${pack.name}/${image.frameName}`);
    }
    if (packed.rotated) {
      throw new Error(`rotated frames are not supported: ${pack.name}/${image.frameName}`);
    }
    if (packed.trimmed) {
      throw new Error(`trimmed frames are not supported: ${pack.name}/${image.frameName}`);
    }

    frames[image.frameName] = {
      frame: {
        x: packed.frame.x,
        y: packed.frame.y,
        width: packed.frame.w,
        height: packed.frame.h,
      },
      source: {
        width: packed.sourceSize.w,
        height: packed.sourceSize.h,
      },
    };
  }

  return {
    image: {
      width: packerJson.meta.size.w,
      height: packerJson.meta.size.h,
    },
    frames,
  };
}

function buildPackIndexFile(packs: SourcePack[]) {
  const lines = [
    '// This file is auto-generated by scripts/generatePacks.ts',
    '',
    ...packs.map((pack) => `import ${createPackImportName(pack.name)} from './${pack.name}.json';`),
    '',
    'export {',
    ...packs.map((pack) => `  ${createPackImportName(pack.name)},`),
    '};',
    '',
    'export const packMetas = {',
    ...packs.map((pack) => `  ${formatObjectKey(pack.name)}: ${createPackImportName(pack.name)},`),
    '} as const;',
    '',
    'export type PackName = keyof typeof packMetas;',
    'export type PackMeta = (typeof packMetas)[PackName];',
    '',
  ];

  return lines.join('\n');
}

function createPackImportName(packName: string) {
  const identifier = snakeToCamel(normalizeSegment(packName));
  if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(identifier)) {
    return `${identifier}PackMeta`;
  }
  return `pack_${identifier}PackMeta`;
}

function removeExtension(path: string) {
  const extension = extname(path);
  return extension ? path.slice(0, -extension.length) : path;
}

function validatePackName(name: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
    throw new Error(`invalid pack directory name: ${name}`);
  }
}

function validateDuplicateFrameNames(packName: string, images: SourcePackImage[]) {
  const pathsByFrameName = new Map<string, string>();

  for (const image of images) {
    const previous = pathsByFrameName.get(image.frameName);
    if (previous) {
      throw new Error(`duplicate frame name in ${packName}: ${previous} and ${image.relativePath}`);
    }
    pathsByFrameName.set(image.frameName, image.relativePath);
  }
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

function formatObjectKey(key: string) {
  if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)) {
    return key;
  }
  return `'${key.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

function shouldIgnoreEntry(name: string) {
  if (IGNORE_FILE_NAMES.has(name)) {
    return true;
  }

  return name.startsWith('.') || name.includes(':');
}

function isNotFoundError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
