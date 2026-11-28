# HelenAI App Station — Create form fields for QuickDesk

Paste these values into `/owner/apps/create` (or your HelenAI owner create-app form).

## Fields

**Name**
```
QuickDesk
```

**Category**
```
Productivity
```

**Short description**
```
A simple HelenAI desk with a notepad, todo list, and counter after HelenAI signs the user in.
```

**Full description**
```
QuickDesk is a lightweight productivity mini-app for HelenAI App Station. After HelenAI posts a signed session to the app API with an API key, the user lands in a simple workspace. They can write and copy a local note, add and check off todos, and use a basic counter. The project includes a React frontend, an Express API for HelenAI session login, environment-based API key config, and a README with setup instructions.
```

**App API URL** (local defaults)
```
http://127.0.0.1:5055/session
```

**API key** (local default)
```
change-me-helen-demo-key
```

**Production App API URL** (after you deploy — replace with your host)
```
https://YOUR-PUBLIC-HOST/session
```

**Source zip**
- Build with: `npm run zip`
- Upload the generated `source.zip` at the project root
- Zip contains real `/web` React source, `/api` Express source, README, LICENSE, and this file

## Notes for Valar / reviewers

- Description above matches the implemented features in this repository.
- Session login: `POST /session` (also `POST /`) with Bearer / X-Api-Key and `helen_access`.
- Workspace tools: notepad (copy/clear), todos (add/toggle/remove), counter (+/−/reset).
