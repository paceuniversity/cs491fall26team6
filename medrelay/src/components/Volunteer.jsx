import { Col, Container, Dropdown, Row } from 'react-bootstrap';
import image from '../assets/volunteer.jpg';
import "./Volunteer.css";
function Volunteer(){
return(
    <Container className="volunteer-container">
        <Row>
            <Col>
                <h1>Volunteer</h1>
    <div className="volunteer-content">
                    <h2>Join our team of dedicated volunteers!</h2>
                    <p>As a volunteer, you will have the opportunity to make a real difference in your community. Whether it's helping with logistics, providing support to those in need, or spreading awareness about our mission, your contribution is invaluable.</p>
                    <img src={image} width = "30%" alt="Volunteer" className="volunteer-image" />
{/*Copy Components Code from the React Bootstrap*/}
    <Dropdown>
        <Dropdown.Toggle variant="success" id="dropdown-basic">
            Register to Volunteer
        </Dropdown.Toggle>

        <Dropdown.Menu>
            <Dropdown.Item href="#/action-1">Transportation</Dropdown.Item>
            <Dropdown.Item href="#/action-2">Event Assisting</Dropdown.Item>
            <Dropdown.Item href="#/action-3">Community Public Service</Dropdown.Item>
        </Dropdown.Menu>
        </Dropdown>
</div>
        </Col>
        </Row>

    </Container>
);
}
export default Volunteer;