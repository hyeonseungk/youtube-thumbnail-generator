import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_PERSON_IMAGE_DIR = "default-person-image";
const MIME_BY_EXTENSION = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
]);

export type DefaultPersonImage = {
  buffer: Buffer;
  name: string;
  type: string;
};

export async function getDefaultPersonImage(): Promise<DefaultPersonImage> {
  const directory = path.join(process.cwd(), DEFAULT_PERSON_IMAGE_DIR);
  const entries = await readdir(directory, { withFileTypes: true });
  const imageNames = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => MIME_BY_EXTENSION.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b));

  if (imageNames.length === 0) {
    throw new Error(`No default person image found in ${DEFAULT_PERSON_IMAGE_DIR}.`);
  }

  if (imageNames.length > 1) {
    throw new Error(
      `Expected one default person image in ${DEFAULT_PERSON_IMAGE_DIR}, found ${imageNames.length}.`,
    );
  }

  const name = imageNames[0];
  const extension = path.extname(name).toLowerCase();
  const type = MIME_BY_EXTENSION.get(extension);

  if (!type) {
    throw new Error(`Unsupported default person image type: ${extension}`);
  }

  return {
    buffer: await readFile(path.join(directory, name)),
    name,
    type,
  };
}
