import type { OpenSourceProject } from './types'

const mcpsh: OpenSourceProject = {
  id: 'mcpsh',
  name: 'mcpsh',
  repo: 'davidemaggi/mcpsh',
  icon: '/projects/mcpsh/icon.svg',
  accent: ['#ea580c', '#1c1917'],
  category: { en: 'AI agents', it: 'Agenti AI' },
  tagline: {
    en: 'Every MCP server, one shell command away.',
    it: 'Ogni server MCP, a un comando di shell di distanza.',
  },
  description: {
    en: 'Turns the tools of any Model Context Protocol server into plain CLI commands, so Claude Code, Codex, GitHub Copilot (and you) can use them with nothing but a shell. One binary, configured once, and agents discover tools on demand instead of loading every schema into the context window.',
    it: 'Trasforma i tool di qualsiasi server Model Context Protocol in normali comandi CLI, così Claude Code, Codex, GitHub Copilot (e tu) li usano con una semplice shell. Un unico binario, configurato una volta, e gli agenti scoprono i tool quando servono invece di caricare ogni schema nella context window.',
  },
  features: {
    en: [
      'Zero runtime: one static binary for Linux, macOS and Windows',
      'Context-friendly: list servers, then tools, then a tool’s --help, only when needed',
      'Real CLI flags generated from JSON Schema, validated before the call',
      'Same mcpServers format as Claude Desktop and .mcp.json, with mcpsh import',
      'Warm sessions: a background daemon keeps slow npx servers running between calls',
      'Secure by default: secrets in env vars, project servers need approval, destructive tools need --yes',
    ],
    it: [
      'Zero runtime: un unico binario statico per Linux, macOS e Windows',
      'Rispetta la context window: server, poi tool, poi --help del tool, solo quando serve',
      'Flag CLI vere generate dal JSON Schema e validate prima della chiamata',
      'Stesso formato mcpServers di Claude Desktop e .mcp.json, con mcpsh import',
      'Sessioni calde: un daemon in background tiene vivi tra una chiamata e l’altra i server npx più lenti',
      'Sicuro di default: segreti nelle variabili d’ambiente, server di progetto da approvare, tool distruttivi con --yes',
    ],
  },
  stack: ['Go', 'MCP', 'Agent Skills'],
  platforms: ['macos', 'windows', 'linux'],
  license: 'MIT',
  install: [
    'brew install --cask davidemaggi/tap/mcpsh',
    'winget install DavideMaggi.mcpsh',
    'npm install -g @davidemaggi/mcpsh',
  ],
}

export default mcpsh
