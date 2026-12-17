# TaskFlow — Smart To-Do List

TaskFlow is a responsive, browser-based task manager created for the CodSoft Frontend Development Internship — Task 2. Plan your day, organize tasks by category and priority, and track your progress. Tasks and appearance preferences are stored locally in your browser.

## Project structure

```text
CODSOFT_TASK2_TODO/
├── index.html
├── style.css
├── script.js
├── assets/
│   └── images/
└── README.md
```

## Features

- Add, edit, complete, restore, and confirm deletion of tasks.
- Store tasks and dark/light appearance preferences in Local Storage.
- Search task titles and descriptions as you type.
- Filter by status, priority, category, My Day, upcoming deadlines, and completed tasks.
- Track total, pending, and completed tasks with a live progress indicator.
- Highlight overdue tasks and show upcoming due dates.
- Responsive layouts for desktop, tablet, and mobile.
- Accessible task form, keyboard shortcuts, status announcements, and success/error notifications.

## Technologies

- HTML5, CSS3, and vanilla JavaScript
- Browser Local Storage
- Google Fonts (Manrope and DM Sans)
- Lucide icons

No framework, backend, or build step is required.

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a current browser, or open the folder in VS Code and use **Live Server**.
3. Add a task. Refresh the page to confirm the task remains saved in the same browser.

Google Fonts and Lucide icons are loaded from their CDNs; the app's core task functionality works without a backend.

## Testing checklist

- [ ] Add a task with title, description, category, priority, and due date.
- [ ] Submit an empty title and verify the validation message.
- [ ] Edit a task and confirm the revised details are shown.
- [ ] Delete a task and confirm the dialog; cancel another deletion.
- [ ] Mark a task completed, then return it to pending.
- [ ] Refresh and verify tasks and theme preference persist.
- [ ] Search by a word in the title and by a word in the description.
- [ ] Filter by pending/completed status and high/medium/low priority.
- [ ] Filter by each category, My Day, Upcoming, and Completed.
- [ ] Verify total, completed, pending, and percentage values update.
- [ ] Switch between dark and light appearance.
- [ ] Check the layout at mobile and tablet widths; verify there is no horizontal scrolling.

## GitHub upload

1. Create a GitHub repository named `CODSOFT_TASK2_TODO`.
2. Upload `index.html`, `style.css`, `script.js`, `README.md`, and the `assets/images/` folder.
3. Commit the files to the repository's default branch.

## Deploy with GitHub Pages

1. Open the repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the default branch and the `/(root)` folder, then save.
4. Wait for the Pages deployment to finish. Open the published URL shown in the Pages settings.

The site is static and can be deployed from the repository root without a build command.

## Screenshots

Add screenshots of the running dashboard here before publishing, for example:

```text
![TaskFlow dashboard](assets/images/taskflow-dashboard.png)
```
