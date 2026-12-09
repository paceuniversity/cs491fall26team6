# MedRelay
**CS491 – Software Engineering | Fall 2026 | Team 6**
## Project Overview

This application is a medical supply redistribution platform designed to connect hospitals, clinics, NGOs, donors, and volunteers. Organizations with surplus medical supplies can list available items, while healthcare or humanitarian organizations can post requests for supplies they urgently need. The goal is to reduce unnecessary medical waste, improve transparency, and help essential medical supplies reach communities in need more quickly and efficiently.This application aims to assist faster communication, more transparency and be accessible in a timely manner while reducing the unnecessary medical waste.

## Team Members and Responsibilities

| Team Member | Responsibilities for Sprint 1|
| Martin | Login/Logout, Firebase User Authentication, Home Page |
| Jordan | Donate Page; Inventory Features |
| Khaing | Volunteer Page and NGO Page |

## Main Features

### 1. Home Page – Martin
- Introduces MedRelay and its mission.
- Provides navigation to the main pages.

### 2. Login/Logout Authentication – Martin
- User login and logout functionality.
- Account creation (sign up) with a user profile saved in Firestore.
- Password reset by email from the login page.
- User authentication and account access using Firebase firestore.

**US22 test, December 8, 2026**

| Check | Result |
|---|---|
| The "Forgot password?" link on the login page opens the reset page | Pass |
| An email with no account gets the same message as a real one, so the page does not reveal who has an account | Pass |
| "Back to sign in" returns to the login page | Pass |

### 3. Donate Page – Jordan
- Allows donors to provide information about medical supplies.
- Supports donation inventory management.

### 4. Volunteer Page – Khaing
- Displays volunteer opportunities.
- Supports volunteer shift registration.

### 5. NGO Page – Khaing
- Provides NGO-related information and services.
- Supports medical supply requests.
- Includes supply search and filtering functionality.

### 6. User Profiles and People Page – Martin
- Shows each signed-in user their own profile and lets them edit it.
- People page lists every user and links to their profile.
- Other users' profiles show organization and account type, with no email and no editing.
- Firestore security rules let only the owner change a profile.

### 7. Organization Verification – Martin
- An NGO coordinator uploads two documents and sees whether the organization is pending, verified or rejected.
- An administrator reviews the documents on the Admin page and marks the organization verified or rejected.
- Only verified organizations can post supply requests.
- The documents can be opened only by the organization that sent them and by administrators.
- The two files are deleted as soon as a decision is saved. Only their names, the decision and the date are kept.
- Each time an administrator opens documents or makes a decision, it is written to a log that cannot be changed. The Admin page shows it under "Review history".

**US19 test, December 8, 2026**

| Check | Result |
|---|---|
| Signed-out requests for the log, a verification record or a document are refused | Pass |
| An NGO account sends two files and becomes Pending | Pass |
| The organization appears on the administrator's review list | Pass |
| Opening the documents as an administrator shows them and adds "Opened documents" to the review history | Pass |
| Marking the organization verified removes the document links and adds the decision to the review history | Pass |
| The two files are deleted and the record still lists their names | Pass |
| The organization sees its new status, the file names and the note that the files were removed | Pass |
| The review history is still there after reloading the page | Pass |
| A log entry cannot be changed, even by an administrator | Pass |

### 8. Working With a Poor Connection – Martin
- The app keeps a copy on the device of everything a user has loaded, so those pages still show with no connection.
- A banner under the navbar says when the app is offline and disappears when the connection returns.
- A new supply request made offline is saved on the device, shows "Waiting to send", and is sent by itself after reconnecting.
- A page that could not load says why and offers "Try again". People and the NGO supplies list also reload by themselves when the connection returns.
- Signing out removes the saved copy from the device. Offline, it asks first, because anything not sent yet would be lost.

**US15 test, December 8, 2026**

Offline was simulated on the local app by switching off Firestore's connection and making the browser report that it is offline.

| Check | Result |
|---|---|
| The banner appears when the connection drops and disappears when it returns | Pass |
| People and the NGO page still show their data with the connection off | Pass |
| A supply request made offline is saved and shows "Waiting to send", with its menu hidden | Pass |
| Signing out offline asks first, and Cancel keeps the user signed in with the request still waiting | Pass |
| After reconnecting, the request is sent, becomes Pending, and is still there after reloading the page | Pass |
| A page never loaded on the device says so offline, with "Try again", and loads by itself after reconnecting | Pass |
| Signing out removes the saved copy from the device | Pass |

## Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend development |
| JavaScript / JSX | Frontend functionality |
|CSS | Page structure and styling |
| React Bootstrap and Tailwind | Responsive UI components |
| React Router | Page navigation |
| Firebase | Backend database |
| Git | Version control |
| GitHub | Repository and team collaboration, Pull requests and merges |
| Scrum | Agile project management system |

## Development Methodology

Our team follows the **Scrum framework** to organize and manage software development.

We use:
- A product backlog to track requirements.
- Sprint planning to select user stories and tasks.
- Sprint reviews to demonstrate completed work.
- Retrospectives to discuss improvements.
- GitHub branches and pull requests for collaboration.

## Project Structure

```text
medrelay/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   ├── hero 2.png
│   │   ├── hero 3.png
│   │   ├── hero.png
│   │   ├── MedRelay.png
│   │   ├── ngo.jpg
│   │   ├── react 2.svg
│   │   ├── react 3.svg
│   │   ├── react.svg
│   │   ├── vite 2.svg
│   │   ├── vite 3.svg
│   │   ├── vite.svg
│   │   └── volunteer.jpg
│   ├── components/
│   │   ├── auth/
│   │   │   ├── login/
│   │   │   │   ├── index.jsx
│   │   │   │   └── login.css
│   │   │   ├── reset/
│   │   │   │   └── index.jsx
│   │   │   └── signup/
│   │   │       ├── index.jsx
│   │   │       └── signup.css
│   │   ├── people/
│   │   │   ├── index.jsx
│   │   │   └── people.css
│   │   ├── profile/
│   │   │   ├── index.jsx
│   │   │   ├── profile.css
│   │   │   └── ProfileEditForm.jsx
│   │   ├── Home.css
│   │   ├── Home.jsx
│   │   ├── inventory.css
│   │   ├── inventory.jsx
│   │   ├── ngo.css
│   │   ├── ngo.jsx
│   │   ├── Volunteer.css
│   │   └── Volunteer.jsx
│   ├── contexts/
│   │   └── authContext/
│   │       ├── index.jsx
│   │       └── useAuth.js
│   ├── firebase/
│   │   ├── auth.js
│   │   ├── firebase.js
│   │   └── profiles.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── eslint.config.js
├── firestore.rules
├── index.html
├── package-lock.json
├── package.json
├── README(team6).md
├── README.md
└── vite.config.js
```
## How to Run the Frontend
### Prerequisites
- Node.js and npm install react
- npm install react-bootstrap bootstrap react-router-dom
- Git
- VS Code or Kiro

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/paceuniversity/cs491fall26team6.git
```

**2. Navigate to the frontend folder**

```bash
cd cs491fall26team6/medrelay
```

**3. Install dependencies**

```bash
npm install
```

**4. Add your environment file**

The app reads its Firebase and Google Maps settings from a file that is not stored in git.
Copy `.env.example` to a new file named `.env.local` in the same folder, then fill in the values.
The Firebase values are in the Firebase console under Project settings, Your apps.
Restart the development server after changing this file.

```bash
cp .env.example .env.local
```

**5. Start the development server**

```bash
npm run dev
```

**6. Open the application**

Open the local URL displayed by Vite using npm run dev bash;

http://localhost:5173

## GitHub Collaboration

Each team member works on their assigned features using Git branches.

```bash
git status
git add .
git commit -m "Describe changes"
git fetch origin
git push origin <your-branch-name>
```

If the remote branch contains newer commits, integrate those changes and resolve any conflicts before pushing.
Completed features are reviewed and merged into the team's main branch.


## Project Status

**Status:** In Development Stage

Features are being implemented and integrated throughout the semester.

## Future Improvements

- Complete frontend and backend integration.
- Improve user authentication.
- Expand medical supply inventory management.
- Improve volunteer and NGO coordination.
- Add testing and validation.
- Improve responsive design and accessibility.

---
## Deployment Website##

```https://medrelay-blush.vercel.app/```

*Pace University – CS491 Software Engineering – Fall 2026 – Team 6*