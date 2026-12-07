import { useState } from "react";
import { Button, Card, Container, Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { doSendPasswordResetEmail, getAuthErrorMessage } from "../../../firebase/auth";
// This screen is part of signing in, so it uses the login page's styles and always looks the same.
import "../login/login.css";

// The same message is shown whether or not the email has an account, so this page cannot be
// used to find out who has one.
const SENT_MESSAGE = "If an account exists for that email, a reset link is on its way. Check your spam folder too.";

// Shown to a signed-out user who forgot their password. Firebase emails them a link to a page
// where they choose a new one, then they come back and sign in.
function ResetPassword() {
    const [email, setEmail] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSending) return;

        setIsSending(true);
        setMessage("");
        setError("");
        try {
            await doSendPasswordResetEmail(email);
            setMessage(SENT_MESSAGE);
        } catch (err) {
            if (err?.code === "auth/user-not-found") {
                // No account uses this email. Say the same thing as when one does.
                setMessage(SENT_MESSAGE);
            } else {
                console.error("Error sending password reset email:", err);
                setError(getAuthErrorMessage(err));
            }
        } finally {
            setIsSending(false);
        }
    }

    return (
        <Container as="main" className="login_container">
            <Card className="login_card">
                <Card.Body>
                    <h1 className="login_title">Reset your password</h1>

                    <Form onSubmit={handleSubmit} className="text-start">
                        <p className="mb-3">
                            Enter the email you signed up with and we will send you a link to choose a new password.
                        </p>

                        <Form.Group className="mb-3" controlId="resetEmail">
                            <Form.Label>Email</Form.Label>
                            <Form.Control
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                            />
                        </Form.Group>

                        {message && <p role="status" className="text-success mb-3">{message}</p>}
                        {error && <p role="alert" className="text-danger mb-3">{error}</p>}

                        <Button type="submit" className="w-100" disabled={isSending}>
                            {isSending ? "Sending..." : "Send reset link"}
                        </Button>
                    </Form>

                    <p className="login_switch">
                        <Link to="/login">Back to sign in</Link>
                    </p>
                </Card.Body>
            </Card>
        </Container>
    );
}

export default ResetPassword;
