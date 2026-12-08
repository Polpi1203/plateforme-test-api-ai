// Deux petites aides partagées par les exemples.

// Lit la clé dans la variable OPENAI_API_KEY, ou dans le fichier .env du labo.
import { existsSync, readFileSync } from 'node:fs'

export function lireCle() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY
  const env = new URL('../.env', import.meta.url)
  if (existsSync(env)) {
    const m = readFileSync(env, 'utf8').match(/^\s*OPENAI_API_KEY\s*=\s*['"]?([^'"\s]+)/m)
    if (m) return m[1]
  }
  console.error('Pas de clé. Copiez .env.exemple en .env et collez-y la clé (OPENAI_API_KEY=sk-...).')
  process.exit(1)
}

// Le texte écrit par le modèle : dans la réponse, il est rangé dans
// output → l'élément de type « message » → content → « output_text ».
export function texteDe(reponse) {
  return reponse.output
    .filter((x) => x.type === 'message')
    .flatMap((x) => x.content)
    .filter((c) => c.type === 'output_text')
    .map((c) => c.text)
    .join('\n')
}
