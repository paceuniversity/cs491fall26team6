
import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { Container, Navbar, Nav } from "react-bootstrap";

import Home from "./components/Home";
import Volunteer from "./components/Volunteer";
import NGO from"./components/ngo" />

function App() {
  return (
    <BrowserRouter>
      <Navbar bg="light" expand="lg">
        <Container>
          <Navbar.Brand as={Link} to="/">
            MedRelay
          </Navbar.Brand>

          <Nav>
            <Nav.Link as={Link} to="/">Home</Nav.Link>
            <Nav.Link as={Link} to="/volunteer">Voluntee</Nav.Link>
           <Nav.Link as={Link} to="/ngo">NGO</Nav.Link>
        </Container>
      </Navbar>

      <Container>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/volunteer" element={<Volunteer />} />
        </Routes>
      </Container>
    </BrowserRouter>
  );
}

export default App;
