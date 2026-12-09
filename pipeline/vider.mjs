// Repartir de zéro : vide la base et le décompte des coûts (les documents restent).
// Lancer : npm run pipeline:vider
import { rmSync } from 'node:fs'
import path from 'node:path'
import { ICI } from './outils.mjs'
for (const f of ['base.sqlite', 'couts.jsonl']) rmSync(path.join(ICI, f), { force: true })
console.log('\n  Base et coûts vidés. Les documents sont toujours là.\n')
