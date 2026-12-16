import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'

// reads id, title and description out of src/data/milestones.ts so the scripts share one list
const file = fileURLToPath(new URL('../src/data/milestones.ts', import.meta.url))
const re = /id: "([^"]+)",\s+noun: "[^"]*",\s+title: "([^"]+)",\s+description:\s+"([^"]+)"/g

export const milestones = [...readFileSync(file, 'utf8').matchAll(re)].map(
  ([, id, title, description]) => ({ id, title, description }),
)
