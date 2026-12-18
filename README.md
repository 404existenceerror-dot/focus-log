# Focus log

A Windows desktop app for tracking where your hours go: study (math, AI, coding…), classes, gym, sleep and phone time. It has a to-do list, a GitHub-style activity grid and stats.

## Download

Get `Focus log Setup 1.0.0.exe` from the Releases page and run it. The app isn't code-signed, so Windows SmartScreen may say "Windows protected your PC". Click **More info → Run anyway**.

## Features

- Big start/stop timer. Pick an activity and go.
- To-do list. Press **Start** on a to-do to time it, and tick it off when it's done.
- A year-long activity grid, a daily goal, a streak, sleep average and phone time.
- **Mini timer:** a small window that floats on top of other apps.
- **Tray icon:** start, stop or switch activities from the taskbar corner. Closing the window keeps the app running there; quit from the tray menu.
- **Alt+Shift+F** starts or stops the timer from any app.
- Hourly break reminders and a notification when you hit your goal.
- "Start with Windows" option in the tray menu.
- Data is saved on your PC in `%APPDATA%\Focus log\focuslog.json`. Use Export/Import backup in settings to move it to another PC.

## Build it yourself

Needs [Node.js](https://nodejs.org) (LTS).

```powershell
npm install
npm start        # run the app
npm run dist     # build dist\Focus log Setup 1.0.0.exe
```

If the build fails with `could not open file … .nsh`, the folder path is too long for the installer tool. Move the project to a short path such as `C:\dev\focus-log`.
