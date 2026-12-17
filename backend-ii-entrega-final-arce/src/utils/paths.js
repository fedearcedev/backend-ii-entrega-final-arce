import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Carpeta src/ (este archivo vive en src/utils)
export const __dirname = join(dirname(fileURLToPath(import.meta.url)), '..');
