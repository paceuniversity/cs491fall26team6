import { useState } from "react";
import { Button, Card, Container, Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { doCreateUserWithEmailAndPassword, doSendEmailVerification, getAuthErrorMessage } from "../../../firebase/auth";
import { doCreateUserProfile } from "../../../firebase/profiles";
import "./signup.css";

const ACCOUNT_TYPES = [
    { value: "hospital", label: "Hospital" },
    { value: "ngo", label: "NGO" },
    { value: "donor", label: "Donor" },
    { value: "volunteer", label: "Volunteer" },
];

function SignUp() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [organization, setOrganization] = useState("");
    const [accountType, setAccountType] = useState("");
    const [isSigningUp, setIsSigningUp] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSigningUp) return;

        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Please enter your name.");
            return;
        }

        setIsSigningUp(true);
        setError("");
        try {
            const credential = await doCreateUserWithEmailAndPassword(email, password);
            await doCreateUserProfile(credential.user.uid, {
                name: trimmedName,
                email: credential.user.email,
                organization: organization.trim(),
                accountType,
            });
            // Email the new user a link that proves the address is theirs. If the email cannot be
            // sent the account still exists, so this must not show an "account failed" error.
            try {
                await doSendEmailVerification(credential.user);
            } catch (err) {
                console.error("Error sending verification email:", err);
            }
        } catch (err) {
            console.error("Error creating account:", err);
            setError(getAuthErrorMessage(err));
        } finally {
            setIsSigningUp(false);
        }
    }

    return (
        <Container as="main" className="signup_container">
            <Card className="signup_card">
                <Card.Body>
                    <h1 className="signup_title">Create your MedRelay account</h1>

                    <Form onSubmit={handleSubmit} className="text-start">
                        <Form.Group className="mb-3" controlId="signupName">
                            <Form.Label>Name</Form.Label>
                            <Form.Control
                                type="text"
                                autoComplete="name"
                                required
                                maxLength={100}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3" controlId="signupEmail">
                            <Form.Label>Email</Form.Label>
                            <Form.Control
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3" controlId="signupPassword">
                            <Form.Label>Password</Form.Label>
                            <Form.Control
                                type="password"
                                autoComplete="new-password"
                                required
                                minLength={6}
                                aria-describedby="signupPasswordHelp"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />
                            <Form.Text id="signupPasswordHelp">At least 6 characters.</Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3" controlId="signupOrganization">
                            <Form.Label>Organization (optional)</Form.Label>
                            <Form.Control
                                type="text"
                                autoComplete="organization"
                                maxLength={100}
                                value={organization}
                                onChange={(event) => setOrganization(event.target.value)}
                            />
                        </Form.Group>

                        <Form.Group className="mb-3" controlId="signupAccountType">
                            <Form.Label>Account type</Form.Label>
                            <Form.Select
                                required
                                value={accountType}
                                onChange={(event) => setAccountType(event.target.value)}
                            >
                                <option value="">Choose an account type</option>
                                {ACCOUNT_TYPES.map((type) => (
                                    <option key={type.value} value={type.value}>{type.label}</option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        {error && <p role="alert" className="text-danger mb-3">{error}</p>}

                        <Button type="submit" className="w-100" disabled={isSigningUp}>
                            {isSigningUp ? "Creating account..." : "Create account"}
                        </Button>
                    </Form>

                    <p className="signup_switch">
                        Already have an account? <Link to="/login">Sign in</Link>
                    </p>
                </Card.Body>
            </Card>
        </Container>
    );
}

export default SignUp;
