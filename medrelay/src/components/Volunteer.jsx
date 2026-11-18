import { Button, Col, Container, Dropdown, Row } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import image from '../assets/volunteer.jpg';
import "./Volunteer.css";

const CATEGORIES = [
    "Transportation",
    "Delivery",
    "Event Assisting",
    "Community Public Service",
    "Medical Support",
    "Administrative",
    "Warehouse / Inventory",
];

function Volunteer(){
const navigate = useNavigate();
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
    <Dropdown
        onSelect={(type) =>
            navigate(type ? `/volunteer/signup?type=${encodeURIComponent(type)}` : "/volunteer/signup")
        }
    >
        <Dropdown.Toggle variant="success" id="dropdown-basic">
            Register to Volunteer
        </Dropdown.Toggle>

        <Dropdown.Menu>
            <Dropdown.Item eventKey="">Browse all shifts</Dropdown.Item>
            {CATEGORIES.map((c) => (
                <Dropdown.Item key={c} eventKey={c}>{c}</Dropdown.Item>
            ))}
        </Dropdown.Menu>
        </Dropdown>
        <Button size="sm" variant="log" className="history_log" onClick={() => navigate('/volunteer/signup')}>
            View shift history
        </Button>
</div>
        </Col>
        </Row>

    </Container>
);


}

export default Volunteer;
