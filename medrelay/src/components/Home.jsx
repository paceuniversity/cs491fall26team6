import { Container } from 'react-bootstrap';
import "./Home.css";
function Home(){
return(
    <Container className="home">
                <h1>Welcome to MedRelay</h1>
                <h2>Connecting communities, one relay at a time.</h2>
            <div>
                <h3>How would you like to Help?</h3></div>
                <p> Our Mission - To reduce unnecessary medical waste and improve the distribution of essential medical supplies to communities in need.</p>
    </Container>
);
}
export default Home;