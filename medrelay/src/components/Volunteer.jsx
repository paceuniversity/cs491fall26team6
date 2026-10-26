
import { Col, Container, Row } from 'react-bootstrap';
import "./Volunteer.css";
function Volunteer(){
return(
    <Container className="volunteer-container">
        <Row>
            <Col>
                <h1>Volunteer</h1>
                <h2>Join our team of dedicated volunteers!</h2>
                <p>As a volunteer, you will have the opportunity to make a real difference in your community. Whether it's helping with logistics, providing support to those in need, or spreading awareness about our mission, your contribution is invaluable.</p>

            </Col>
        </Row>
    </Container>
);
}
export default Volunteer;