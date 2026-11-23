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
- User authentication and account access using Firebase firestore.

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

## Testing

### User Profiles – Martin

Tested on November 10, 2026 with four test accounts: a hospital, an NGO, a volunteer, and one account with no saved profile. The app was run against local Firebase emulators loaded with the `firestore.rules` file from this repository, so no real user data was touched.

| # | Test | Expected result | Result |
|---|---|---|---|
| 1 | Open `/profile`, `/people` or `/profile/<id>` while signed out | Redirected to the login page | Pass |
| 2 | Sign up, then open Profile | Own name, email, organization, account type and date joined are shown | Pass |
| 3 | Open People with several accounts | Every account is listed with its organization and account type, and the signed-in user's row is marked "(you)" | Pass |
| 4 | Open another user's profile from People | Their name, organization, account type and date joined are shown, with no email and no Edit button | Pass |
| 5 | Edit own profile and save | New values show right away, stay after a reload, and appear on People | Pass |
| 6 | Save the edit form with a blank name, then press Cancel | "Please enter your name." is shown, and Cancel changes nothing | Pass |
| 7 | Log in as a second account after the first one edited its profile | The edited details are visible, and the second account's own profile is unchanged | Pass |
| 8 | Sign up without an organization | Profile shows "Not provided" and People shows "No organization" | Pass |
| 9 | Open `/profile/<id>` with an ID that does not exist | "This user does not have a profile." | Pass |
| 10 | Log in with an account that has no saved profile | "No profile has been saved for this account yet." is shown with a Create profile button. Filling in the form saves the profile, and the account then appears on People | Pass |
| 11 | While signed in, try to edit, overwrite or delete another user's profile directly in Firestore | Denied by the security rules, and the other profile is unchanged | Pass |
| 12 | While signed out, try to read or edit profiles directly in Firestore | Denied by the security rules | Pass |
| 13 | Profile, edit form and People at phone width, including a 100 character organization name with no spaces | Everything fits with no sideways scrolling | Pass |

The security rules were also checked automatically on the Firestore emulator, with the owner, another signed-in user, and a signed-out visitor each trying to read, create, edit and delete profiles. Every check passed.

### Security Rules and Email Verification – Martin

Teste with verified and unverified test accounts. The app was run against local Firebase emulators loaded with the `firestore.rules` file from this repository, so no real user data was touched.

| # | Test | Expected result | Result |
|---|---|---|---|
| 1 | Sign up with a new account | A verification email is sent, and the "Check your email" screen is shown instead of the home page | Pass |
| 2 | Press "I've verified my email" before clicking the link | "That email is not verified yet." is shown, and the account stays on the screen | Pass |
| 3 | Press "Send the email again" | A second verification email is sent | Pass |
| 4 | Click the link in the email, then press "I've verified my email" | The account is let into the app | Pass |
| 5 | Click the link in the email, then reload the page without pressing the button | The account is let in, and the pages load their data | Pass |
| 6 | Log in with an unverified account, or open a page link directly | Only the "Check your email" screen is shown | Pass |
| 7 | With an unverified account, ask the database directly for profiles and supplies | Denied by the security rules | Pass |
| 8 | Log in as a second account and open the first account's profile | The profile can be read, with no Edit button | Pass |
| 9 | As the second account, try to edit the first account's profile directly | Denied by the security rules, and the profile is unchanged | Pass |
| 10 | As the second account, open the inventory | The first account's item is listed, with no Edit or Remove button | Pass |
| 11 | As the second account, try to edit or delete the first account's inventory item directly | Denied by the security rules, and the item is unchanged | Pass |
| 12 | Try to add a verified status, an admin flag or a different email to your own profile | Denied by the security rules | Pass |
| 13 | Start the app with a Firebase value missing from the env file | The app stops with a message that names the missing value | Pass |

The security rules were also run through 73 automated checks on the Firestore emulator. They cover profiles, supplies, shifts, volunteer signups and supply requests, each tried as the owner, another verified user, an unverified user and a signed-out visitor. All 73 passed.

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