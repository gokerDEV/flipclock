import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface RegistryTarget {
  ecosystem: 'coss' | 'shadcn' | 'spectrum';
  title: string;
  description: string;
  dependencies: string[];
  registryDependencies: string[];
  componentSource: string;
}

const HOOK_PATH = 'registry/shared/use-flip-clock.ts';
const hookContent = readFileSync(HOOK_PATH, 'utf8');

const TARGETS: RegistryTarget[] = [
  {
    ecosystem: 'coss',
    title: 'flipclock (coss ui)',
    description:
      'Accessible mechanical split-flap clock, countdown, and stopwatch for coss ui (Base UI + Tailwind CSS) with classic-2012, modern, and minimal themes.',
    dependencies: ['lucide-react'],
    registryDependencies: ['button'],
    componentSource: 'registry/coss/flip-clock.tsx',
  },
  {
    ecosystem: 'shadcn',
    title: 'flipclock (shadcn/ui)',
    description:
      'Accessible mechanical split-flap clock, countdown, and stopwatch for shadcn/ui (Base UI + Tailwind CSS) with classic-2012, modern, and minimal themes.',
    dependencies: ['lucide-react'],
    registryDependencies: ['button'],
    componentSource: 'registry/shadcn/flip-clock.tsx',
  },
  {
    ecosystem: 'spectrum',
    title: 'flipclock (React Spectrum 2)',
    description:
      'Accessible mechanical split-flap clock, countdown, and stopwatch for Adobe React Spectrum 2 (@react-spectrum/s2) with Button variant="premium".',
    dependencies: ['@react-spectrum/s2'],
    registryDependencies: [],
    componentSource: 'registry/spectrum/flip-clock.tsx',
  },
];

const OUT_ROOTS = ['r', 'dist-demo/r'];

const manifestItems = TARGETS.map((target) => {
  const componentContent = readFileSync(target.componentSource, 'utf8');
  const item = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: 'flipclock',
    type: 'registry:component',
    title: target.title,
    author: 'goker <https://ui.goker.dev>',
    description: target.description,
    dependencies: target.dependencies,
    registryDependencies: target.registryDependencies,
    files: [
      {
        path: 'hooks/use-flip-clock.ts',
        type: 'registry:hook',
        target: 'hooks/use-flip-clock.ts',
        content: hookContent,
      },
      {
        path: 'components/flip-clock.tsx',
        type: 'registry:component',
        target: 'components/flip-clock.tsx',
        content: componentContent,
      },
    ],
  };

  for (const root of OUT_ROOTS) {
    const dir = join(root, target.ecosystem);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'flipclock.json'), JSON.stringify(item, null, 2));
  }

  return {
    name: `flipclock-${target.ecosystem}`,
    type: 'registry:component',
    title: target.title,
    description: target.description,
    path: `r/${target.ecosystem}/flipclock.json`,
  };
});

const registryIndex = {
  $schema: 'https://ui.shadcn.com/schema/registry.json',
  name: 'goker-ui',
  homepage: 'https://ui.goker.dev',
  items: manifestItems,
};

for (const root of OUT_ROOTS) {
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'registry.json'), JSON.stringify(registryIndex, null, 2));
}

console.log('Generated static registry JSON files in r/ and dist-demo/r/.');
