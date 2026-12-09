import { useState } from "react";
import { Button, Card, Container, Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { doSignInWithEmailAndPassword, getAuthErrorMessage } from "../../../firebase/auth";
import "./login.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isSigningIn, setIsSigningIn] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSigningIn) return;

        setIsSigningIn(true);
        setError("");
        try {
            await doSignInWithEmailAndPassword(email, password);
        } catch (err) {
            console.error("Error signing in:", err);
            setError(getAuthErrorMessage(err));
        } finally {
            setIsSigningIn(false);
        }
    }

    return (
        <Container as="main" className="login_container">
            <Card className="login_card">
                <Card.Body>
                    <h1 className="login_title">Sign in to MedRelay</h1>

                    <Form onSubmit={handleSubmit} className="text-start">
                        <Form.Group className="mb-3" controlId="loginEmail">
                            <Form.Label>Email</Form.Label>
                            <Form.Control
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3" controlId="loginPassword">
                            <Form.Label>Password</Form.Label>
                            <Form.Control
                                type="password"
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />
                        </Form.Group>

                        <p className="login_forgot">
                            <Link to="/reset-password">Forgot password?</Link>
                        </p>

                        {error && <p role="alert" className="text-danger mb-3">{error}</p>}

                        <Button type="submit" className="w-100" disabled={isSigningIn}>
                            {isSigningIn ? "Signing in..." : "Sign in"}
                        </Button>
                    </Form>

                    <p className="login_switch">
                        New to MedRelay? <Link to="/signup">Sign up</Link>
                    </p>
                </Card.Body>
            </Card>
        </Container>
    );
}

export default Login;
