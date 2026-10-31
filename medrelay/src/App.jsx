import { Container, Nav, Navbar } from "react-bootstrap";
import { BrowserRouter, Link, Route, Routes, Navigate} from "react-router-dom";
import { useAuth } from "./contexts/authContext";
import Login from "./components/auth/login";
import "./App.css";

import logo from "./assets/MedRelay.png";
import Home from "./components/Home";
import NGO from "./components/ngo";
import Volunteer from "./components/Volunteer";
import Inventory from "./components/inventory";


function App() {
    const { userLoggedIn } = useAuth();
if (!userLoggedIn) {
  return (
    <BrowserRouter>
      <Login />
    </BrowserRouter>
  );
}
  return (
    <BrowserRouter>
      <Navbar bg="light" expand="lg">
        <Container>
          <Navbar.Brand as={Link} to="/">
            <img
              src={logo}
              alt="MedRelay Logo"
              className="logo"
            />
            <span>MedRelay</span>
          </Navbar.Brand>
          <Nav>
            <Nav.Link as={Link} to="/">Home</Nav.Link>
            <Nav.Link as={Link} to="/ngo">NGO</Nav.Link>
            <Nav.Link as={Link} to="/volunteer">Volunteer</Nav.Link>
            <Nav.Link as={Link} to="/inventory">Inventory</Nav.Link>
          </Nav>
        </Container>
      </Navbar>

      <Container>
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/volunteer" element={<Volunteer />} />
            <Route path="/ngo" element={<NGO />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
          </Routes>
      </Container>
    </BrowserRouter>
  );
}


export default App;
