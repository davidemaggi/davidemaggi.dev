import type { OpenSourceProject } from './types'

const tolarix: OpenSourceProject = {
  id: 'tolarix',
  name: 'Tolarix',
  repo: 'davidemaggi/Tolarix',
  icon: '/projects/tolarix/icon.svg',
  accent: ['#0f766e', '#042f2e'],
  category: { en: 'Documentation', it: 'Documentazione' },
  tagline: {
    en: 'One wiki to write in. Every wiki stays up to date.',
    it: 'Un solo wiki in cui scrivere. Tutti gli altri restano aggiornati.',
  },
  description: {
    en: 'Mirrors your Master wiki into Azure DevOps, Confluence and Obsidian, links, images and attachments included, on a schedule or with one click. Write once: every Mirror keeps the same pages, the same hierarchy and working links, converted to each wiki’s own format. Runs as a Docker web app, a desktop app or a CLI.',
    it: 'Replica il tuo wiki Master su Azure DevOps, Confluence e Obsidian, link, immagini e allegati compresi, a orari programmati o con un clic. Scrivi una volta: ogni Mirror ha le stesse pagine, la stessa gerarchia e link funzionanti, convertiti nel formato di ciascun wiki. Gira come web app Docker, app desktop o CLI.',
  },
  features: {
    en: [
      'One-way, predictable sync: Master to Mirrors, no merge conflicts',
      'Format-aware conversion of callouts, Mermaid, tables and task lists, with graceful fallbacks',
      'Internal links and images rewritten for every Mirror',
      'Incremental: only changed pages are touched, renames are real moves',
      'Dry-run first, and schedules like “every weekday at 07:30, Europe/Rome”',
      'draw.io diagrams stay editable and show up as PNGs; secrets encrypted at rest',
    ],
    it: [
      'Sync a senso unico e prevedibile: dal Master ai Mirror, senza conflitti di merge',
      'Conversione consapevole del formato per callout, Mermaid, tabelle e task list, con fallback puliti',
      'Link interni e immagini riscritti per ogni Mirror',
      'Incrementale: tocca solo le pagine cambiate, e i rename sono spostamenti veri',
      'Prima il dry-run, e pianificazioni tipo “ogni giorno feriale alle 07:30, Europe/Rome”',
      'I diagrammi draw.io restano modificabili e compaiono come PNG; segreti cifrati a riposo',
    ],
  },
  stack: ['Go', 'react', 'SQLite', 'Tauri', 'docker'],
  platforms: ['docker', 'macos', 'windows', 'linux'],
  license: 'GPL-3.0',
  install: ['docker run -d --name tolarix -p 8080:8080 -v tolarix-data:/data ghcr.io/davidemaggi/tolarix:1'],
  downloadUrl: 'https://github.com/davidemaggi/Tolarix#-install',
}

export default tolarix
