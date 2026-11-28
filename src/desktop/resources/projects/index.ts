import hodor from './hodor'
import queueCumber from './queuecumber'
import kamino from './kamino'
import conrad from './conrad'
import spellbook from './spellbook'
import mcpsh from './mcpsh'
import tolarix from './tolarix'
import type { OpenSourceProject } from './types'

/**
 * Projects shown in the App Store, in display order.
 * To add one: create `<id>.ts` next to this file, drop its icon in `public/projects/<id>/` and list it here.
 */
export const OPEN_SOURCE_PROJECTS: readonly OpenSourceProject[] = [hodor, queueCumber, kamino, conrad, spellbook, mcpsh, tolarix]

export const getProjectById = (id: string) => OPEN_SOURCE_PROJECTS.find((project) => project.id === id) ?? null
