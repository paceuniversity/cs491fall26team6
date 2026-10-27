# MedRelay
**CS491 – Software Engineering | Fall 2026 | Team 6**
## Project Overview

MedRelay is a non-profit web application designed to connect communities, volunteers, donors, and nonprofit organizations (NGOs) to support the distribution of medical supplies. Our goal is to make it easier for individuals and organizations to donate medical supplies, request needed resources from disaster areas and coordinate volunteer individual assistance.

## Team Members and Responsibilities

| Team Member | Responsibilities for Sprint 1|
| Martin | Login/Logout, Firebase User Authentication, Home Page |
| Jordan | Donate Page, Inventory Features |
| Khaing | Volunteer Page, NGO Page |

## Main Features

### 1. Home Page – Martin
- Introduces MedRelay and its mission.
- Provides navigation to the main pages.

### 2. Login/Logout Authentication – Martin
- User login and logout functionality.
- User authentication and account access using Firebase firestore.

### 3. Donate Page – Jordan
- Allows donors to provide information about medical supplies.
- Supports donation inventory management.

### 4. Volunteer Page – Khaing
- Displays volunteer opportunities.
- Supports volunteer shift registration.
- Helps volunteers participate in medical supply distribution.

### 5. NGO Page – Khaing
- Provides NGO-related information and services.
- Supports medical supply requests.
- Includes supply search and filtering functionality.

## Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend development |
| JavaScript / JSX | Frontend functionality |
|CSS | Page structure and styling |
| React Bootstrap | Responsive UI components |
| React Router | Page navigation |
| Firebase | Backend database |
| Git | Version control |
| GitHub | Repository and team collaboration |
| Scrum | Agile project management |

## Development Methodology

Our team follows the **Scrum framework** to organize and manage software development.

We use:
- A product backlog to track requirements.
- Sprint planning to select user stories and tasks.
- Sprint reviews to demonstrate completed work.
- Retrospectives to discuss improvements.
- GitHub branches and pull requests for collaboration.

## Project Structure

cs491fall26team6/
├── README.md
└── medrelay/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   │   ├── Home.jsx
    │   │   ├── Home.css
    │   │   ├── Volunteer.jsx
    │   │   ├── Volunteer.css
    │   │   ├── Donate.jsx
    │   │   ├── Donate.css
    │   │   ├── ngo.css
    │   │   └── ngo.jsx
    │   ├── App.jsx
    │   ├── App.css
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

Additional components and backend files will be documented as they are added.

## How to Run the Frontend
### Prerequisites
- Node.js and npm install react
- npm install react-bootstrap bootstrap react-router-dom
- Git
- VS Code or another code editor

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

**4. Start the development server**

```bash
npm run dev
```

**5. Open the application**

Open the local URL displayed by Vite, typically:

http://localhost:5173

## GitHub Collaboration

Each team member works on their assigned features using Git branches.

Our general development workflow is:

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

**Status:** In Development

Features are being implemented and integrated throughout the semester.

## Future Improvements

- Complete frontend and backend integration.
- Improve user authentication.
- Expand medical supply inventory management.
- Improve volunteer and NGO coordination.
- Add testing and validation.
- Improve responsive design and accessibility.

---

**Pace University – CS491 Software Engineering – Fall 2026 – Team 6**