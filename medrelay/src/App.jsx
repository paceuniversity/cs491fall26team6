import { useRef, useState } from "react";
import { Button, Container, Nav, Navbar } from "react-bootstrap";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import Login from "./components/auth/login";
import ResetPassword from "./components/auth/reset";
import SignUp from "./components/auth/signup";
import VerifyEmail from "./components/auth/verify";
import { useAuth } from "./contexts/authContext/useAuth";
import { useIsAdmin } from "./contexts/authContext/useIsAdmin";
import { doSignOut } from "./firebase/auth";
import logo from "./assets/MedRelay.png";
import Admin from "./components/admin";
import DisasterMap from "./components/DisasterMap";
import Home from "./components/Home";
import Inventory from "./components/inventory";
import { AddShiftPage } from "./components/AddShiftButton";
import NGO from "./components/ngo";
import OfflineBanner from "./components/offline/OfflineBanner";
import People from "./components/people";
import Profile from "./components/profile";
import DonationReport from "./components/report";
import OrganizationVerification from "./components/verification";
import Volunteer from "./components/Volunteer";
import VolunteerSignup from "./components/VolunteerSignup";


function App() {
const { userLoggedIn, emailVerified } = useAuth();
const { isAdmin } = useIsAdmin();
const [menuExpanded, setMenuExpanded] = useState(false);
const menuToggleRef = useRef(null);
const [signOutError, setSignOutError] = useState("");
const [isSigningOut, setIsSigningOut] = useState(false);

async function handleSignOut() {
setIsSigningOut(true);
setSignOutError("");
try {
    await doSignOut();
} catch {
    setSignOutError("Unable to sign out. Please try again.");
} finally {
    setIsSigningOut(false);
}
}

if (!userLoggedIn) {
return (
    <BrowserRouter>
    <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    </BrowserRouter>
);
}

// Signed in, but the email address is not verified yet: show only the "check your email" screen.
if (!emailVerified) {
return <VerifyEmail />;
}

return (
<BrowserRouter>
    <Navbar expand="xl" className="app-navbar"
        expanded={menuExpanded} onToggle={setMenuExpanded}
        onKeyDown={(event) => {
            if (event.key === "Escape" && menuExpanded) {
                setMenuExpanded(false);
                menuToggleRef.current?.focus();
            }
        }}
    >
    <Container>
        <Navbar.Brand as={Link} to="/" onClick={() => setMenuExpanded(false)}>
        <img
            src={logo}
            alt="MedRelay Logo"
            className="logo"
        />
        <span>MedRelay</span>
        </Navbar.Brand>
        <Navbar.Toggle ref={menuToggleRef} aria-controls="main-navigation"
            aria-label={menuExpanded ? "Close navigation menu" : "Open navigation menu"} />
        <Navbar.Collapse id="main-navigation">
        <Nav className="ms-auto" onSelect={() => setMenuExpanded(false)}>
        <Nav.Link as={Link} eventKey="/" to="/">Home</Nav.Link>
        <Nav.Link as={Link} eventKey="/ngo" to="/ngo">NGO</Nav.Link>
        <Nav.Link as={Link} eventKey="/volunteer" to="/volunteer">Volunteer</Nav.Link>
        <Nav.Link as={Link} eventKey="/inventory" to="/inventory">Donate</Nav.Link>
        <Nav.Link as={Link} eventKey="/map" to="/map">Disaster locations</Nav.Link>
        <Nav.Link as={Link} eventKey="/people" to="/people">People</Nav.Link>
        <Nav.Link as={Link} eventKey="/profile" to="/profile">Profile</Nav.Link>
        {isAdmin && <Nav.Link as={Link} eventKey="/admin" to="/admin">Admin</Nav.Link>}
        <Button onClick={handleSignOut} disabled={isSigningOut}>
            {isSigningOut ? "Signing out..." : "Sign out"}
        </Button>
        </Nav>
        </Navbar.Collapse>
    </Container>
    </Navbar>

    <OfflineBanner />

    <Container as="main" className="app-content">
    {signOutError && <p role="alert" className="text-danger">{signOutError}</p>}
    <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/volunteer" element={<Volunteer />} />
        <Route path="/volunteer/signup" element={<VolunteerSignup />} />
        <Route path="/ngo" element={<NGO />} />
        <Route path="/ngo/shifts/new" element={<AddShiftPage />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/inventory/report" element={<DonationReport />} />
        <Route path="/map" element={<DisasterMap />} />
        <Route path="/people" element={<People />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:uid" element={<Profile />} />
        <Route path="/verification" element={<OrganizationVerification />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/signup" element={<Navigate to="/" replace />} />
        <Route path="/reset-password" element={<Navigate to="/" replace />} />
        </Routes>
    </Container>
</BrowserRouter>
);
}


export default App;
