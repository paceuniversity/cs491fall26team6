import { Container, Nav, Navbar } from 'react-bootstrap';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Volunteer from './components/Volunteer';

function App(){
return(
    <BrowserRouter>
    <Navbar bg="light" variant="light">
        <Container>
            <Navbar.Brand>MedRelay</Navbar.Brand>
        </Container>

        <Nav>
            <Nav.Link as = {Link} to = "/">Home</Nav.Link>
            <Nav.Link as = {Link} to = "/donate">Donate</Nav.Link>  
            <Nav.Link as={Link} to="/request">Request</Nav.Link>
            <Nav.Link as={Link} to="/volunteer">Volunteer</Nav.Link>
        </Nav>
  </Navbar>

    <Container>
        <Routes>
            <Route path="/" element={<Home Page/>} />
          <Route path="/donate" element={<Donate Page/>} />
          <Route path="/request" element={<Request Page/>} />
            <Route path="/volunteer" element={<Volunteer />} />
        </Routes>
    </Container>
</BrowserRouter>
);
}
export default App;