/** One-paragraph explanations shown by the "?" beside editor titles. */
export const capabilityHelp = {
  agents: {
    question: 'What is an agent?',
    text: 'An agent is a reusable setup for sessions: its model, instructions and security mode, and which tools, MCP servers, skills, hooks and rules it may use. Default applies when a session does not pick one.',
  },
  mcps: {
    question: 'What is an MCP server?',
    text: 'An MCP server connects Nubols to external tools through the Model Context Protocol. Its tools appear next to the built-in ones in sessions and agents that select it.',
  },
  skills: {
    question: 'What is a skill?',
    text: 'A skill is a procedure the agent loads only when it is relevant, such as a release checklist. Long instructions stay out of every turn until they are needed.',
  },
  rules: {
    question: 'What is a rule?',
    text: 'A rule is guidance added to the system prompt on every turn, such as "Run make test before finishing". Use rules for what the agent should always know.',
  },
  commands: {
    question: 'What is a command?',
    text: 'A command is a saved prompt you send by name: type /name in the composer. $ARGUMENTS is replaced by what you type after it.',
  },
  hooks: {
    question: 'What is a hook?',
    text: 'A hook starts an agent turn from an event instead of from you: a webhook, a schedule, a file change or a Telegram message. The prompt template is what the agent receives.',
  },
} as const

export type CapabilityHelpKind = keyof typeof capabilityHelp
