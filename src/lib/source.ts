import { getCollection } from 'astro:content';
import { loader } from 'fumadocs-core/source';
import { toFumadocsSource } from '@fumadocs/astro/source';

// Each section is a folder under content/, and its name starts the URLs of its pages.
export const sections = {
  docs: toFumadocsSource(await getCollection('docs'), await getCollection('meta'), { baseDir: 'docs' }),
  gpu: toFumadocsSource(await getCollection('gpu'), await getCollection('gpuMeta'), { baseDir: 'gpu-passthrough' }),
};

export const source = loader({ baseUrl: '/', source: sections });
