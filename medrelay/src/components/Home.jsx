import {React} from 'react';
import { Col, Container, Row } from 'react-bootstrap';
import "./Home.css";
function Home(){
return(
    <Container className="home-container">
        <Row>
            <Col>
                <h1>Welcome to MedRelay</h1>
            </Col>
        </Row>
    </Container>
);
}
export default Home;