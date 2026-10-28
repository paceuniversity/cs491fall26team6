import { useState } from "react";
import { Col, Container, Row } from 'react-bootstrap';
import image from "../assets/ngo.jpg";
import "./ngo.css";
function ngo() {
    const supply = [
        { id: 1, name: "Face Mask", type: "PPE", quantity: 100 }
    ];
    const [search, setSearch] = useState("");
    return (
        <Container>
            <Row>
                <Col>
                    <img  src={image} className ="ngo_transportation"></img>
                    <h1 className="ngo font">NGO portal</h1>
                    <h2>How can we help you to support medical supplies??</h2>
                </Col>
            </Row>



            <Col>
                <Row>

                </Row>
            </Col>

        </Container>
    );
};

export default ngo;