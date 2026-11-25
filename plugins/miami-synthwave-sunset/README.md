# Miami Synthwave Sunset

An 80s Miami synthwave theme for Claude Code: neon teal, blue, purple, magenta and orange on near-black, and a striped sun over a rolling neon grid. The sun is your context window. It starts high in a fresh session, sinks toward the horizon as the context fills, and rises again after `/compact`.

## What you get

- **Claude Desktop and mobile:** a dark theme in the Miami Synthwave Sunset colors, and an animated sunset behind the conversation. The haze fades and the stars come out as the sun goes down.
- **Every surface, VS Code and the terminal included:** a Sunset pane with the sun and a line such as "Context 42% full · Golden hour". The line turns from teal to orange to magenta as the context fills, and at 95% reads "Night drive: time to /compact". `/sunset` reopens the pane.

Themes and backdrops only draw in the Desktop and mobile apps; the editor and the terminal get the pane alone.

## Install

```
/plugin install miami-synthwave-sunset --marketplace haroldtharoldt/claude-themes
```

See the [collection's README](../../README.md) for the shell and Desktop app routes.

## Files

- `hooks/register.tsx`: the colors, the sunset scene and the pane.
- `hooks/make-colors.js`: Claude Code's color helper, copied unchanged from its plugin-authoring skill. Copy it again when Claude Code updates.
- `types/index.d.ts`: the theme's session state (how full the context is).

## Develop

Load it from a local copy with `claude --plugin-dir <path to this folder>`, and check it with `claude plugin validate .`.
