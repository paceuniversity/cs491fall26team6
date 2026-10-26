import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import "./Home.css";
function Home(){
return(
    <Container className="home">
                <h1>Welcome to MedRelay</h1>
                <h2>Connecting communities, one relay at a time.</h2>
            <div>
                <h3>How would you like to Help?</h3></div>

            <Link to="/volunteer" >Volunteer</Link>
            <Link to="/donor">Donor</Link>
            <Link to="/ngo">NGO</Link>
    </Container>
);
}
export default Home;