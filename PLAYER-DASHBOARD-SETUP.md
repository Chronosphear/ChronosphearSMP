# ChronosphearSMP Player Dashboard — server connection

The GitHub Pages dashboard is ready to read `/data/players.json` and refreshes every 30 seconds. GitHub Pages is static hosting, so it cannot read Minecraft's files or economy database directly.

## Data format

The data feed must return JSON in this shape:

```json
{
  "updatedAt": "2026-11-30T22:00:00Z",
  "players": [
    {
      "uuid": "player-uuid",
      "username": "ExamplePlayer",
      "online": true,
      "balance": 1250.5,
      "grade": "Grade 1",
      "quests": [
        { "id": "spirit_hunt", "name": "Cursed Spirit Hunt", "status": "completed" },
        { "id": "student_training", "name": "Student Training", "status": "active" },
        { "id": "tool_recovery", "name": "Cursed Tool Recovery", "status": "not_started" },
        { "id": "special_grade", "name": "Special Grade Assignment", "status": "not_started" }
      ]
    }
  ]
}
```

Allowed quest statuses: `completed`, `active`, `not_started`.

## What is still needed on the Minecraft host

1. Install/configure a server-side bridge that can read player UUIDs, online state, Essentials/Economy balances, the server's actual sorcerer-grade storage, and Skript variables.
2. Give that bridge a private write credential and configure it to publish the JSON feed to a secure API endpoint.
3. Configure the dashboard's `DATA_URL` to that endpoint (or publish the generated JSON to this path using a trusted server-side process).

Never put a write token, GitHub personal access token, or other secret in `players.html` or any other public GitHub Pages file.

## Known JJK quest variables

The saved JJK quest scripts use these Skript variables, keyed by player UUID:

- `{jjk.active.%uuid of player%}`
- `{jjk.completed.%uuid of player%::%quest_id%}`
- `{jjk.progress.%uuid of player%}`

The scripts also maintain objective-specific variables such as `{jjk.spirit...}` and `{jjk.training...}`. The bridge should read the active and completed quest variables, not infer completion from progress.

## Important limitation

This repository does not contain the currently running server's full plugin folder, economy database, grade system, or a deployable backend service. Therefore the dashboard UI and data contract can be committed here, but real balances/grades/quest records will not appear until the server-side bridge is installed and connected. No sample player balances are included.
