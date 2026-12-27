# Start here

## Run the app on your computer

1. Install **Node.js 22 or newer** (the LTS version) from https://nodejs.org. Restart your computer if it asks.
2. Unzip this project.
3. Open a terminal **inside the project folder** (the one that contains `package.json`).
   - Windows: open the folder, click the address bar, type `cmd` and press Enter.
   - Mac: right-click the folder and choose New Terminal at Folder.
4. Run this once. It takes a few minutes:
   ```
   npm install
   ```
5. Start the app:
   ```
   npm start
   ```
   Your browser opens by itself. If it doesn't, open the `http://localhost` address shown in the terminal.
6. To stop, press Ctrl + C in the terminal.

## Check that everything works

```
npm test
npm run build
```

You should see `25 passed` and then `built in`.

## Put it online

1. Create a new public repository on https://github.com/new.
2. Choose **uploading an existing file**. Drag in everything from the project folder **except** `node_modules`, `dist`, `.blackboard`, `evidence` and any `.env` file.
3. On https://vercel.com, sign in with GitHub, choose **Add New Project** and import the repository.
4. Leave the settings as they are and press **Deploy**.

## If something goes wrong

| You see | Do this |
|---|---|
| `npm is not recognized` or `command not found` | Install Node.js, then open a new terminal |
| `Could not read package.json` | Your terminal is in the wrong folder. Open the one that contains `package.json` |
| `running scripts is disabled` (Windows PowerShell) | Use Command Prompt (`cmd`) instead |
| An error about your Node version | Install Node.js 22 or newer |
| "Port is in use" | Nothing to do. The app picks another address and prints it |

## Optional: the AI check

The app works fully without this. To turn it on, copy `.env.example` to a new file called `.env`, add a Gemini API key and restart the app. Online, add `GEMINI_API_KEY` in Vercel under Settings, Environment Variables, then redeploy. Never upload `.env` to GitHub.

Next: read `IRYS-GUIDE.md`.
