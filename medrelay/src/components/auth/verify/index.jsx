import { useState } from "react";
import { Button, Card, Container } from "react-bootstrap";
import { useAuth } from "../../../contexts/authContext/useAuth";
import { doSendEmailVerification, doSignOut, getAuthErrorMessage } from "../../../firebase/auth";
import "./verify.css";

// Shown to a signed-in user whose email address is not verified yet. They stay on this screen,
// and cannot reach the rest of the app, until they click the link Firebase emailed them.
function VerifyEmail() {
    const { currentUser, refreshEmailVerified } = useAuth();
    const [isChecking, setIsChecking] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // "I've verified my email": ask Firebase again. If it says yes, the app lets them in.
    async function handleCheck() {
        if (isChecking) return;
        setIsChecking(true);
        setMessage("");
        setError("");
        try {
            const verified = await refreshEmailVerified();
            if (!verified) {
                setError("That email is not verified yet. Click the link in the email, then try again.");
            }
        } catch (err) {
            console.error("Error checking email verification:", err);
            setError(getAuthErrorMessage(err));
        } finally {
            setIsChecking(false);
        }
    }

    // "Send the email again": for a lost email, or an account made before emails were sent.
    async function handleResend() {
        if (isSending) return;
        setIsSending(true);
        setMessage("");
        setError("");
        try {
            await doSendEmailVerification(currentUser);
            setMessage("A new verification email is on its way.");
        } catch (err) {
            console.error("Error sending verification email:", err);
            setError(getAuthErrorMessage(err));
        } finally {
            setIsSending(false);
        }
    }

    return (
        <Container as="main" className="verify_container">
            <Card className="verify_card">
                <Card.Body>
                    <h1 className="verify_title">Check your email</h1>

                    <p className="mb-3">
                        To keep MedRelay secure, you need to verify your email address before you can continue.
                    </p>
                    <p className="mb-3">
                        Click the link we sent to <strong className="verify_email">{currentUser?.email}</strong>,
                        then come back here and press the button below.
                    </p>
                    <p className="mb-3 text-muted small">
                        The email can take a minute to arrive. Check your spam folder too.
                    </p>

                    {message && <p role="status" className="text-success mb-3">{message}</p>}
                    {error && <p role="alert" className="text-danger mb-3">{error}</p>}

                    <div className="d-grid gap-2">
                        <Button onClick={handleCheck} disabled={isChecking}>
                            {isChecking ? "Checking..." : "I've verified my email"}
                        </Button>
                        <Button variant="outline-primary" onClick={handleResend} disabled={isSending}>
                            {isSending ? "Sending..." : "Send the email again"}
                        </Button>
                        <Button variant="link" onClick={() => doSignOut()}>
                            Sign out
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        </Container>
    );
}

export default VerifyEmail;
